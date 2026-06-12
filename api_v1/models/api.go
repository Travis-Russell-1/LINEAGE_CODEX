package models

import ()

type APIRequest struct {
	ID	 	   		string				`json:"id"`
	Method			string				`json:"method"`
	Perf 		   	float64				`json:"perf,omitempty"`
	URI				string				`json:"uri"`
	Timestamp		APIRequestTS		`json:"timestamp"`
}

type APIRequestTS struct {
	ISO				string				`json:"iso_8061"`
	DTU				float64				`json:"unix"`
}

type APIIngestImage struct { 	
	ingestSet		string		`json:"ingest_set"`
	ingestTag		string		`json:"ingest_tag"`
	imageURL		string		`json:"image_url"`
	imageContext	string		`json:"image_context,omitempty"`	
	imageWidth		int			`json:"image_width,omitempty"`	
	imageHeight		int			`json:"image_height,omitempty"`	
}