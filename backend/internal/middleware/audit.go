package middleware

import (
	"context"
	"database/sql"
	"net/http"

	"github.com/ubuild/backend/internal/model"
)

// Record writes a security event without retaining request or response data.
func Record(ctx context.Context, eventsRepo interface {
	ExecContext(context.Context, string, ...any) (sql.Result, error)
}, actorID, projectID *string, action, details string) {
	_, _ = eventsRepo.ExecContext(ctx,
		`INSERT INTO audit_entries(id,project_id,user_id,action,details,created_at) VALUES($1,$2,$3,$4,$5,$6)`,
		model.NewID(), projectID, actorID, action, details, model.Now())
}

// Audit records security-relevant HTTP outcomes without retaining request or
// response contents. It is placed outside authorization so it can observe
// authorization responses that terminate before the handler runs.
func Audit(eventsRepo interface {
	ExecContext(context.Context, string, ...any) (sql.Result, error)
}) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			rw := &auditWriter{ResponseWriter: w}
			next.ServeHTTP(rw, r)
			if rw.status != http.StatusUnauthorized && rw.status != http.StatusForbidden {
				return
			}
			projectID := r.PathValue("projectId")
			actorID, ok := UserIDFrom(r.Context())
			var actor *string
			if ok {
				actor = &actorID
			}
			var project *string
			if projectID != "" {
				project = &projectID
			}
			Record(r.Context(), eventsRepo, actor, project, "authz.project.denied", r.Method+" "+r.URL.Path)
		})
	}
}

type auditWriter struct {
	http.ResponseWriter
	status int
}

func (w *auditWriter) WriteHeader(status int) {
	w.status = status
	w.ResponseWriter.WriteHeader(status)
}
func (w *auditWriter) Write(p []byte) (int, error) {
	if w.status == 0 {
		w.status = http.StatusOK
	}
	return w.ResponseWriter.Write(p)
}
