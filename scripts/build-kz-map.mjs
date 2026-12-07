/**
 * Build geographically accurate Kazakhstan SVG map for Mamyr homepage.
 * Uses local geoBoundaries GeoJSON + d3-geo (build-time only).
 *
 * Run: npm run build:map
 */
import fs from "node:fs";
import nodePath from "node:path";
import { fileURLToPath } from "node:url";
import { geoArea, geoConicConformal, geoPath } from "d3-geo";

const __dirname = nodePath.dirname(fileURLToPath(import.meta.url));
const ROOT = nodePath.resolve(__dirname, "..");
const GEO = nodePath.join(ROOT, "data", "geo");
const OUT_SVG = nodePath.join(ROOT, "assets", "images", "map", "kazakhstan.svg");
const OUT_COORDS = nodePath.join(ROOT, "data", "map-cities.json");

const WIDTH = 960;
const HEIGHT = 520;
const PAD = [16, 16, 28, 16]; // top, right, bottom, left

/**
 * Approximate city centers [lon, lat].
 * Kostanay lon completed from gazetteer (~63.6246) — user list was truncated.
 * Uralsk / Ust-Kamenogorsk from GeoNames / Wikipedia.
 */
const CITIES = [
  { id: "almaty", nameRu: "Алматы", nameKz: "Алматы", lon: 76.8897, lat: 43.2389, labelDx: 10, labelDy: 5, anchor: "start" },
  { id: "astana", nameRu: "Астана", nameKz: "Астана", lon: 71.4491, lat: 51.1694, labelDx: 10, labelDy: -4, anchor: "start" },
  { id: "shymkent", nameRu: "Шымкент", nameKz: "Шымкент", lon: 69.5901, lat: 42.3417, labelDx: -10, labelDy: 5, anchor: "end" },
  { id: "aktau", nameRu: "Актау", nameKz: "Ақтау", lon: 51.1975, lat: 43.6532, labelDx: 12, labelDy: -8, anchor: "start" },
  { id: "aktobe", nameRu: "Актобе", nameKz: "Ақтөбе", lon: 57.167, lat: 50.2839, labelDx: 10, labelDy: -4, anchor: "start" },
  { id: "atyrau", nameRu: "Атырау", nameKz: "Атырау", lon: 51.9238, lat: 47.0945, labelDx: 10, labelDy: 5, anchor: "start" },
  { id: "karaganda", nameRu: "Караганда", nameKz: "Қарағанды", lon: 73.0855, lat: 49.8064, labelDx: 10, labelDy: 14, anchor: "start" },
  { id: "kostanay", nameRu: "Костанай", nameKz: "Қостанай", lon: 63.6246, lat: 53.2144, labelDx: 10, labelDy: -4, anchor: "start" },
  { id: "uralsk", nameRu: "Уральск", nameKz: "Орал", lon: 51.3725, lat: 51.2225, labelDx: 10, labelDy: -4, anchor: "start" },
  { id: "ust-kamenogorsk", nameRu: "Усть-Каменогорск", nameKz: "Өскемен", lon: 82.6059, lat: 49.9714, labelDx: -10, labelDy: -4, anchor: "end" },
];

function roundPath(d, decimals = 1) {
  if (!d) return "";
  return d.replace(/(-?\d+\.\d+)/g, (m) => Number(m).toFixed(decimals));
}

function loadJson(file) {
  return JSON.parse(fs.readFileSync(nodePath.join(GEO, file), "utf8"));
}

/** geoBoundaries rings are clockwise; d3-geo expects CCW exteriors. */
function rewindRing(ring) {
  return ring.slice().reverse();
}

function rewindGeometry(geometry) {
  if (!geometry) return geometry;
  if (geometry.type === "Polygon") {
    return { ...geometry, coordinates: geometry.coordinates.map(rewindRing) };
  }
  if (geometry.type === "MultiPolygon") {
    return {
      ...geometry,
      coordinates: geometry.coordinates.map((poly) => poly.map(rewindRing)),
    };
  }
  return geometry;
}

function asFeature(geojson, { rewind = false } = {}) {
  const fix = (geometry) => (rewind ? rewindGeometry(geometry) : geometry);
  if (geojson.type === "FeatureCollection") {
    const features = geojson.features.map((f) => ({
      ...f,
      geometry: fix(f.geometry),
    }));
    if (features.length === 1) return features[0];
    return { type: "FeatureCollection", features };
  }
  if (geojson.type === "Feature") {
    return { ...geojson, geometry: fix(geojson.geometry) };
  }
  return {
    type: "Feature",
    properties: {},
    geometry: fix(geojson),
  };
}

function normalizeCountry(feature) {
  // d3-geo expects exterior rings CCW; invert only when area ≈ full sphere
  if (geoArea(feature) > 1) {
    return {
      ...feature,
      geometry: rewindGeometry(feature.geometry),
    };
  }
  return feature;
}

/**
 * Keep only the mainland outer ring:
 * - drop Caspian islets
 * - drop interior rings (lakes/holes) — solid corporate silhouette
 */
function filterSignificantPolygons(feature, minPts = 200) {
  const g = feature.geometry;
  const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
  const kept = polys
    .map((poly) => {
      const outer = poly[0];
      return {
        poly: [outer], // discard holes
        pts: outer?.length || 0,
        area: geoArea({ type: "Polygon", coordinates: [outer] }),
      };
    })
    .filter((x) => x.pts >= minPts && x.area > 0.001 && x.area < 1)
    .sort((a, b) => b.area - a.area)
    .map((x) => x.poly);

  if (!kept.length) return feature;
  return {
    ...feature,
    geometry: {
      type: kept.length === 1 ? "Polygon" : "MultiPolygon",
      coordinates: kept.length === 1 ? kept[0] : kept,
    },
  };
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function main() {
  // Prefer cleaner Natural Earth–derived outline from datasets/geo-countries;
  // geoBoundaries ADM0/ADM1 remain stored locally (see data/geo/LICENSE.md).
  let adm0 = normalizeCountry(
    filterSignificantPolygons(asFeature(loadJson("kazakhstan-geo-countries.geojson")))
  );
  if (geoArea(adm0) > 1) {
    adm0 = normalizeCountry(
      filterSignificantPolygons(asFeature(loadJson("geoBoundaries-KAZ-ADM0_simplified.geojson")))
    );
  }

  // Conic conformal tuned for Kazakhstan (~41–56°N, ~46–88°E)
  const projection = geoConicConformal()
    .parallels([47, 54])
    .rotate([-70, 0]);

  projection.fitExtent(
    [
      [PAD[3], PAD[0]],
      [WIDTH - PAD[1], HEIGHT - PAD[2]],
    ],
    adm0
  );

  const geoPathGen = geoPath(projection);
  const countryPath = roundPath(geoPathGen(adm0));

  const projectedCities = CITIES.map((c) => {
    const xy = projection([c.lon, c.lat]);
    if (!xy) throw new Error(`Projection failed for ${c.id}`);
    return {
      ...c,
      x: Number(xy[0].toFixed(1)),
      y: Number(xy[1].toFixed(1)),
    };
  });

  for (const c of projectedCities) {
    if (c.x < 0 || c.y < 0 || c.x > WIDTH || c.y > HEIGHT) {
      console.warn(`WARN: ${c.id} outside viewBox:`, c.x, c.y);
    }
  }

  const markersSvg = projectedCities
    .map((c) => {
      const lx = (c.x + c.labelDx).toFixed(1);
      const ly = (c.y + c.labelDy).toFixed(1);
      return `    <g class="kz-marker" data-city-id="${c.id}" tabindex="0" role="button" aria-label="${escapeXml(c.nameRu)}">
      <circle class="kz-marker__hit" cx="${c.x}" cy="${c.y}" r="14" fill="transparent" />
      <circle class="kz-marker__dot" cx="${c.x}" cy="${c.y}" r="5.5" fill="#123D2E" stroke="#fff" stroke-width="2" />
      <text class="kz-marker__label" x="${lx}" y="${ly}" text-anchor="${c.anchor}" dominant-baseline="middle" fill="#123D2E" font-size="12" font-weight="600" font-family="Segoe UI, Arial, sans-serif" paint-order="stroke" stroke="rgba(244,243,239,0.95)" stroke-width="3" stroke-linejoin="round">${escapeXml(c.nameRu)}</text>
    </g>`;
    })
    .join("\n");

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg
  id="kz-map"
  xmlns="http://www.w3.org/2000/svg"
  viewBox="0 0 ${WIDTH} ${HEIGHT}"
  role="img"
  aria-label="Карта филиалов МАМЫР в Казахстане"
>
  <title>Филиалы МАМЫР в Казахстане</title>
  <desc>Географическая карта Казахстана с маркерами городов присутствия МАМЫР. Границы: geoBoundaries (ODbL 1.0), проекция geoConicConformal.</desc>
  <style>
    .kz-marker { cursor: pointer; }
    .kz-marker__label { pointer-events: none; user-select: none; }
    .kz-marker.is-active .kz-marker__dot { fill: #F3C343; stroke: #123D2E; }
  </style>

  <g class="kz-land">
    <path
      class="kz-fill"
      fill="#dce9e3"
      stroke="#123D2E"
      stroke-width="1.5"
      stroke-linejoin="round"
      d="${countryPath}"
    />
  </g>

  <g id="kz-markers" class="kz-markers">
${markersSvg}
  </g>
</svg>
`;

  fs.mkdirSync(nodePath.dirname(OUT_SVG), { recursive: true });
  fs.writeFileSync(OUT_SVG, svg, "utf8");
  fs.writeFileSync(
    OUT_COORDS,
    JSON.stringify(
      {
        source: "Projected with d3-geo geoConicConformal from geoBoundaries KAZ ADM0 (rewound)",
        license: "ODbL 1.0 — see data/geo/LICENSE.md",
        projection: {
          type: "geoConicConformal",
          parallels: [47, 54],
          rotate: [-70, 0],
          width: WIDTH,
          height: HEIGHT,
          padding: PAD,
        },
        cities: projectedCities.map(({ id, nameRu, nameKz, lon, lat, x, y }) => ({
          id,
          nameRu,
          nameKz,
          lon,
          lat,
          x,
          y,
        })),
      },
      null,
      2
    ),
    "utf8"
  );

  const sizeKb = (fs.statSync(OUT_SVG).size / 1024).toFixed(1);
  console.log(`Wrote ${OUT_SVG} (${sizeKb} KB)`);
  console.log(`Wrote ${OUT_COORDS}`);
  console.log(
    "Cities:",
    projectedCities.map((c) => `${c.id}(${c.x},${c.y})`).join(", ")
  );
}

main();
