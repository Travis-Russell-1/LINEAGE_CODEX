package models

import (
	"encoding/json"
	"fmt"
	"strconv"
)

type DataSet struct {
	Stack	 	   		string				`json:"stack"`
	Namespace			string				`json:"namespace"`
	DBName 		   		string				`json:"dbname"`
	Schema				SetSchema			`json:"schema"`
	Stats				SetStats			`json:"stats"`
}

type SetSchema struct {
	Bins				[]SetBin			`json:"bins"`
	Indexes				*[]string			`json:"indexes"`
	Maps				*[]string			`json:"maps"`
	Uniques 			*[]string			`json:"uniques"`
}

type SetStats struct { 
	Count				int64				`json:"count"`
	Update				int64				`json:"update"`
	Time 				SetTime				`json:"time"`
	Maps				map[string]SetMap	`json:"maps"`
	Uniques				map[string]int64	`json:"uniques"`	
}

type SetBin struct {
	Name				string 				`json:"name"`
	Type				string				`json:"type"`
}

type SetTime struct {
	Min					int64				`json:"min"`
	Max 				int64				`json:"max"`
	Range 				int64				`json:"range"`
}

type SetMap struct { 	
	RecordMin			int64				`json:"recordMin"`
	RecordMax			int64				`json:"recordMax"`
	RecordAvg			float64				`json:"recordAvg"`
	SetSpace			SetSpace			`json:"setSpace"`
}

type SetSpace struct {
	Bytes				int64 				`json:"bytes"`
	Human				string				`json:"human"`
}

type UdfOperation struct {
	ModuleName 			string
	ModuleFn 		  	string
	Bin        			string
	BinArg				interface{}
	Sigfig     			int
}

type AeroConfigInsert struct {
    Namespace 			string
    Stack     			string
    DBName    			string
}

type ApiSet struct {
	ID 					int64 				`json:"id"`
	Stack 				string				`json:"stack"`
	DBName 				string				`json:"dbname"`
	Count 				int64				`json:"count"`
}


// Helper function (can stay private)
func unmarshalNumber(data []byte, target any) error {
	var tmp any
	if err := json.Unmarshal(data, &tmp); err != nil {
		return err
	}

	switch v := tmp.(type) {
	case string:
		switch target := target.(type) {
		case *int64:
			i, err := strconv.ParseInt(v, 10, 64)
			if err != nil {
				return fmt.Errorf("invalid int64 string: %s", v)
			}
			*target = i
		case *float64:
			f, err := strconv.ParseFloat(v, 64)
			if err != nil {
				return fmt.Errorf("invalid float64 string: %s", v)
			}
			*target = f
		}
	case float64:
		switch target := target.(type) {
		case *int64:
			*target = int64(v)
		case *float64:
			*target = v
		}
	case int64:
		if target, ok := target.(*int64); ok {
			*target = v
		}
	default:
		return fmt.Errorf("unsupported number type: %T", v)
	}
	return nil
}

// Custom UnmarshalJSON for SetStats
func (s *SetStats) UnmarshalJSON(data []byte) error {
	type Alias SetStats
	aux := &struct {
		Count    json.RawMessage            `json:"count"`
		Update   json.RawMessage            `json:"update"`  // <-- ADD THIS
		Time     json.RawMessage            `json:"time"`
		Maps     map[string]json.RawMessage `json:"maps"`
		Uniques  map[string]json.RawMessage `json:"uniques"`
		*Alias
	}{Alias: (*Alias)(s)}

	if err := json.Unmarshal(data, aux); err != nil {
		return err
	}

	// Count
	if aux.Count != nil {
		if err := unmarshalNumber(aux.Count, &s.Count); err != nil {
			return err
		}
	}

	// Update - NEW
	if aux.Update != nil {
		if err := unmarshalNumber(aux.Update, &s.Update); err != nil {
			return err
		}
	}

	// Time
	if aux.Time != nil {
		if err := json.Unmarshal(aux.Time, &s.Time); err != nil {
			return err
		}
	}

	// Maps
	s.Maps = make(map[string]SetMap)
	for k, raw := range aux.Maps {
		var m SetMap
		if err := json.Unmarshal(raw, &m); err != nil {
			return err
		}
		s.Maps[k] = m
	}

	// Uniques
	s.Uniques = make(map[string]int64)
	for k, raw := range aux.Uniques {
		var i int64
		if err := unmarshalNumber(raw, &i); err != nil {
			return err
		}
		s.Uniques[k] = i
	}

	return nil
}

// SetMap
func (sm *SetMap) UnmarshalJSON(data []byte) error {
	type Alias SetMap
	aux := &struct {
		RecordMin 	json.RawMessage 	`json:"recordMin"`
		RecordMax 	json.RawMessage 	`json:"recordMax"`
		RecordAvg 	json.RawMessage 	`json:"recordAvg"`
		SetSpace  	json.RawMessage 	`json:"setSpace"`
		*Alias
	}{Alias: (*Alias)(sm)}

	if err := json.Unmarshal(data, aux); err != nil {
		return err
	}
	if err := unmarshalNumber(aux.RecordMin, &sm.RecordMin); err != nil {
		return err
	}
	if err := unmarshalNumber(aux.RecordMax, &sm.RecordMax); err != nil {
		return err
	}
	if err := unmarshalNumber(aux.RecordAvg, &sm.RecordAvg); err != nil {
		return err
	}
	if aux.SetSpace != nil {
		if err := json.Unmarshal(aux.SetSpace, &sm.SetSpace); err != nil {
			return err
		}
	}

	return nil
}

// SetSpace
func (ss *SetSpace) UnmarshalJSON(data []byte) error {
	type Alias SetSpace
	aux := &struct {
		Bytes 	json.RawMessage 	`json:"bytes"`
		Human 	string          	`json:"human"`
		*Alias
	}{Alias: (*Alias)(ss)}

	if err := json.Unmarshal(data, aux); err != nil {
		return err
	}
	if err := unmarshalNumber(aux.Bytes, &ss.Bytes); err != nil {
		return err
	}
	ss.Human = aux.Human
	return nil
}

// SetTime
func (st *SetTime) UnmarshalJSON(data []byte) error {
	type Alias SetTime
	aux := &struct {
		Min   	json.RawMessage 	`json:"min"`
		Max   	json.RawMessage 	`json:"max"`
		Range 	json.RawMessage 	`json:"range"`
		*Alias
	}{Alias: (*Alias)(st)}

	if err := json.Unmarshal(data, aux); err != nil {
		return err
	}
	if err := unmarshalNumber(aux.Min, &st.Min); err != nil {
		return err
	}
	if err := unmarshalNumber(aux.Max, &st.Max); err != nil {
		return err
	}
	if err := unmarshalNumber(aux.Range, &st.Range); err != nil {
		return err
	}

	return nil
}