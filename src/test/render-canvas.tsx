import { act, extend } from "@react-three/fiber";
import { MercatorCoordinate } from "maplibre-gl";
import { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three";
import { Matrix4, Matrix4Tuple } from "three";
import { afterAll, afterEach, vi } from 'vitest';
import { CanvasProps } from "../api/canvas-props";
import { useCanvasInLayer } from "../core/canvas-in-layer/use-canvas-in-layer";
import { InitCanvasFC } from "../core/canvas-overlay/init-canvas-fc";
import { MapInstance } from "../core/generic-map";
import { createWebGLContext } from "./webgl-context";

/**
 * Renders react-three-map's `<Canvas>` in happy-dom, in a map layer or over the map, with a WebGL context that
 * draws nothing. A test file that uses it also mocks `react-use-measure`, because R3F's `<Canvas>` waits for its
 * container to have a size, which happy-dom never lays out:
 *
 * ```ts
 * vi.mock('react-use-measure', () => ({ default: () => [() => undefined, canvasSize] }));
 * ```
 */

export const canvasSize = { width: 800, height: 600, top: 0, left: 0, bottom: 600, right: 800, x: 0, y: 0 };

export const fromLngLat = MercatorCoordinate.fromLngLat;

/** with the identity as the map's view projection, a camera's `userData.projByView` is its origin matrix */
const identity = new Matrix4().toArray();

/** stubs what R3F needs from a browser, until the test file ends */
export function setUpCanvas() {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('WebGL2RenderingContext', function WebGL2RenderingContext() { /* only checked for existence */ });
  // happy-dom's canvas has no `getContext`
  const getContext = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'getContext');
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
    return createWebGLContext(this);
  } as never;
  extend(THREE);
  afterEach(() => {
    cleanups.splice(0).reverse().forEach(cleanup => cleanup());
  });
  afterAll(() => {
    vi.unstubAllGlobals();
    if (getContext) Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', getContext);
    else delete (HTMLCanvasElement.prototype as Partial<HTMLCanvasElement>).getContext;
  });
}

const cleanups: (() => void)[] = [];

/** a map that counts how often it is asked to repaint */
export interface TestMap {
  map: MapInstance,
  repaints: number,
}

function createMap() {
  const container = document.createElement('div');
  const canvas = document.createElement('canvas');
  canvas.width = canvasSize.width;
  canvas.height = canvasSize.height;
  container.appendChild(canvas);
  document.body.appendChild(container);
  const testMap: TestMap = {
    map: { getCanvas: () => canvas, triggerRepaint: () => { testMap.repaints++; }, on: () => undefined, off: () => undefined },
    repaints: 0,
  };
  return { testMap, container };
}

type Props = Omit<CanvasProps, 'children'>;

/** renders `<Canvas>` again with new props and children, then draws `frames` frames of the map */
export type Rerender = (props: Props, children: ReactNode, frames?: number) => Promise<void>;

/** renders `<Canvas>` as a map layer and draws two frames */
export async function renderInLayer(props: Props, children: ReactNode) {
  const { testMap, container } = createMap();
  const layer: { current?: ReturnType<typeof useCanvasInLayer> } = {};
  function InLayer(props: CanvasProps) {
    layer.current = useCanvasInLayer(props, fromLngLat, testMap.map);
    return null;
  }
  const root = createRoot(document.createElement('div'));
  const rerender: Rerender = async (props, children, frames = 2) => {
    await act(async () => root.render(<InLayer {...props}>{children}</InLayer>));
    for (let i = 0; i < frames; i++) await act(async () => layer.current?.render(null as never, identity));
  };
  cleanups.push(() => act(() => {
    root.unmount();
    layer.current?.onRemove();
    container.remove();
  }));
  await rerender(props, children);
  return { rerender, testMap };
}

/** renders `<Canvas overlay>` on a canvas over the map and draws two frames */
export async function renderOverlay(props: Props, children: ReactNode) {
  const { testMap, container } = createMap();
  let onRender: ((mx: Matrix4Tuple) => void) | undefined;
  const root = createRoot(document.createElement('div'));
  const rerender: Rerender = async (props, children, frames = 2) => {
    await act(async () => root.render(
      <InitCanvasFC {...props} map={testMap.map} fromLngLat={fromLngLat} setOnRender={callback => { onRender = callback(); }}>
        {children}
      </InitCanvasFC>
    ));
    for (let i = 0; i < frames; i++) await act(async () => onRender?.(identity));
  };
  cleanups.push(() => act(() => {
    root.unmount();
    container.remove();
  }));
  await rerender(props, children);
  return { rerender, testMap };
}

/** both ways of rendering, for `describe.each` */
export const canvasModes = [
  ['in a map layer', renderInLayer],
  ['over the map', renderOverlay],
] as const;
