package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
//	"strconv"
	"time"

//	"api_v1/handlers"
	"api_v1/models" 
	"api_v1/utils"

	twCore "tw.enty.one/stack_twentyone/core"		// twentyone core
)

type SetGetter interface {
	Get() []models.ApiSet
}
 
type EPAerospikeSets struct {
	params twCore.Params
	cache  SetGetter
}
 
func NewEPAerospikeSets(params twCore.Params, cache SetGetter) *EPAerospikeSets {
	return &EPAerospikeSets{
		params: params,
		cache:  cache,
	}
}
 
func (h *EPAerospikeSets) ServeHTTP(w http.ResponseWriter, r *http.Request) {
 
	dtuStart := twCore.Dtu()
	dtISO    := time.Now().UTC().Format(time.RFC3339Nano)
 
	sets    := h.cache.Get()
	request := utils.APIBuildRequest(r, dtuStart, dtISO)
 
	response := map[string]interface{}{
		"status":  200,
		"request": request,
		"data":    sets,
	}
 
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(response)
 
	logMsg := fmt.Sprintf("200 /v1/aerospike/sets count=%d", len(sets))
	twCore.LogCLI(h.params, logMsg, 1, 0, nil)
}