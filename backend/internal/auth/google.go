package auth

import (
	"context"
	"crypto"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math/big"
	"net/http"
	"strings"
	"sync"
	"time"
)

const (
	defaultGoogleJWKSURL = "https://www.googleapis.com/oauth2/v3/certs"
	googleJWKSCacheTTL   = time.Hour
)

// Google token verification failures are typed so callers map every failure to
// the same unauthenticated response while still being able to log the reason.
var (
	ErrGoogleInvalidSignature = errors.New("google: invalid signature")
	ErrGoogleWrongAudience    = errors.New("google: wrong audience")
	ErrGoogleExpiredToken     = errors.New("google: expired token")
	ErrGoogleMalformedToken   = errors.New("google: malformed token")
	ErrGoogleInvalidIssuer    = errors.New("google: invalid issuer")
	ErrGoogleMissingEmail     = errors.New("google: missing email")
)

type GoogleClaims struct {
	Sub           string
	Email         string
	EmailVerified bool
	Name          string
	Picture       string
}

type googleJWK struct {
	Kid string `json:"kid"`
	Kty string `json:"kty"`
	Alg string `json:"alg"`
	Use string `json:"use"`
	N   string `json:"n"`
	E   string `json:"e"`
}

type googleJWKS struct {
	Keys []googleJWK `json:"keys"`
}

type googleJWKSCache struct {
	mu        sync.Mutex
	keys      map[string]*rsa.PublicKey
	fetchedAt time.Time
}

var (
	googleCachesMu sync.Mutex
	googleCaches   = map[string]*googleJWKSCache{}
	googleHTTP     = &http.Client{Timeout: 5 * time.Second}
)

func googleCacheFor(url string) *googleJWKSCache {
	googleCachesMu.Lock()
	defer googleCachesMu.Unlock()
	cache, ok := googleCaches[url]
	if !ok {
		cache = &googleJWKSCache{}
		googleCaches[url] = cache
	}
	return cache
}

// VerifyGoogleIDToken verifies a Google ID token using Google's public JWKS.
func VerifyGoogleIDToken(ctx context.Context, idToken, clientID string) (GoogleClaims, error) {
	return VerifyGoogleIDTokenWithJWKS(ctx, idToken, clientID, defaultGoogleJWKSURL)
}

// VerifyGoogleIDTokenWithJWKS verifies a Google ID token against the supplied
// JWKS URL. An empty jwksURL uses Google's production certificate endpoint.
func VerifyGoogleIDTokenWithJWKS(ctx context.Context, idToken, clientID, jwksURL string) (GoogleClaims, error) {
	if strings.TrimSpace(jwksURL) == "" {
		jwksURL = defaultGoogleJWKSURL
	}
	parts := strings.Split(idToken, ".")
	if len(parts) != 3 || parts[0] == "" || parts[1] == "" || parts[2] == "" {
		return GoogleClaims{}, fmt.Errorf("%w: expected three JWT segments", ErrGoogleMalformedToken)
	}

	headerBytes, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return GoogleClaims{}, fmt.Errorf("%w: header encoding", ErrGoogleMalformedToken)
	}
	var header struct {
		Alg string `json:"alg"`
		Kid string `json:"kid"`
	}
	if err := json.Unmarshal(headerBytes, &header); err != nil {
		return GoogleClaims{}, fmt.Errorf("%w: header JSON", ErrGoogleMalformedToken)
	}
	if header.Alg != "RS256" {
		return GoogleClaims{}, fmt.Errorf("%w: unsupported algorithm %q", ErrGoogleMalformedToken, header.Alg)
	}

	signature, err := base64.RawURLEncoding.DecodeString(parts[2])
	if err != nil {
		return GoogleClaims{}, fmt.Errorf("%w: signature encoding", ErrGoogleMalformedToken)
	}

	cache := googleCacheFor(jwksURL)
	key, keys, err := cache.keysFor(ctx, jwksURL, header.Kid)
	if err != nil {
		return GoogleClaims{}, err
	}

	digest := sha256.Sum256([]byte(parts[0] + "." + parts[1]))
	verified := false
	if key != nil {
		verified = rsa.VerifyPKCS1v15(key, crypto.SHA256, digest[:], signature) == nil
	} else {
		for _, candidate := range keys {
			if rsa.VerifyPKCS1v15(candidate, crypto.SHA256, digest[:], signature) == nil {
				verified = true
				break
			}
		}
	}
	if !verified {
		return GoogleClaims{}, fmt.Errorf("%w: signature does not match a Google key", ErrGoogleInvalidSignature)
	}

	payloadBytes, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return GoogleClaims{}, fmt.Errorf("%w: payload encoding", ErrGoogleMalformedToken)
	}
	var payload struct {
		Iss           string `json:"iss"`
		Sub           string `json:"sub"`
		Aud           any    `json:"aud"`
		Exp           int64  `json:"exp"`
		Email         string `json:"email"`
		EmailVerified any    `json:"email_verified"`
		Name          string `json:"name"`
		Picture       string `json:"picture"`
	}
	if err := json.Unmarshal(payloadBytes, &payload); err != nil {
		return GoogleClaims{}, fmt.Errorf("%w: payload JSON", ErrGoogleMalformedToken)
	}

	if payload.Iss != "accounts.google.com" && payload.Iss != "https://accounts.google.com" {
		return GoogleClaims{}, fmt.Errorf("%w: unexpected issuer", ErrGoogleInvalidIssuer)
	}
	if !googleAudienceMatches(payload.Aud, clientID) {
		return GoogleClaims{}, fmt.Errorf("%w: audience does not match configured client", ErrGoogleWrongAudience)
	}
	if payload.Exp == 0 || time.Now().Unix() >= payload.Exp {
		return GoogleClaims{}, fmt.Errorf("%w: token has expired", ErrGoogleExpiredToken)
	}
	if strings.TrimSpace(payload.Sub) == "" {
		return GoogleClaims{}, fmt.Errorf("%w: missing subject", ErrGoogleMalformedToken)
	}
	if strings.TrimSpace(payload.Email) == "" {
		return GoogleClaims{}, fmt.Errorf("%w: token does not contain an email", ErrGoogleMissingEmail)
	}

	return GoogleClaims{
		Sub:           payload.Sub,
		Email:         payload.Email,
		EmailVerified: googleEmailVerified(payload.EmailVerified),
		Name:          payload.Name,
		Picture:       payload.Picture,
	}, nil
}

func googleAudienceMatches(aud any, clientID string) bool {
	clientID = strings.TrimSpace(clientID)
	if clientID == "" {
		return false
	}
	switch value := aud.(type) {
	case string:
		return value == clientID
	case []any:
		for _, item := range value {
			if candidate, ok := item.(string); ok && candidate == clientID {
				return true
			}
		}
	}
	return false
}

func googleEmailVerified(value any) bool {
	switch verified := value.(type) {
	case bool:
		return verified
	case string:
		return strings.EqualFold(strings.TrimSpace(verified), "true")
	default:
		return false
	}
}

// keysFor returns the key for kid. It refetches the JWKS when the cache is
// older than the TTL or when kid is not present in the cached key set. When
// the token has no kid, all cached keys are returned for trial verification.
func (c *googleJWKSCache) keysFor(ctx context.Context, jwksURL, kid string) (*rsa.PublicKey, []*rsa.PublicKey, error) {
	c.mu.Lock()
	defer c.mu.Unlock()

	now := time.Now()
	if len(c.keys) == 0 || now.Sub(c.fetchedAt) >= googleJWKSCacheTTL {
		keys, err := fetchGoogleJWKS(ctx, jwksURL)
		if err != nil {
			return nil, nil, err
		}
		c.keys = keys
		c.fetchedAt = now
	}

	if kid == "" {
		all := make([]*rsa.PublicKey, 0, len(c.keys))
		for _, key := range c.keys {
			all = append(all, key)
		}
		if len(all) == 0 {
			return nil, nil, fmt.Errorf("%w: JWKS contained no usable keys", ErrGoogleInvalidSignature)
		}
		return nil, all, nil
	}

	if key, ok := c.keys[kid]; ok {
		return key, nil, nil
	}

	// Unknown kid: refresh once in case Google rotated its signing keys.
	keys, err := fetchGoogleJWKS(ctx, jwksURL)
	if err != nil {
		return nil, nil, err
	}
	c.keys = keys
	c.fetchedAt = now
	if key, ok := c.keys[kid]; ok {
		return key, nil, nil
	}
	return nil, nil, fmt.Errorf("%w: signing key %q not found", ErrGoogleInvalidSignature, kid)
}

func fetchGoogleJWKS(ctx context.Context, url string) (map[string]*rsa.PublicKey, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, fmt.Errorf("google: build JWKS request: %w", err)
	}
	res, err := googleHTTP.Do(req)
	if err != nil {
		return nil, fmt.Errorf("google: fetch JWKS: %w", err)
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("google: fetch JWKS: status %d", res.StatusCode)
	}
	body, err := io.ReadAll(io.LimitReader(res.Body, 1<<20))
	if err != nil {
		return nil, fmt.Errorf("google: read JWKS: %w", err)
	}
	var document googleJWKS
	if err := json.Unmarshal(body, &document); err != nil {
		return nil, fmt.Errorf("google: decode JWKS: %w", err)
	}
	keys := make(map[string]*rsa.PublicKey, len(document.Keys))
	for index, entry := range document.Keys {
		if entry.Kty != "" && entry.Kty != "RSA" {
			continue
		}
		if entry.Use != "" && entry.Use != "sig" {
			continue
		}
		if entry.Alg != "" && entry.Alg != "RS256" {
			continue
		}
		key, err := parseGoogleRSAKey(entry.N, entry.E)
		if err != nil {
			continue
		}
		kid := entry.Kid
		if kid == "" {
			kid = fmt.Sprintf("key-%d", index)
		}
		keys[kid] = key
	}
	if len(keys) == 0 {
		return nil, fmt.Errorf("google: JWKS contained no usable keys")
	}
	return keys, nil
}

func parseGoogleRSAKey(encodedN, encodedE string) (*rsa.PublicKey, error) {
	nBytes, err := base64.RawURLEncoding.DecodeString(encodedN)
	if err != nil || len(nBytes) == 0 {
		return nil, errors.New("invalid RSA modulus")
	}
	eBytes, err := base64.RawURLEncoding.DecodeString(encodedE)
	if err != nil || len(eBytes) == 0 {
		return nil, errors.New("invalid RSA exponent")
	}
	exponent := new(big.Int).SetBytes(eBytes)
	if !exponent.IsInt64() {
		return nil, errors.New("invalid RSA exponent")
	}
	e := int(exponent.Int64())
	if e < 3 || e > 1<<31-1 {
		return nil, errors.New("invalid RSA exponent")
	}
	key := &rsa.PublicKey{N: new(big.Int).SetBytes(nBytes), E: e}
	if key.N.BitLen() < 1024 {
		return nil, errors.New("RSA modulus too small")
	}
	return key, nil
}
