package httpapi

import (
	"bytes"
	"encoding/json"
	"errors"
	"io"
	"log"
	"mime"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"tensorlab/api/internal/middleware"
	"tensorlab/api/internal/services"
)

func New(store *services.Store, client *http.Client, token, publicOrigin string) (*gin.Engine, error) {
	requireAdmin, err := middleware.RequireAdmin(token, publicOrigin)
	if err != nil {
		return nil, err
	}
	h := handlers{store, client}
	router := gin.New()
	_ = router.SetTrustedProxies(nil)
	router.RedirectTrailingSlash = false
	router.HandleMethodNotAllowed = true
	router.Use(middleware.SecurityHeaders, gin.CustomRecoveryWithWriter(io.Discard, func(c *gin.Context, _ any) {
		log.Print("recovered panic in API request")
		c.AbortWithStatusJSON(500, gin.H{"error": "Internal server error."})
	}))
	router.Match([]string{"GET", "HEAD"}, "/healthz", h.health)
	router.Match([]string{"GET", "HEAD"}, "/api/site", h.catalogue)
	router.Match([]string{"GET", "HEAD"}, "/api/people/:id/portrait", h.portrait)

	admin := router.Group("/api/admin", requireAdmin)
	admin.Match([]string{"GET", "HEAD"}, "/session", func(c *gin.Context) { c.JSON(200, gin.H{"ok": true}) })
	admin.POST("/people", h.createMember)
	admin.PUT("/people/:id", h.updateMember)
	admin.DELETE("/people/:id", h.removeMember)
	admin.POST("/dblp", h.bibliography)
	admin.POST("/import", h.importPublications)
	admin.POST("/manual-papers", h.saveManualPaper)
	admin.PUT("/manual-papers/:id", h.saveManualPaper)
	admin.DELETE("/manual-papers/:id", h.removeManualPaper)
	admin.PUT("/papers/category", h.updatePaperCategory)
	admin.POST("/categories", h.addCategory)
	admin.DELETE("/categories/:id", h.removeCategory)

	// Gin's method and path fallbacks are outside the admin route group.
	fallback := func(status int) gin.HandlerFunc {
		return func(c *gin.Context) {
			if strings.HasPrefix(c.Request.URL.Path, "/api/admin/") {
				requireAdmin(c)
				if c.IsAborted() {
					return
				}
			}
			c.JSON(status, gin.H{"error": http.StatusText(status)})
		}
	}
	router.NoRoute(fallback(404))
	router.NoMethod(fallback(405))
	return router, nil
}

type handlers struct {
	store  *services.Store
	client *http.Client
}

func respondError(c *gin.Context, err error) {
	status := http.StatusInternalServerError
	message := "The site database is unavailable. Please try again."
	var e *services.Error
	if errors.As(err, &e) {
		switch e.Kind {
		case services.Invalid:
			status = 400
		case services.Missing:
			status = 404
		case services.Conflict:
			status = 409
		case services.TooLarge:
			status = 413
		case services.Upstream:
			status = 502
		}
		message = e.Message
	} else {
		log.Printf("API error: %v", err)
	}
	c.AbortWithStatusJSON(status, gin.H{"error": message})
}

func readJSON(c *gin.Context, dst any, limit int64) bool {
	media, _, err := mime.ParseMediaType(c.GetHeader("Content-Type"))
	if err != nil || media != "application/json" {
		c.AbortWithStatusJSON(415, gin.H{"error": "Send JSON data."})
		return false
	}
	reader := http.MaxBytesReader(c.Writer, c.Request.Body, limit)
	defer reader.Close()
	data, err := io.ReadAll(reader)
	var tooLarge *http.MaxBytesError
	if errors.As(err, &tooLarge) {
		c.AbortWithStatusJSON(413, gin.H{"error": "The document exceeds the size limit."})
		return false
	}
	data = bytes.TrimSpace(data)
	if err != nil || len(data) == 0 || data[0] != '{' || json.Unmarshal(data, dst) != nil {
		c.AbortWithStatusJSON(400, gin.H{"error": "Invalid JSON payload."})
		return false
	}
	return true
}

func (h handlers) health(c *gin.Context) {
	if err := h.store.Health(c.Request.Context()); err != nil {
		respondError(c, err)
		return
	}
	c.Status(http.StatusNoContent)
}

func (h handlers) catalogue(c *gin.Context) {
	data, err := h.store.Catalogue(c.Request.Context())
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(200, data)
}

func (h handlers) portrait(c *gin.Context) {
	data, err := h.store.Portrait(c.Request.Context(), c.Param("id"))
	if err != nil {
		respondError(c, err)
		return
	}
	c.Data(200, "image/jpeg", data)
}

const memberBodyLimit = 256 * 1024

func (h handlers) createMember(c *gin.Context) {
	var p services.Member
	if !readJSON(c, &p, memberBodyLimit) {
		return
	}
	id, err := h.store.CreateMember(c.Request.Context(), p)
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(201, gin.H{"id": id})
}

func (h handlers) updateMember(c *gin.Context) {
	var input struct {
		services.Member
		Expected *int `json:"revision"`
	}
	if !readJSON(c, &input, memberBodyLimit) {
		return
	}
	err := h.store.UpdateMember(c.Request.Context(), c.Param("id"), input.Expected, input.Member)
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(200, gin.H{"ok": true})
}

func (h handlers) removeMember(c *gin.Context) {
	var input struct {
		Revision *int `json:"revision"`
	}
	if !readJSON(c, &input, 64000) {
		return
	}
	err := h.store.RemoveMember(c.Request.Context(), c.Param("id"), input.Revision)
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(200, gin.H{"ok": true})
}

func (h handlers) bibliography(c *gin.Context) {
	var input struct {
		Source string `json:"source"`
	}
	if !readJSON(c, &input, 64000) {
		return
	}
	data, err := services.FetchBibliography(c.Request.Context(), h.client, input.Source)
	if err != nil {
		respondError(c, err)
		return
	}
	if data.XML != nil {
		c.Data(200, "application/xml; charset=utf-8", data.XML)
		return
	}
	c.JSON(200, data)
}

func (h handlers) importPublications(c *gin.Context) {
	var input struct {
		Group   string                  `json:"group"`
		Records []services.ImportRecord `json:"records"`
	}
	if !readJSON(c, &input, 8<<20) {
		return
	}
	result, err := h.store.ImportPublications(c.Request.Context(), input.Group, input.Records)
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(200, result)
}

func (h handlers) updatePaperCategory(c *gin.Context) {
	var input struct {
		Key    string   `json:"key"`
		Group  string   `json:"group"`
		Groups []string `json:"groups"`
	}
	if !readJSON(c, &input, 4096) {
		return
	}
	if input.Groups == nil {
		input.Groups = []string{input.Group}
	}
	if err := h.store.UpdatePaperCategories(c.Request.Context(), input.Key, input.Groups); err != nil {
		respondError(c, err)
		return
	}
	c.JSON(200, gin.H{"ok": true})
}

func (h handlers) addCategory(c *gin.Context) {
	var input struct {
		Label string `json:"label"`
	}
	if !readJSON(c, &input, 4096) {
		return
	}
	id, err := h.store.AddCategory(c.Request.Context(), input.Label)
	if err != nil {
		respondError(c, err)
		return
	}
	c.JSON(201, gin.H{"id": id})
}

func (h handlers) removeCategory(c *gin.Context) {
	if err := h.store.RemoveCategory(c.Request.Context(), c.Param("id")); err != nil {
		respondError(c, err)
		return
	}
	c.JSON(200, gin.H{"ok": true})
}

func (h handlers) saveManualPaper(c *gin.Context) {
	var p services.Paper
	if !readJSON(c, &p, 128000) {
		return
	}
	id, err := h.store.SaveManualPaper(c.Request.Context(), c.Param("id"), p)
	if err != nil {
		respondError(c, err)
		return
	}
	status := http.StatusOK
	if c.Request.Method == http.MethodPost {
		status = http.StatusCreated
	}
	c.JSON(status, gin.H{"id": id})
}

func (h handlers) removeManualPaper(c *gin.Context) {
	var input struct {
		Revision int `json:"revision"`
	}
	if !readJSON(c, &input, 4096) {
		return
	}
	if err := h.store.RemoveManualPaper(c.Request.Context(), c.Param("id"), input.Revision); err != nil {
		respondError(c, err)
		return
	}
	c.JSON(200, gin.H{"ok": true})
}
