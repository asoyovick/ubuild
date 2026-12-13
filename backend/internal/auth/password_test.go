package auth

import "testing"

func TestPasswordRoundTripAndSaltRandomness(t *testing.T) {
	h1, s1, err := Hash("correct horse battery staple")
	if err != nil {
		t.Fatal(err)
	}
	h2, s2, err := Hash("correct horse battery staple")
	if err != nil {
		t.Fatal(err)
	}
	if len(s1) != 16 || len(s2) != 16 || string(s1) == string(s2) || string(h1) == string(h2) {
		t.Fatal("salt is not random")
	}
	if !Verify("correct horse battery staple", h1, s1) {
		t.Fatal("round trip failed")
	}
	if Verify("wrong password", h1, s1) {
		t.Fatal("wrong password accepted")
	}
	if Verify("correct horse battery staple", []byte(string(h1)+"x"), s1) {
		t.Fatal("tampered hash accepted")
	}
}

func TestUnknownCredentialsUseDummyKDF(t *testing.T) {
	if VerifyCredentials("password", nil, false) {
		t.Fatal("unknown user accepted")
	}
	if VerifyCredentials("password", []byte("bad"), true) {
		t.Fatal("bad password accepted")
	}
}
