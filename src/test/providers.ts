import { MercatorCoordinate as MercatorCoordinateBox } from "mapbox-gl";
import { MercatorCoordinate as MercatorCoordinateLibre } from "maplibre-gl";
import { FromLngLat } from "../core/generic-map";

/** the map providers, by name, with their `MercatorCoordinate.fromLngLat` */
export const providers: [string, FromLngLat][] = [
  ['mapbox', MercatorCoordinateBox.fromLngLat],
  ['maplibre', MercatorCoordinateLibre.fromLngLat],
];
