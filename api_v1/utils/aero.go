package utils

import (
	"encoding/json"
	"fmt"
	"strconv" // ← Added this import

	"api_v1/models"

	twCore "tw.enty.one/stack_twentyone/core" 		// twentyone core

	"github.com/aerospike/aerospike-client-go/v7" 	// aerospike
)

func AeroNormalize(value interface{}) interface{} {
	switch v := value.(type) {
	case map[interface{}]interface{}:
		result := make(map[string]interface{}, len(v))
		for k, val := range v {
			key, ok := k.(string)
			if !ok {
				// Fallback: convert key to string (rare)
				key = fmt.Sprintf("%v", k)
			}
			result[key] = AeroNormalize(val)
		}
		return result
	case []interface{}:
		result := make([]interface{}, len(v))
		for i, val := range v {
			result[i] = AeroNormalize(val)
		}
		return result
	case map[string]interface{}:
		// Already good, but recurse to be safe
		result := make(map[string]interface{}, len(v))
		for k, val := range v {
			result[k] = AeroNormalize(val)
		}
		return result
	default:
		return v // int, string, bool, float64, etc.
	}
}

// Get list of Aerospike sets
func GetSets(
	params twCore.Params,
	connAero *aerospike.Client) []models.ApiSet {

	var sets []models.ApiSet

	// Aerospike stats set
	namespace := "cache"
	setName := "twentyone_aero_stats"

	// Query PK, stack, dbname, and count in one go
	stmt := aerospike.NewStatement(namespace, setName, "PK", "stack", "dbname", "count")
	recordset, err := connAero.Query(nil, stmt)
	if err != nil {
		twCore.LogCLI(params, "aero query failed", 1, 4, err)
		return sets
	}
	defer recordset.Close()

	for res := range recordset.Results() {
		if res.Err != nil {
			twCore.LogCLI(params, "aero record error", 1, 4, res.Err)
			continue
		}

		record 					:= res.Record

		pkRaw, pkOk 			:= record.Bins["PK"]
		stackRaw, stackOk 		:= record.Bins["stack"]
		dbnameRaw, dbnameOk 	:= record.Bins["dbname"]
		countRaw, countOk 		:= record.Bins["count"]

		if !pkOk || !stackOk || !dbnameOk {
			continue
		}

		// Convert PK safely
		var pk int64
		switch v := pkRaw.(type) {
		case int:
			pk = int64(v)
		case int64:
			pk = v
		case uint64:
			pk = int64(v)
		default:
			twCore.LogCLI(params, "invalid PK type", 1, 3, fmt.Errorf("unexpected PK type: %T, value: %v", v, v))
			continue
		}

		// Convert stack / dbname
		stack, _ 	:= stackRaw.(string)
		dbname, _ 	:= dbnameRaw.(string)
		
		// Convert count safely (may be int, int64, or string)
		var count int64
		if countOk {
			switch v := countRaw.(type) {
			case int:
				count = int64(v)
			case int64:
				count = v
			case string:
				parsed, err := strconv.ParseInt(v, 10, 64)
				if err != nil {
					twCore.LogCLI(params, "invalid count string", 1, 3, err)
					count = 0
				} else {
					count = parsed
				}
			default:
				twCore.LogCLI(params, "unexpected count type", 1, 3, fmt.Errorf("count type: %T, value: %v", v, v))
				count = 0
			}
		}
		// count remains 0 if bin missing

		sets = append(sets, models.ApiSet{
			ID:			pk,
			Stack:		stack,
			DBName:		dbname,
			Count:		count,
		})
	}

	return sets
}

// GetSchema and GetStats remain unchanged (they look good)
func GetSchema(
	params twCore.Params,
	connAero *aerospike.Client,
	id int64) models.SetSchema {

	var schema models.SetSchema

	namespace := "cache"
	setName := "twentyone_aero_stats"

	stmt := aerospike.NewStatement(namespace, setName, "schema")
	stmt.SetFilter(aerospike.NewEqualFilter("PK", id))

	recordset, err := connAero.Query(nil, stmt)
	if err != nil {
		twCore.LogCLI(params, "schema query failed", 1, 4, err)
		return schema
	}
	defer recordset.Close()

	for res := range recordset.Results() {
		if res.Err != nil {
			twCore.LogCLI(params, "schema record error", 1, 4, res.Err)
			continue
		}

		record := res.Record
		schemaRaw, exists := record.Bins["schema"]
		if !exists {
			twCore.LogCLI(params, "schema bin missing for PK", 1, 3, fmt.Errorf("id=%d", id))
			return models.SetSchema{}
		}

		normalized := AeroNormalize(schemaRaw)

		bytes, err := json.Marshal(normalized)
		if err != nil {
			twCore.LogCLI(params, "schema marshal failed", 1, 4, err)
			return models.SetSchema{}
		}

		if err := json.Unmarshal(bytes, &schema); err != nil {
			twCore.LogCLI(params, "schema unmarshal failed", 1, 4, err)
			return models.SetSchema{}
		}

		return schema
	}

	return models.SetSchema{}
}

func GetStats(
	params twCore.Params,
	connAero *aerospike.Client,
	id int64) models.SetStats {

	var stats models.SetStats

	namespace := "cache"
	setName := "twentyone_aero_stats"

	stmt := aerospike.NewStatement(namespace, setName, "stats")
	stmt.SetFilter(aerospike.NewEqualFilter("PK", id))

	recordset, err := connAero.Query(nil, stmt)
	if err != nil {
		twCore.LogCLI(params, "stats query failed", 1, 4, err)
		return stats
	}
	defer recordset.Close()

	for res := range recordset.Results() {
		if res.Err != nil {
			twCore.LogCLI(params, "stats record error", 1, 4, res.Err)
			continue
		}

		record := res.Record
		statsRaw, exists := record.Bins["stats"]
		if !exists {
			twCore.LogCLI(params, "stats bin missing for PK", 1, 3, fmt.Errorf("id=%d", id))
			return models.SetStats{}
		}

		normalized := AeroNormalize(statsRaw)

		bytes, err := json.Marshal(normalized)
		if err != nil {
			twCore.LogCLI(params, "stats marshal failed", 1, 4, err)
			return models.SetStats{}
		}

		if err := json.Unmarshal(bytes, &stats); err != nil {
			twCore.LogCLI(params, "stats unmarshal failed", 1, 4, err)
			return models.SetStats{}
		}

		return stats
	}

	return models.SetStats{}
}
