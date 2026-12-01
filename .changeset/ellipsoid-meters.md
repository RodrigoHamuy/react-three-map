---
"react-three-map": minor
---

Add an opt-in `ellipsoid` prop to `<Canvas>`, an `{ ellipsoid }` option to `coordsToVector3` and `vector3ToCoords`, and the hooks `useCoordsToVector3` and `useVector3ToCoords`, which apply the `<Canvas>` option. With it, the scene's x and z axes are in meters on the WGS84 ellipsoid at the canvas origin, instead of the map's own meters, which Mapbox and MapLibre take on a 6,371,008.8 m sphere and which are 0.3 % too long east-west at 50°N. Without it, the scene keeps the map's meters, and `coordsToVector3` and `vector3ToCoords` return what they did before.
