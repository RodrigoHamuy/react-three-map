import { RootState, _roots, useStore, useThree } from "@react-three/fiber";
import { createContext, useContext, useMemo } from "react";
import { UseBoundStore } from 'zustand';
import { Coords, CoordsOptions } from "../api/coords";

/** the coords of the closest `<Coordinates>`, which take the place of the `<Canvas>` coords inside it */
export const CoordinatesContext = createContext<(Coords & CoordsOptions) | undefined>(undefined);

/**
 * selects from the `<Canvas>` coords in the root store, found through the portals' `previousRoot`: an R3F portal,
 * like drei's `<Hud>`, keeps its first copy of them once they change, and may bring a renderer of its own
 */
function useCanvasCoords<T>(selector: (coords: Coords & CoordsOptions) => T) {
  let store = useStore();
  for (let previous = store.getState().previousRoot; previous; previous = store.getState().previousRoot) {
    store = previous;
  }
  return store(s => selector((s as any).coords)); // eslint-disable-line @typescript-eslint/no-explicit-any
}

// inside a `<Coordinates>` the canvas coords go unused, so the selectors return a constant and don't re-render
export function useCoords() {
  const coordinates = useContext(CoordinatesContext);
  const coords = useCanvasCoords(coords => coordinates ? undefined : coords);
  return (coordinates ?? coords)!; // eslint-disable-line @typescript-eslint/no-non-null-assertion
}

/** the `ellipsoid` option of the `<Canvas>`, without re-rendering when its coordinates change */
export function useEllipsoid() {
  const coordinates = useContext(CoordinatesContext);
  const ellipsoid = useCanvasCoords(coords => coordinates ? undefined : coords?.ellipsoid);
  return coordinates ? coordinates.ellipsoid : ellipsoid;
}

export function useSetCoords({longitude, latitude, altitude, ellipsoid}: Coords & CoordsOptions) {
  
  const canvas = useThree(s => s.gl.domElement);
  useMemo(()=>{
    const store = _roots.get(canvas)!.store; // eslint-disable-line @typescript-eslint/no-non-null-assertion
    const coords : Coords & CoordsOptions = { longitude, latitude, altitude, ellipsoid };
    setCoords(store, coords);
  }, [longitude, latitude, altitude, ellipsoid]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function useSetRootCoords(store:UseBoundStore<RootState>, {
  longitude, latitude, altitude, ellipsoid
}: Coords & CoordsOptions) {
  useMemo(()=>{
    setCoords(store, {longitude, latitude, altitude, ellipsoid});
  }, [longitude, latitude, altitude, ellipsoid]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function setCoords(store:UseBoundStore<RootState>, coords: Coords & CoordsOptions) {
  store.setState({coords} as any) // eslint-disable-line @typescript-eslint/no-explicit-any
}