import { RootState } from "@react-three/fiber";
import { useEffect } from "react";
import { Matrix4Tuple, PerspectiveCamera } from "three";
import { UseBoundStore } from "zustand";
import { MapInstance } from "../generic-map";
import { syncCamera } from "../sync-camera";
import { useFunction } from "../use-function";
import { R3M } from "../use-r3m";

export function useRender({
  map, origin, useThree, frameloop, r3m,
} :{
  map: MapInstance,
  origin: Matrix4Tuple,
  useThree: UseBoundStore<RootState>,
  frameloop?: 'always' | 'demand',
  r3m: R3M
}) {
  const render = useFunction((_gl: WebGL2RenderingContext, projViewMx: number[] | {defaultProjectionData: {mainMatrix: Record<string, number>}}) => {
    const pVMx = 'defaultProjectionData' in projViewMx ? Object.values(projViewMx.defaultProjectionData.mainMatrix) : projViewMx;
    r3m.viewProjMx.splice(0, 16, ...pVMx)
    const state = useThree.getState();
    const camera = state.camera as PerspectiveCamera;
    const {gl, advance} = state;
    syncCamera(camera as PerspectiveCamera, origin, pVMx as Matrix4Tuple);
    gl.resetState();
    advance(Date.now() * 0.001, true);
    if (!frameloop || frameloop === 'always') map.triggerRepaint();
  })

  // a moved origin or a change of `ellipsoid` only shows once the map draws again, also with `frameloop="demand"`
  useEffect(() => {
    map.triggerRepaint();
  }, [map, origin]);

  return render;
}