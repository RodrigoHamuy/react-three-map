---
"react-three-map": patch
---

`<Canvas>` and `<Coordinates>` ask the map to repaint when their `latitude`, `longitude` or `altitude` change, so the scene follows also with `frameloop="demand"`.
