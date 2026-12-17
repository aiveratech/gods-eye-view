import assert from 'node:assert/strict';
import test from 'node:test';
import { bindFakeDraw } from '../../testSupport/fakeDrawPort.mjs';
import { fakeCameraPort } from '../../testSupport/fakeCameraPort.mjs';
import { createEarthquakesLayer } from './index.js';

test('a failed refresh keeps the last valid earthquake snapshot visible', async () => {
  let calls = 0;
  const source = {
    label: 'AFAD',
    async getSnapshot() {
      calls += 1;
      if (calls === 1) {
        return [
          {
            stableId: 'afad-1',
            usgsId: 'afad-1',
            lon: 38.088,
            lat: 38.25583,
            depthKm: 6.92,
            mag: 2.8,
            place: 'Akçadağ (Malatya)',
            time: Date.UTC(2026, 9, 13, 11, 52, 5),
          },
        ];
      }
      throw new Error('AFAD temporarily unavailable');
    },
  };
  const viewer = {};
  bindFakeDraw(viewer, {
    camera: fakeCameraPort({ pose: { height: 200_000 } }).port,
  });
  const layer = createEarthquakesLayer({
    source,
    overlayHost: {
      setEntries() {},
      setVisible() {},
      clearSource() {},
      hitTest: () => null,
    },
  });

  layer.init(viewer);
  layer.enable(viewer);
  assert.equal(await layer.update(viewer), true);
  const before = layer.getStats();
  assert.equal(before.count, 1);
  assert.equal(layer.getAnalystRecords()[0].id, 'afad-1');

  assert.equal(await layer.update(viewer), false);
  const after = layer.getStats();
  assert.equal(after.count, 1);
  assert.equal(after.lastUpdate, before.lastUpdate);
  assert.match(after.error, /AFAD temporarily unavailable/);
  assert.equal(layer.getAnalystRecords()[0].id, 'afad-1');

  layer.destroy(viewer);
});
