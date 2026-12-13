package auth

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"strings"

	"golang.org/x/crypto/scrypt"
)

const (
	scryptN = 16384
	scryptR = 8
	scryptP = 1
	keyLen  = 64 // preserve the existing on-disk format
)

// Hash retains the existing salt:derived-hex format so existing accounts remain valid.
func Hash(password string) (hash []byte, salt []byte, err error) {
	salt = make([]byte, 16)
	if _, err = rand.Read(salt); err != nil {
		return nil, nil, err
	}
	derived, err := scrypt.Key([]byte(password), []byte(hex.EncodeToString(salt)), scryptN, scryptR, scryptP, keyLen)
	if err != nil {
		return nil, nil, err
	}
	return []byte(hex.EncodeToString(salt) + ":" + hex.EncodeToString(derived)), salt, nil
}

func Verify(password string, storedHash, _ []byte) bool {
	parts := strings.Split(string(storedHash), ":")
	if len(parts) != 2 {
		return false
	}
	salt, err := hex.DecodeString(parts[0])
	if err != nil || len(salt) != 16 {
		return false
	}
	stored, err := hex.DecodeString(parts[1])
	if err != nil || len(stored) != keyLen {
		return false
	}
	derived, err := scrypt.Key([]byte(password), []byte(parts[0]), scryptN, scryptR, scryptP, keyLen)
	if err != nil {
		return false
	}
	return subtle.ConstantTimeCompare(derived, stored) == 1
}

// DummyHash performs the same KDF work for unknown users.
var dummyHash = func() []byte {
	h, _, err := Hash("ubuild-dummy-password")
	if err != nil {
		panic(err)
	}
	return h
}()

func VerifyCredentials(password string, storedHash []byte, found bool) bool {
	if !found {
		Verify(password, dummyHash, nil)
		return false
	}
	return Verify(password, storedHash, nil)
}
