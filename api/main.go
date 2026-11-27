package main

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"tensorlab/api/internal/httpapi"
	"tensorlab/api/internal/services"
)

func adminToken(dir string) (string, error) {
	token := os.Getenv("TENSOR_ADMIN_TOKEN")
	if token == "" {
		path := filepath.Join(dir, "admin-token")
		// Link a complete temporary file so concurrent first starts see the same key.
		if _, err := os.Stat(path); errors.Is(err, os.ErrNotExist) {
			f, err := os.CreateTemp(dir, ".admin-token-*")
			if err != nil {
				return "", err
			}
			defer os.Remove(f.Name())
			key := make([]byte, 32)
			_, err = rand.Read(key)
			if err == nil {
				_, err = fmt.Fprintln(f, hex.EncodeToString(key))
			}
			closeErr := f.Close()
			if err != nil {
				return "", err
			}
			if closeErr != nil {
				return "", closeErr
			}
			if err = os.Link(f.Name(), path); err != nil && !errors.Is(err, os.ErrExist) {
				return "", err
			}
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return "", err
		}
		token = strings.TrimSpace(string(data))
	}
	if len(token) < 32 {
		return "", errors.New("admin access key must contain at least 32 characters")
	}
	return token, nil
}

func main() {
	dir := os.Getenv("TENSOR_DATA_DIR")
	if dir == "" {
		dir = "../.data"
	}
	if err := os.MkdirAll(dir, 0700); err != nil {
		log.Fatal(err)
	}
	token, err := adminToken(dir)
	if err != nil {
		log.Fatal(err)
	}
	db, err := services.Open(filepath.Join(dir, "tensor.sqlite"))
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()
	client := &http.Client{Timeout: 18 * time.Second, CheckRedirect: func(_ *http.Request, _ []*http.Request) error { return http.ErrUseLastResponse }}
	router, err := httpapi.New(db, client, token, os.Getenv("TENSOR_PUBLIC_ORIGIN"))
	if err != nil {
		log.Fatal(err)
	}
	addr := os.Getenv("TENSOR_ADDR")
	if addr == "" {
		addr = "127.0.0.1:8080"
	}
	server := &http.Server{Addr: addr, Handler: router, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 45 * time.Second, WriteTimeout: 60 * time.Second, IdleTimeout: 60 * time.Second}
	log.Printf("Tensor Lab API listening on %s", addr)
	log.Fatal(server.ListenAndServe())
}
