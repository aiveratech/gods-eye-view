# ANKA Türkiye adaptation

This fork is the development base for ANKA Türkiye, a Turkey-focused open-data
and geospatial observation platform built on the God's Eye View codebase.

## Upstream and licensing

- Upstream: https://github.com/bilawalsidhu/gods-eye-view
- Preserve the upstream MIT license, copyright notices, and required attribution.
- Keep ANKA branding and product documentation distinct from the upstream project.
- Do not imply endorsement by the upstream author or maintainers.

## Product direction

ANKA is map-first and Turkey-focused. The initial experience should open over
Türkiye and prioritize Turkish-language interface text and clearly attributed,
permitted public data.

## Initial implementation sequence

1. Establish a clean baseline: install with the documented Node.js 24 toolchain,
   run the repository doctor, production build, and unit tests.
2. Map the existing country-start, localization, layer registry, and provider
   configuration extension points before changing application behavior.
3. Add an ANKA application profile: Turkish locale by default, Türkiye start
   view, and ANKA product identity while retaining upstream components.
4. Audit each candidate data provider for geographic coverage, terms, rate
   limits, provenance, freshness, and fallback behavior before enabling it.
5. Add Turkey-specific public-data layers incrementally, each with fixtures,
   attribution, explicit uncertainty/staleness labels, and regression tests.

## Safety and privacy boundaries

- Use open, permitted, and appropriately licensed data.
- No face recognition, identity resolution, covert individual surveillance,
  or person-level tracking.
- No weaponization, target selection, autonomous engagement, or attack planning.
- Keep disaster and emergency workflows human-supervised and focused on
  public safety, situational awareness, and coordination.
- Do not present estimates, simulated data, or stale feeds as verified live facts.

## First target modules

- Earthquakes and geological hazards
- Weather and air quality
- Wildfire and environmental observations
- Water resources and drought indicators
- Disaster response context and public infrastructure resilience

This document is a plan, not evidence that any provider integration or runtime
test has already passed.

## Current implementation status

- ANKA product identity and Türkiye-centered startup view are in place.
- The AFAD earthquake adapter is implemented with response validation, UTC
  timestamp handling, cancellation support, attribution, and automated tests.
- AFAD remains an explicit opt-in through
  `VITE_ANKA_EARTHQUAKE_SOURCE=afad`. USGS remains the default until AFAD's
  applicable reuse/redistribution terms and operational stability are verified
  for the intended deployment.
- The application already contains broader air-quality and weather systems.
  Their provider coverage is not uniformly Türkiye-wide: each layer must show
  its actual provider coverage and observation freshness rather than imply
  national coverage from a global map view.

## Next implementation gates

1. Verify AFAD terms and operational limits before considering it as the
   default earthquake source.
2. Audit air-quality station coverage across Türkiye and clearly distinguish
   measured station readings from modelled spot estimates.
3. Audit weather/radar provider coverage over Türkiye; do not present
   North-American-only radar products as Turkish observations.
4. Add a Türkiye-specific provider only after its terms, attribution, freshness,
   fallback, and fixture-based tests are documented.
5. Plan Turkish UI localization as a complete catalog effort; do not label the
   interface Turkish while most visible strings still fall back to English.
