import { normalizeEarthquakeSnapshot } from './records.js';
const API_URL =
  'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson';
/** Request and validate a complete USGS snapshot before it can replace displayed events. */
export function createUsgsEarthquakeSource({
  fetchImpl = (...args) => globalThis.fetch(...args),
} = {}) {
  return {
    // i18n-ignore: source-provider identifier, not translatable UI copy.
    label: 'USGS',
    async getSnapshot({ signal } = {}) {
      signal?.throwIfAborted();
      const response = await fetchImpl(API_URL, { signal });
      if (!response.ok) throw new Error(`USGS HTTP ${response.status}`);
      const payload = await response.json();
      signal?.throwIfAborted();
      const rows = normalizeEarthquakeSnapshot(payload);
      if (!rows) throw new Error('Malformed USGS response');
      return rows;
    },
  };
}

const AFAD_API_URL =
  'https://servisnet.afad.gov.tr/apigateway/deprem/apiv2/event/filter';

/**
 * Convert AFAD's documented GeoJSON properties to the shared earthquake
 * record shape. AFAD timestamps are UTC and its coordinates are [lon, lat].
 */
function normalizeAfadSnapshot(payload) {
  // AFAD's GeoJSON response is an array containing one FeatureCollection.
  const collection = Array.isArray(payload)
    ? payload.find((item) => item?.type === 'FeatureCollection')
    : payload;
  if (
    collection?.type !== 'FeatureCollection' ||
    !Array.isArray(collection.features)
  )
    return null;

  const features = [];
  for (const feature of collection.features) {
    const geometry = feature?.geometry;
    const coordinates = geometry?.coordinates;
    const properties = feature?.properties;
    if (
      feature?.type !== 'Feature' ||
      geometry?.type !== 'Point' ||
      !Array.isArray(coordinates) ||
      coordinates.length < 2 ||
      !properties ||
      typeof properties !== 'object' ||
      Array.isArray(properties)
    )
      return null;

    // AFAD documents numeric fields as strings in GeoJSON properties.
    const lon = Number(coordinates[0] ?? properties.Longitude);
    const lat = Number(coordinates[1] ?? properties.Latitude);
    const rawDepth = properties.Depth ?? coordinates[2];
    const depthKm =
      rawDepth == null || rawDepth === '' ? null : Number(rawDepth);
    const mag = Number(properties.Magnitude);
    const rawDate = properties.Date;
    // AFAD's documented timestamps have no zone suffix but are UTC.
    const time =
      typeof rawDate === 'string'
        ? Date.parse(
            /(?:Z|[+-]\d{2}:?\d{2})$/i.test(rawDate)
              ? rawDate
              : `${rawDate}Z`,
          )
        : Number.NaN;
    const eventId = properties.EventID ?? feature.id;
    if (
      !Number.isFinite(lon) ||
      !Number.isFinite(lat) ||
      !Number.isFinite(mag) ||
      !Number.isFinite(time) ||
      (depthKm !== null && !Number.isFinite(depthKm)) ||
      eventId == null ||
      eventId === ''
    )
      return null;

    features.push({
      type: 'Feature',
      id: String(eventId),
      geometry: {
        type: 'Point',
        coordinates: [lon, lat, depthKm],
      },
      properties: {
        mag,
        time,
        place:
          typeof properties.Location === 'string'
            ? properties.Location
            : null,
        type: 'earthquake',
      },
    });
  }

  return normalizeEarthquakeSnapshot({
    type: 'FeatureCollection',
    features,
  });
}

/**
 * AFAD's public earthquake feed. Requests the Türkiye region only and
 * refreshes no more frequently than the service's published 10 s guidance.
 */
export function createAfadEarthquakeSource({
  fetchImpl = (...args) => globalThis.fetch(...args),
} = {}) {
  const params = new URLSearchParams({
    minlat: '34.5',
    maxlat: '43',
    minlon: '25',
    maxlon: '45.5',
    minmag: '2.5',
    limit: '1000',
    orderby: 'timedesc',
    format: 'geojson',
  });
  const url = `${AFAD_API_URL}?${params.toString()}`;

  return {
    // i18n-ignore: source-provider identifier, not translatable UI copy.
    label: 'AFAD',
    async getSnapshot({ signal } = {}) {
      signal?.throwIfAborted();
      const response = await fetchImpl(url, {
        signal,
        headers: { Accept: 'application/geo+json, application/json' },
      });
      if (!response.ok) throw new Error(`AFAD HTTP ${response.status}`);
      const payload = await response.json();
      signal?.throwIfAborted();
      const rows = normalizeAfadSnapshot(payload);
      if (!rows) throw new Error('Malformed AFAD GeoJSON response');
      return rows;
    },
  };
}
