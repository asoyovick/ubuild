package notification

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"fmt"
	"io"
)

func GenerateOTP() (string, error) {
	var value uint32
	if err := binaryRead(rand.Reader, &value); err != nil {
		return "", err
	}
	return fmt.Sprintf("%06d", value%1_000_000), nil
}

func GenerateToken() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(b), nil
}

func Hash(value string) string {
	sum := sha256.Sum256([]byte(value))
	return hex.EncodeToString(sum[:])
}

// binaryRead keeps token generation limited to crypto/rand without another
// dependency or use of math/rand.
func binaryRead(reader interface{ Read([]byte) (int, error) }, value *uint32) error {
	b := make([]byte, 4)
	if _, err := io.ReadFull(reader, b); err != nil {
		return err
	}
	*value = uint32(b[0])<<24 | uint32(b[1])<<16 | uint32(b[2])<<8 | uint32(b[3])
	return nil
}
