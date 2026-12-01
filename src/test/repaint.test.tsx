import { describe, expect, it, vi } from 'vitest';
import { Coordinates } from "../api/coordinates";
import { Coords } from "../api/coords";
import { canvasModes, canvasSize, setUpCanvas } from "./render-canvas";

vi.mock('react-use-measure', () => ({ default: () => [() => undefined, canvasSize] }));

setUpCanvas();

const canvasOrigin = { latitude: 60, longitude: 25, altitude: 0 };
const coordinatesOrigin = { latitude: 48, longitude: 11, altitude: 0 };

// nothing in the scene changes when its origin moves, so R3F has no reason of its own to ask for a repaint
function scene(coordinates: Coords) {
  return <>
    <object3D />
    <Coordinates {...coordinates}><object3D /></Coordinates>
  </>;
}

describe.each(canvasModes)('<Canvas frameloop="demand"> %s', (_, render) => {

  it.each([
    ['the canvas moves', { ...canvasOrigin, latitude: 60.0005 }, coordinatesOrigin],
    ['the canvas rises', { ...canvasOrigin, altitude: 10 }, coordinatesOrigin],
    ['a <Coordinates> moves', canvasOrigin, { ...coordinatesOrigin, longitude: 11.0005 }],
  ] as const)('asks the map to repaint when %s', async (_, canvas, coordinates) => {
    const { rerender, testMap } = await render({ ...canvasOrigin, frameloop: 'demand' }, scene(coordinatesOrigin));
    const repaints = testMap.repaints;
    await rerender({ ...canvas, frameloop: 'demand' }, scene(coordinates), 0);
    expect(testMap.repaints).toBeGreaterThan(repaints);
  });

});
