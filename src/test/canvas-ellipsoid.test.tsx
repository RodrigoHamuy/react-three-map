import { createPortal, useThree } from "@react-three/fiber";
import { createRef, useEffect } from "react";
import { Matrix4Tuple, Object3D, PerspectiveCamera, Scene, Vector3Tuple } from "three";
import { describe, expect, it, vi } from 'vitest';
import { Coordinates } from "../api/coordinates";
import { coordsToVector3 } from "../api/coords-to-vector-3";
import { NearCoordinates } from "../api/near-coordinates";
import { useCoordsToVector3, useVector3ToCoords } from "../api/use-coords-conversion";
import { vector3ToCoords } from "../api/vector-3-to-coords";
import { coordsToMatrix } from "../core/coords-to-matrix";
import { canvasModes, canvasSize, fromLngLat, setUpCanvas } from "./render-canvas";

vi.mock('react-use-measure', () => ({ default: () => [() => undefined, canvasSize] }));

setUpCanvas();

const canvasOrigin = { latitude: 60, longitude: 25, altitude: 0 };
const coordinatesOrigin = { latitude: 48, longitude: 11, altitude: 0 };
const nearPoint = { latitude: 60.001, longitude: 25.002 };
const nearPointInCoordinates = { latitude: 48.001, longitude: 11.002 };

/** the scene's camera, and the camera of a `<Coordinates>` portal */
function CameraProbe({ camera }: { camera: { current?: PerspectiveCamera } }) {
  const current = useThree(s => s.camera) as PerspectiveCamera;
  useEffect(() => { camera.current = current; });
  return null;
}

interface Conversions {
  toVector3?: ReturnType<typeof useCoordsToVector3>,
  toCoords?: ReturnType<typeof useVector3ToCoords>,
}

/** keeps the conversion functions of the hooks where it renders */
function ConversionProbe({ conversions }: { conversions: Conversions }) {
  conversions.toVector3 = useCoordsToVector3();
  conversions.toCoords = useVector3ToCoords();
  return null;
}

function createProbes() {
  return {
    canvasCamera: {} as { current?: PerspectiveCamera },
    coordinatesCamera: {} as { current?: PerspectiveCamera },
    near: createRef<Object3D>(),
    /** a `<NearCoordinates>` in an R3F portal of another library, such as drei's `<Hud>` */
    nearInPortal: createRef<Object3D>(),
    portalScene: new Scene(),
    nearInCoordinates: createRef<Object3D>(),
    canvasConversions: {} as Conversions,
    coordinatesConversions: {} as Conversions,
  };
}

type Probes = ReturnType<typeof createProbes>;

function scene(probes: Probes) {
  return <>
    <CameraProbe camera={probes.canvasCamera} />
    <ConversionProbe conversions={probes.canvasConversions} />
    <NearCoordinates {...nearPoint}><object3D ref={probes.near} /></NearCoordinates>
    {createPortal(
      <NearCoordinates {...nearPoint}><object3D ref={probes.nearInPortal} /></NearCoordinates>,
      probes.portalScene,
    )}
    <Coordinates {...coordinatesOrigin}>
      <CameraProbe camera={probes.coordinatesCamera} />
      <ConversionProbe conversions={probes.coordinatesConversions} />
      <NearCoordinates {...nearPointInCoordinates}><object3D ref={probes.nearInCoordinates} /></NearCoordinates>
    </Coordinates>
  </>;
}

/** the origin matrix a camera renders with, when the map's view projection is the identity */
function originOf(camera?: PerspectiveCamera) {
  return camera?.userData.projByView as Matrix4Tuple | undefined;
}

function expectMatricesCloseTo(actual: Matrix4Tuple | undefined, expected: Matrix4Tuple) {
  expect(actual).toBeDefined();
  actual?.forEach((value, i) => expect(value).toBeCloseTo(expected[i], 12));
}

const positionOf = (object: ReturnType<typeof createRef<Object3D>>) => object.current?.parent?.position.toArray();

function expectEllipsoidScene(probes: Probes, ellipsoid: boolean) {
  expectMatricesCloseTo(originOf(probes.canvasCamera.current), coordsToMatrix({ ...canvasOrigin, ellipsoid, fromLngLat }));
  expectMatricesCloseTo(originOf(probes.coordinatesCamera.current), coordsToMatrix({ ...coordinatesOrigin, ellipsoid, fromLngLat }));
  expect(positionOf(probes.near)).toEqual(coordsToVector3(nearPoint, canvasOrigin, { ellipsoid }));
  expect(positionOf(probes.nearInPortal)).toEqual(coordsToVector3(nearPoint, canvasOrigin, { ellipsoid }));
  expect(positionOf(probes.nearInCoordinates))
    .toEqual(coordsToVector3(nearPointInCoordinates, coordinatesOrigin, { ellipsoid }));
  // the hooks convert with the canvas's `ellipsoid`, also inside a `<Coordinates>`
  const position: Vector3Tuple = [300, 20, -400];
  for (const conversions of [probes.canvasConversions, probes.coordinatesConversions]) {
    expect(conversions.toVector3?.(nearPoint, canvasOrigin)).toEqual(coordsToVector3(nearPoint, canvasOrigin, { ellipsoid }));
    expect(conversions.toCoords?.(position, coordinatesOrigin))
      .toEqual(vector3ToCoords(position, coordinatesOrigin, { ellipsoid }));
  }
}

describe.each(canvasModes)('<Canvas ellipsoid> %s', (_, render) => {

  it('places the scene, <Coordinates> and <NearCoordinates> in WGS84 meters', async () => {
    const probes = createProbes();
    await render({ ...canvasOrigin, ellipsoid: true }, scene(probes));
    expectEllipsoidScene(probes, true);
  });

  it('keeps the map\'s meters without the prop', async () => {
    const probes = createProbes();
    await render(canvasOrigin, scene(probes));
    expectEllipsoidScene(probes, false);
  });

  it.each([
    [undefined, true],
    [true, undefined],
    [false, true],
    [true, false],
  ])('follows the prop when it changes from %s to %s', async (from, to) => {
    const probes = createProbes();
    const { rerender } = await render({ ...canvasOrigin, ellipsoid: from }, scene(probes));
    await rerender({ ...canvasOrigin, ellipsoid: to }, scene(probes));
    expectEllipsoidScene(probes, !!to);
  });

  it('asks the map to repaint when the prop changes, also on demand', async () => {
    // nothing in this scene changes with the prop, so R3F has no reason of its own to ask for a repaint
    const empty = <Coordinates {...coordinatesOrigin}><object3D /></Coordinates>;
    const { rerender, testMap } = await render({ ...canvasOrigin, frameloop: 'demand' }, empty);
    const repaints = testMap.repaints;
    await rerender({ ...canvasOrigin, frameloop: 'demand', ellipsoid: true }, empty, 0);
    expect(testMap.repaints).toBeGreaterThan(repaints);
  });

});
