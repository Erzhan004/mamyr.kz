# Geographic data — Kazakhstan boundaries

Local copies used only at **build time** (`npm run build:map`).
The website does **not** fetch geographic APIs at runtime.

## 1. Country outline (used in SVG)

- Source: [datasets/geo-countries](https://github.com/datasets/geo-countries)
- File: `kazakhstan-geo-countries.geojson` (Kazakhstan feature extracted from the countries collection)
- Upstream geometry: Natural Earth
- License: public domain / open (Natural Earth terms)

## 2. geoBoundaries (backup + ADM1 archive)

- Provider: [geoBoundaries](https://www.geoboundaries.org/)
- Dataset: `gbOpen` — Kazakhstan (KAZ)
- Levels: ADM0 (country), ADM1 (regions)
- API checked:
  - https://www.geoboundaries.org/api/current/gbOpen/KAZ/ADM0/
  - https://www.geoboundaries.org/api/current/gbOpen/KAZ/ADM1/
- Boundary year represented: 2017
- Source data update: 2023-01-19
- License: Open Data Commons Open Database License 1.0 (ODbL 1.0)
- Underlying OSM / Wambacher: https://www.openstreetmap.org/copyright

### Notes on ADM1 currency
ADM1 reflects the 2017 division (16 units). Kazakhstan has since created
additional regions. Country outline (ADM0) remains suitable for the homepage map.

## Files

| File | Role |
|------|------|
| `kazakhstan-geo-countries.geojson` | Primary ADM0 outline for SVG build |
| `geoBoundaries-KAZ-ADM0_simplified.geojson` | Backup ADM0 |
| `geoBoundaries-KAZ-ADM0.geojson` | Full-resolution ADM0 archive |
| `geoBoundaries-KAZ-ADM1_simplified.geojson` | ADM1 archive for future region overlays |
