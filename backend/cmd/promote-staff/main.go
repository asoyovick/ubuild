// Command promote-staff grants the verification review role to an existing
// UBuild account. It is intentionally a local administrative tool: staff
// accounts cannot be created through the public registration endpoint.
package main

import (
	"flag"
	"fmt"
	"os"
	"strings"

	"github.com/ubuild/backend/internal/config"
	"github.com/ubuild/backend/internal/repository"
)

func main() {
	email := flag.String("email", "", "email address of the existing account to promote")
	flag.Parse()
	address := strings.ToLower(strings.TrimSpace(*email))
	if address == "" {
		fmt.Fprintln(os.Stderr, "usage: promote-staff -email person@example.com")
		os.Exit(2)
	}

	cfg, err := config.Load()
	if err != nil {
		fmt.Fprintf(os.Stderr, "load config: %v\n", err)
		os.Exit(1)
	}
	db, err := repository.Open(cfg.DatabaseURL)
	if err != nil {
		fmt.Fprintf(os.Stderr, "open database: %v\n", err)
		os.Exit(1)
	}
	defer db.Close()

	result, err := db.Exec(`UPDATE users SET account_type='STAFF' WHERE lower(email)=$1`, address)
	if err != nil {
		fmt.Fprintf(os.Stderr, "promote account: %v\n", err)
		os.Exit(1)
	}
	affected, err := result.RowsAffected()
	if err != nil {
		fmt.Fprintf(os.Stderr, "promote account: %v\n", err)
		os.Exit(1)
	}
	if affected == 0 {
		fmt.Fprintf(os.Stderr, "no account found for %s\n", address)
		os.Exit(1)
	}
	fmt.Printf("Granted the verification review role to %s.\n", address)
}
