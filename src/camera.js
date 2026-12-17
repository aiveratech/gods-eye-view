import { toRadians } from './geo/index.js';
import { cameraOf } from './render/rendererOf.js';

/**
 * ANKA start view: a country-scale view centred over Türkiye.
 */
export const START_VIEW = Object.freeze({
  lon: 35,
  lat: 39,
  height: 7800000,
});

/**
 * Put the camera at a start view without a flight. A host may pass a city
 * (`{ lon, lat, height, heading?, pitch? }`, angles in degrees) instead of
 * the planet.
 */
export function applyStartView(viewer, view = START_VIEW) {
  const { lon, lat, height, heading = 0, pitch = -90 } = view;
  cameraOf(viewer).setView({
    destination: { lon, lat, height },
    orientation: {
      heading: toRadians(heading),
      pitch: toRadians(pitch),
      roll: 0,
    },
  });
}
