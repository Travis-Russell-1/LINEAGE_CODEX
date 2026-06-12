package main

import (
//	"encoding/json"
	"flag"
//	"fmt"
	"net/http"
//	"strconv"
	"sync"
	"time"

	"api_v1/handlers"
	"api_v1/models"	
	"api_v1/utils"


	twCore "tw.enty.one/stack_twentyone/core"		// twentyone core

	"github.com/aerospike/aerospike-client-go/v7"	// aerospike
	"github.com/go-chi/chi/v5"						// chi
//	"github.com/redis/go-redis/v9"					// redis
//	"github.com/google/uuid"						// uuid
//	"github.com/cespare/xxhash/v2"					// xxhash
)

type SetCache struct {
	mu   sync.RWMutex
	sets []models.ApiSet
}
 
func (c *SetCache) Get() []models.ApiSet {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return c.sets
}
 
func (c *SetCache) set(s []models.ApiSet) {
	c.mu.Lock()
	c.sets = s
	c.mu.Unlock()
}

func main() {
	
	// Models
	var config twCore.Config
	var params twCore.Params 	
 
	// Params CLI
	configID		:= flag.String("configID", "api.v1", "ConfigID for logger")
	configFile 		:= flag.String("configFile", "/etc/twentyone/aerospike/api.conf", "Path to config file")
	logging 		:= flag.Bool("logging", false, "Enable UDP logger")
	verbose 		:= flag.Bool("verbose", false, "Enable verbose logging")
	verboseLevel 	:= flag.Int("verboseLevel", 0, "Set verbose level")
	flag.Parse()

	// Params Init
	params.ConfigID 	= *configID	
	params.ConfigFile 	= *configFile
	params.Logging 		= *logging	
	params.VerboseLevel = *verboseLevel
	if *verbose {
		params.VerboseLevel = 1
	}

	// Config
	config = twCore.ConfigCheck(params)	

	// Aerospike configuration
	aeroConfig := twCore.AerospikeClientConfig{
		Hosts:         config.Aerospike.Hosts,
		Namespace:     config.Aerospike.Namespace,
		Timeout:       10 * time.Second,
		IdleTimeout:   30 * time.Second,
		MaxRetries:    3,
		ConnQueueSize: 64,
		WritePolicy:   aerospike.NewWritePolicy(0, 0), // No expiration
	} 
	connAero, err_a := twCore.ConnectAerospike(params, aeroConfig)
	if err_a != nil {
		twCore.LogCLI(params, "aero open", 1, 4, err_a)
	}

	// Aerospike client close defer
	defer func() {
		if connAero != nil {
			connAero.Close()
			twCore.LogCLI(params, "aero close", 1, 0, nil)
		}
	}()

	// Set cache — initial load then refresh every minute
	cache := &SetCache{}
	cache.set(utils.GetSets(params, connAero))
 
	go func() {
		ticker := time.NewTicker(1 * time.Minute)
		defer ticker.Stop()
 
		for range ticker.C {
			if !connAero.IsConnected() {
				twCore.LogCLI(params, "aero closed: reopen", 1, 2, nil)
				if connAero, err_a = twCore.ConnectAerospike(params, aeroConfig); err_a != nil {
					twCore.LogCLI(params, "aero reopen", 1, 4, err_a)
					continue // skip this tick, try again next minute
				}
			}
			cache.set(utils.GetSets(params, connAero))
		}
	}()

	// Chi router
	r := chi.NewRouter()

	// Handlers	
	r.Get("/v1/aerospike/sets",        handlers.NewEPAerospikeSets(params, cache).ServeHTTP)
	r.Get("/v1/aerospike/stats/{id}",  handlers.NewEPAerospikeStatsID(params, connAero).ServeHTTP)
	r.Get("/v1/aerospike/schema/{id}", handlers.NewEPAerospikeSchemaID(params, connAero).ServeHTTP)
//	r.Get("/v1/ingest/images",         handlers.NewEPIngestImages(params, connAero).ServeHTTP)

	// 403
	r.NotFound(func(w http.ResponseWriter, r *http.Request) {
		utils.APINotAllowed(w, r, params)
	})
	r.MethodNotAllowed(func(w http.ResponseWriter, r *http.Request) {
		utils.APINotAllowed(w, r, params)
	})

	// API listener
	twCore.LogCLI(params, "listen :2120", 1, 0, nil)
	if err := http.ListenAndServe(":2120", r); err != nil {
		twCore.LogCLI(params, "listen", 1, 4, err)
	}
}
