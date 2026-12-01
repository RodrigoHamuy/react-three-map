import { RootState, _roots, useStore, useThree } from "@react-three/fiber";
import { createContext, useContext, useMemo } from "react";
import { UseBoundStore } from 'zustand';
import { Coords } from "../api/coords";

/** the coords of the closest `<Coordinates>`, which take the place of the `<Canvas>` coords inside it */
export const CoordinatesContext = createContext<Coords | undefined>(undefined);

/**
 * selects from the `<Canvas>` coords in the root store, found through the portals' `previousRoot`: an R3F portal,
 * like drei's `<Hud>`, keeps its first copy of them once they change, and may bring a renderer of its own
 */
function useCanvasCoords<T>(selector: (coords: Coords) => T) {
  let store = useStore();
  for (let previous = store.getState().previousRoot; previous; previous = store.getState().previousRoot) {
    store = previous;
  }
  return store(s => selector((s as any).coords)); // eslint-disable-line @typescript-eslint/no-explicit-any
}

// inside a `<Coordinates>` the canvas coords go unused, so the selector returns a constant and doesn't re-render
export function useCoords() {
  const coordinates = useContext(CoordinatesContext);
  const coords = useCanvasCoords(coords => coordinates ? undefined : coords);
  return (coordinates ?? coords)!; // eslint-disable-line @typescript-eslint/no-non-null-assertion
}

export function useSetCoords({longitude, latitude, altitude}: Coords) {
  
  const canvas = useThree(s => s.gl.domElement);
  useMemo(()=>{
    const store = _roots.get(canvas)!.store; // eslint-disable-line @typescript-eslint/no-non-null-assertion
    const coords : Coords = { longitude, latitude, altitude };
    setCoords(store, coords);
  }, [longitude, latitude, altitude]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function useSetRootCoords(store:UseBoundStore<RootState>, {
  longitude, latitude, altitude
}: Coords) {
  useMemo(()=>{
    setCoords(store, {longitude, latitude, altitude});
  }, [longitude, latitude, altitude]) // eslint-disable-line react-hooks/exhaustive-deps
}

export function setCoords(store:UseBoundStore<RootState>, coords: Coords) {
  store.setState({coords} as any) // eslint-disable-line @typescript-eslint/no-explicit-any
}