import { MathUtils, Vector3Tuple } from "three";
import { Coords, CoordsOptions } from "./coords";
import { latitudeFromMercatorY, mercatorY } from "../core/mercator-y";
import { radiiOfCurvature } from "../core/radii-of-curvature";

export function vector3ToCoords(position: Vector3Tuple, origin: Coords, options?: CoordsOptions): Coords {
  const [x, y, z] = position;
  const radii = radiiOfCurvature(origin.latitude, options?.ellipsoid);
  const cosOriginLatitude = Math.cos(origin.latitude * MathUtils.DEG2RAD);
  // with `ellipsoid`, the exact inverse of `coordsToVector3`; without it, the first-order inverse it always was
  const latitude = options?.ellipsoid
    ? latitudeFromMercatorY(mercatorY(origin.latitude) - z / (radii.north * cosOriginLatitude))
    : origin.latitude + (-z / radii.north) * MathUtils.RAD2DEG;
  const longitude = origin.longitude + (x / radii.east) * MathUtils.RAD2DEG / cosOriginLatitude;
  // the map draws an altitude in meters at the point's latitude
  const altitude = options?.ellipsoid
    ? ((origin.altitude || 0) + y) * Math.cos(latitude * MathUtils.DEG2RAD) / cosOriginLatitude
    : (origin.altitude || 0) + y;
  const coords: Coords = { latitude, longitude, altitude };
  return coords;
}