---
"react-three-map": patch
---

`<NearCoordinates>` inside `<Coordinates>` measures from the coordinates of that `<Coordinates>`, instead of from the `<Canvas>`. Inside an R3F portal of another library, such as drei's `<Hud>`, `<NearCoordinates>` follows the `<Canvas>` when it moves.
