import assert from 'node:assert/strict';
import test from 'node:test';
import { createAfadEarthquakeSource } from './source.js';

const feature = (overrides = {}) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [38.088, 38.25583] },
  properties: {
    EventID: '731364',
    Date: '2026-10-13T11:52:05',
    Magnitude: '2.8',
    Depth: '6.92',
    Location: 'Akçadağ (Malatya)',
    ...overrides,
  },
});

const response = (payload, options = {}) => ({
  ok: options.ok ?? true,
  status: options.status ?? 200,
  json: async () => payload,
});

test('AFAD source normalizes the documented array-wrapped FeatureCollection', async () => {
  let requestedUrl;
  const source = createAfadEarthquakeSource({
    fetchImpl: async (url) => {
      requestedUrl = new URL(url);
      return response([{ type: 'FeatureCollection', features: [feature()] }]);
    },
  });

  const rows = await source.getSnapshot();
  assert.equal(source.label, 'AFAD');
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0], {
    stableId: '731364',
    usgsId: '731364',
    lon: 38.088,
    lat: 38.25583,
    depthKm: 6.92,
    mag: 2.8,
    place: 'Akçadağ (Malatya)',
    time: Date.parse('2026-10-13T11:52:05Z'),
  });
  assert.equal(requestedUrl.searchParams.get('format'), 'geojson');
  assert.equal(requestedUrl.searchParams.get('minlat'), '34.5');
  assert.equal(requestedUrl.searchParams.get('maxlat'), '43');
  assert.equal(requestedUrl.searchParams.get('minlon'), '25');
  assert.equal(requestedUrl.searchParams.get('maxlon'), '45.5');
  assert.equal(requestedUrl.searchParams.get('minmag'), '2.5');
});

test('AFAD source preserves explicit timezone offsets and optional depth', async () => {
  const source = createAfadEarthquakeSource({
    fetchImpl: async () =>
      response({
        type: 'FeatureCollection',
        features: [
          {
            ...feature({ Date: '2026-10-13T14:52:05+03:00', Depth: null }),
            geometry: { type: 'Point', coordinates: [38.088, 38.25583] },
          },
        ],
      }),
  });
  const [row] = await source.getSnapshot();
  assert.equal(row.time, Date.parse('2026-10-13T11:52:05Z'));
  assert.equal(row.depthKm, null);
});

test('AFAD source rejects malformed payloads instead of replacing the snapshot', async () => {
  for (const payload of [
    null,
    {},
    [{ type: 'FeatureCollection', features: 'invalid' }],
    [
      {
        type: 'FeatureCollection',
        features: [feature({ Magnitude: 'not-a-number' })],
      },
    ],
  ]) {
    const source = createAfadEarthquakeSource({
      fetchImpl: async () => response(payload),
    });
    await assert.rejects(source.getSnapshot(), /Malformed AFAD GeoJSON response/);
  }
});

test('AFAD source reports HTTP failures', async () => {
  const source = createAfadEarthquakeSource({
    fetchImpl: async () => response(null, { ok: false, status: 503 }),
  });
  await assert.rejects(source.getSnapshot(), /AFAD HTTP 503/);
});

test('AFAD source forwards abort signals and stops before parsing an aborted response', async () => {
  const controller = new AbortController();
  let receivedSignal;
  const source = createAfadEarthquakeSource({
    fetchImpl: async (_url, options) => {
      receivedSignal = options.signal;
      controller.abort();
      return response([{ type: 'FeatureCollection', features: [feature()] }]);
    },
  });
  await assert.rejects(
    source.getSnapshot({ signal: controller.signal }),
    { name: 'AbortError' },
  );
  assert.equal(receivedSignal, controller.signal);
});
