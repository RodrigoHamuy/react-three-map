import { MathUtils } from "three";

/** Web Mercator's y of a latitude, on a sphere of radius 1, growing northwards */
export function mercatorY(lat: number): number {
  return Math.log(Math.tan(Math.PI / 4 + lat * MathUtils.DEG2RAD / 2));
}

/** the latitude of a Web Mercator y, the inverse of `mercatorY` */
export function latitudeFromMercatorY(y: number): number {
  return (2 * Math.atan(Math.exp(y)) - Math.PI / 2) * MathUtils.RAD2DEG;
}
