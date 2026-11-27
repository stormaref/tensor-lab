package middleware

import (
	"crypto/sha256"
	"crypto/subtle"
	"errors"
	"net/http"
	"net/url"
	"strings"

	"github.com/gin-gonic/gin"
)

func SecurityHeaders(c *gin.Context) {
	c.Header("Cache-Control", "no-store")
	c.Header("X-Content-Type-Options", "nosniff")
	c.Header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; sandbox")
	c.Header("Referrer-Policy", "no-referrer")
	c.Next()
}

func RequireAdmin(token, publicOrigin string) (gin.HandlerFunc, error) {
	if publicOrigin != "" {
		u, err := url.Parse(publicOrigin)
		if err != nil || u.Scheme != "https" || u.Hostname() == "" || u.User != nil || publicOrigin != "https://"+u.Host {
			return nil, errors.New("TENSOR_PUBLIC_ORIGIN must be an HTTPS origin without a path")
		}
	}
	expected := sha256.Sum256([]byte("Bearer " + token))
	return func(c *gin.Context) {
		supplied := sha256.Sum256([]byte(c.GetHeader("Authorization")))
		if len(token) < 32 || subtle.ConstantTimeCompare(expected[:], supplied[:]) != 1 {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Administrator access is required."})
			return
		}
		if c.Request.Method != http.MethodGet && c.Request.Method != http.MethodHead && !sameOrigin(c.Request, publicOrigin) {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Invalid request origin."})
			return
		}
		c.Next()
	}, nil
}

func sameOrigin(r *http.Request, publicOrigin string) bool {
	if r.Header.Get("Sec-Fetch-Site") == "cross-site" {
		return false
	}
	origin := r.Header.Get("Origin")
	if origin == "" {
		return true
	} // Non-browser clients still require the bearer key.
	if publicOrigin != "" {
		return strings.EqualFold(origin, publicOrigin)
	}
	scheme := "http"
	if r.TLS != nil {
		scheme = "https"
	}
	return strings.EqualFold(origin, scheme+"://"+r.Host)
}
