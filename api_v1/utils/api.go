package utils

import (
	"encoding/json"
//	"flag"
	"fmt"
	"net/http"
	"strings"
	"time"

	"api_v1/models"

	twCore "tw.enty.one/stack_twentyone/core"		// twentyone core	

	"github.com/google/uuid"						// uuid	
)

// APIBuildRequest creates the standardized request metadata object
func APIBuildRequest(r *http.Request, dtuStart map[string]int64, iso string) models.APIRequest {
 
	stop    := twCore.Dtu()
	dtuSW   := twCore.Dtu_sw(dtuStart, stop)
	perf    := twCore.DtuCombine(dtuSW, "ms")
 
	return models.APIRequest{
		ID:     uuid.New().String(),
		Method: strings.ToLower(r.Method),
		Perf:   perf,
		URI:    r.URL.RequestURI(),
		Timestamp: models.APIRequestTS{
			ISO: iso,
			DTU: twCore.DtuCombine(dtuStart, "s"),
		},
	}
}

// Helper to return consistent 403 response for unknown routes / methods
func APINotAllowed(w http.ResponseWriter, r *http.Request, params twCore.Params) {
 
	dtuStart := twCore.Dtu()
	dtISO    := time.Now().UTC().Format(time.RFC3339Nano)
 
	status  := 403
	request := APIBuildRequest(r, dtuStart, dtISO)
 
	response := map[string]interface{}{
		"status":  status,
		"request": request,
		"error":   "not allowed",
	}
 
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusForbidden)
	json.NewEncoder(w).Encode(response)
 
	logMsg := fmt.Sprintf("%d %s", status, r.URL.RequestURI())
	twCore.LogCLI(params, logMsg, 1, 0, nil)
}