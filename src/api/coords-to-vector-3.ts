import { MathUtils, Vector3Tuple } from 'three';
import { Coords, CoordsOptions } from './coords';
import { mercatorY } from "../core/mercator-y";
import { radiiOfCurvature } from "../core/radii-of-curvature";


const mercatorScaleLookup: { [key: number]: number } = {};

function getMercatorScale(lat: number): number {
  const index = Math.round(lat * 1000);
  if (mercatorScaleLookup[index] === undefined) {
    mercatorScaleLookup[index] = 1 / Math.cos(lat * MathUtils.DEG2RAD);
  }
  return mercatorScaleLookup[index];
}

export function averageMercatorScale(originLat: number, pointLat: number, steps = 10): number {
  let totalScale = 0;
  const latStep = (pointLat - originLat) / steps;
  for (let i = 0; i <= steps; i++) {
    const lat = originLat + latStep * i;
    totalScale += getMercatorScale(lat);
  }
  return totalScale / (steps + 1);
}

export function coordsToVector3(point: Coords, origin: Coords, options?: CoordsOptions): Vector3Tuple {
  const latitudeDiff = (point.latitude - origin.latitude) * MathUtils.DEG2RAD;
  const longitudeDiff = (point.longitude - origin.longitude) * MathUtils.DEG2RAD;
  const altitudeDiff = (point.altitude || 0) - (origin.altitude || 0);
  const radii = radiiOfCurvature(origin.latitude, options?.ellipsoid);
  const cosOriginLatitude = Math.cos(origin.latitude * MathUtils.DEG2RAD);

  const x = longitudeDiff * radii.east * cosOriginLatitude;
  const y = altitudeDiff;

  if (options?.ellipsoid) {
    // where the canvas matrix draws the point: its Web Mercator y, and its altitude, which the map draws in meters
    // at the point's latitude, both in meters at the origin
    const z = -radii.north * cosOriginLatitude * (mercatorY(point.latitude) - mercatorY(origin.latitude));
    const height = (point.altitude || 0) * cosOriginLatitude / Math.cos(point.latitude * MathUtils.DEG2RAD) - (origin.altitude || 0);
    return [x, height, z];
  }

  // dynamic step size based on latitude difference. calculate the mercator unit scale at origin
  // and the scale average along the line to the point for better accuracy far from origin
  const steps = Math.ceil(Math.abs(point.latitude - origin.latitude)) * 100 + 1;
  const avgScale = averageMercatorScale(origin.latitude, point.latitude, steps);

  const z = ((-latitudeDiff * radii.north) / getMercatorScale(origin.latitude)) * avgScale;
  return [x, y, z] as Vector3Tuple;
}