package auth

import "testing"

func TestTokenAndHash(t *testing.T) {
	a, err := NewToken()
	if err != nil {
		t.Fatal(err)
	}
	b, err := NewToken()
	if err != nil {
		t.Fatal(err)
	}
	if a == b || len(a) == 0 || TokenHash(a) != TokenHash(a) {
		t.Fatal("invalid token generation or unstable hash")
	}
}
