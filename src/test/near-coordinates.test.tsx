import { act, createPortal, useThree } from "@react-three/fiber";
import { createRef, useLayoutEffect, useRef } from "react";
import { Object3D, Scene, Vector3Tuple } from "three";
import { describe, expect, it, vi } from 'vitest';
import { Coordinates } from "../api/coordinates";
import { Coords } from "../api/coords";
import { coordsToVector3 } from "../api/coords-to-vector-3";
import { NearCoordinates } from "../api/near-coordinates";
import { useCoords, useEllipsoid } from "../core/use-coords";
import { canvasModes, canvasSize, setUpCanvas } from "./render-canvas";

vi.mock('react-use-measure', () => ({ default: () => [() => undefined, canvasSize] }));

setUpCanvas();

const canvasOrigin = { latitude: 60, longitude: 25, altitude: 0 };
const coordinatesOrigin = { latitude: 48, longitude: 11, altitude: 0 };
const movedCanvasOrigin = { latitude: 60.0005, longitude: 25.0005, altitude: 0 };
const movedCoordinatesOrigin = { latitude: 48.0005, longitude: 11.0005, altitude: 0 };
const nearPoint = { latitude: 60.001, longitude: 25.002 };
const nearPointInCoordinates = { latitude: 48.001, longitude: 11.002 };

/** where its parent is when it mounts, as a layout effect of the scene would see it */
function MountProbe({ position }: { position: { current?: Vector3Tuple } }) {
  const ref = useRef<Object3D>(null);
  useLayoutEffect(() => {
    position.current = ref.current?.parent?.position.toArray();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <object3D ref={ref} />;
}

/** counts its renders, and those of `useCoords` and `useEllipsoid` */
function CoordsReader({ renders, setCanvasStore }: {
  renders: { current: number },
  setCanvasStore?: { current?: (state: object) => void },
}) {
  useCoords();
  useEllipsoid();
  const set = useThree(s => s.set);
  if (setCanvasStore) setCanvasStore.current = set;
  renders.current++;
  return null;
}

function createProbes() {
  return {
    near: createRef<Object3D>(),
    /** a `<NearCoordinates>` in an R3F portal of another library, such as drei's `<Hud>`, with a renderer of its own */
    nearInPortal: createRef<Object3D>(),
    portalScene: new Scene(),
    nearInCoordinates: createRef<Object3D>(),
    nearInCoordinatesOnMount: {} as { current?: Vector3Tuple },
    canvasReaderRenders: { current: 0 },
    coordinatesReaderRenders: { current: 0 },
    /** sets the canvas store, as a moved canvas does */
    setCanvasStore: {} as { current?: (state: object) => void },
  };
}

type Probes = ReturnType<typeof createProbes>;

function scene(probes: Probes, coordinates: Coords) {
  return <>
    <CoordsReader renders={probes.canvasReaderRenders} setCanvasStore={probes.setCanvasStore} />
    <NearCoordinates {...nearPoint}><object3D ref={probes.near} /></NearCoordinates>
    {createPortal(
      <NearCoordinates {...nearPoint}><object3D ref={probes.nearInPortal} /></NearCoordinates>,
      probes.portalScene,
      { gl: { domElement: document.createElement('canvas') } as never },
    )}
    <Coordinates {...coordinates}>
      <CoordsReader renders={probes.coordinatesReaderRenders} />
      <NearCoordinates {...nearPointInCoordinates}>
        <object3D ref={probes.nearInCoordinates} />
        <MountProbe position={probes.nearInCoordinatesOnMount} />
      </NearCoordinates>
    </Coordinates>
  </>;
}

const positionOf = (object: ReturnType<typeof createRef<Object3D>>) => object.current?.parent?.position.toArray();

describe.each(canvasModes)('<NearCoordinates> %s', (_, render) => {

  it('measures from the <Canvas>, also inside another library\'s portal', async () => {
    const probes = createProbes();
    await render(canvasOrigin, scene(probes, coordinatesOrigin));
    expect(positionOf(probes.near)).toEqual(coordsToVector3(nearPoint, canvasOrigin));
    expect(positionOf(probes.nearInPortal)).toEqual(coordsToVector3(nearPoint, canvasOrigin));
  });

  it('measures from its <Coordinates> inside one, from its first render', async () => {
    const probes = createProbes();
    await render(canvasOrigin, scene(probes, coordinatesOrigin));
    const expected = coordsToVector3(nearPointInCoordinates, coordinatesOrigin);
    expect(positionOf(probes.nearInCoordinates)).toEqual(expected);
    expect(probes.nearInCoordinatesOnMount.current).toEqual(expected);
  });

  it('follows a moved <Coordinates>, also when the canvas moves later', async () => {
    const probes = createProbes();
    const { rerender } = await render(canvasOrigin, scene(probes, coordinatesOrigin));
    await rerender(canvasOrigin, scene(probes, movedCoordinatesOrigin));
    await rerender(movedCanvasOrigin, scene(probes, movedCoordinatesOrigin));
    expect(positionOf(probes.nearInCoordinates)).toEqual(coordsToVector3(nearPointInCoordinates, movedCoordinatesOrigin));
    expect(positionOf(probes.near)).toEqual(coordsToVector3(nearPoint, movedCanvasOrigin));
    expect(positionOf(probes.nearInPortal)).toEqual(coordsToVector3(nearPoint, movedCanvasOrigin));
  });

  it('re-renders what reads the coords inside <Coordinates> for its own coords only, not when the canvas moves', async () => {
    const probes = createProbes();
    await render(canvasOrigin, scene(probes, coordinatesOrigin));
    const canvasRenders = probes.canvasReaderRenders.current;
    const coordinatesRenders = probes.coordinatesReaderRenders.current;
    await act(async () => probes.setCanvasStore.current?.({ coords: movedCanvasOrigin }));
    expect(probes.canvasReaderRenders.current).toBeGreaterThan(canvasRenders);
    expect(probes.coordinatesReaderRenders.current).toBe(coordinatesRenders);
  });

});
