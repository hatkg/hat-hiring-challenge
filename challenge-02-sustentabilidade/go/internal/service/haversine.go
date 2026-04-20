package service

import (
	"math"
)

const raioTerraKm = 6371

/* 
formula haversine:
	d = 2*R*arcsin(sqrt(sin²((lat2-lat1)/2) + cos(lat1)*cos(lat2)*sin²((lon2-lon1)/2)))
*/

func Haversine(lat1, lon1, lat2, lon2 float64) float64 {
	distanciaLat := grausParaRadianos(lat2 - lat1)
	distanciaLon := grausParaRadianos(lon2 - lon1)

	lat1Rad := grausParaRadianos(lat1)
	lat2Rad := grausParaRadianos(lat2)

	distanciaKm := 2 * raioTerraKm * math.Asin(
		math.Sqrt(math.Pow(math.Sin(distanciaLat/2), 2)+math.Cos(lat1Rad)*math.Cos(lat2Rad)*math.Pow(math.Sin(distanciaLon/2), 2)),
	)
	return distanciaKm
}

func grausParaRadianos(graus float64) float64 {
	return graus * math.Pi / 180
}