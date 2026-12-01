import { useCallback } from "react";
import { Vector3Tuple } from "three";
import { useEllipsoid } from "../core/use-coords";
import { Coords } from "./coords";
import { coordsToVector3 } from "./coords-to-vector-3";
import { vector3ToCoords } from "./vector-3-to-coords";

/** `coordsToVector3` with the `ellipsoid` option of the `<Canvas>` it renders in */
export function useCoordsToVector3() {
  const ellipsoid = useEllipsoid();
  return useCallback(
    (point: Coords, origin: Coords): Vector3Tuple => coordsToVector3(point, origin, { ellipsoid }),
    [ellipsoid],
  );
}

/** `vector3ToCoords` with the `ellipsoid` option of the `<Canvas>` it renders in */
export function useVector3ToCoords() {
  const ellipsoid = useEllipsoid();
  return useCallback(
    (position: Vector3Tuple, origin: Coords): Coords => vector3ToCoords(position, origin, { ellipsoid }),
    [ellipsoid],
  );
}
