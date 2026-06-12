package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"time"

//	"api_v1/handlers"
//	"api_v1/models" 
	"api_v1/utils"

	twCore "tw.enty.one/stack_twentyone/core"

	"github.com/aerospike/aerospike-client-go/v7"	// aerospike
	"github.com/go-chi/chi/v5"						// chi
//	"github.com/redis/go-redis/v9"					// redis
//	"github.com/google/uuid"						// uuid
//	"github.com/cespare/xxhash/v2"					// xxhash
)

type EPAerospikeSchemaID struct {
	params   twCore.Params
	connAero *aerospike.Client
}
 
func NewEPAerospikeSchemaID(params twCore.Params, connAero *aerospike.Client) *EPAerospikeSchemaID {
	return &EPAerospikeSchemaID{
		params:   params,
		connAero: connAero,
	}
}
 
func (h *EPAerospikeSchemaID) ServeHTTP(w http.ResponseWriter, r *http.Request) {
 
	dtuStart := twCore.Dtu()
	dtISO    := time.Now().UTC().Format(time.RFC3339Nano)
 
	// Parse and validate {id}
	idStr := chi.URLParam(r, "id")
	id, err := strconv.ParseInt(idStr, 10, 64)
	if err != nil {
		request := utils.APIBuildRequest(r, dtuStart, dtISO)
		response := map[string]interface{}{
			"status":  400,
			"request": request,
			"error":   "invalid id: must be an integer",
		}
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(response)
		twCore.LogCLI(h.params, fmt.Sprintf("400 /v1/aerospike/schema/%s bad id", idStr), 1, 0, nil)
		return
	}
 
	schema  := utils.GetSchema(h.params, h.connAero, id)
	request := utils.APIBuildRequest(r, dtuStart, dtISO)
 
	response := map[string]interface{}{
		"status":  200,
		"request": request,
		"data":    schema,
	}
 
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(response)
 
	// Fixed: old API logged /v1/aerospike/stats/ here instead of /schema/
	logMsg := fmt.Sprintf("200 /v1/aerospike/schema/%s", idStr)
	twCore.LogCLI(h.params, logMsg, 1, 0, nil)
}
 