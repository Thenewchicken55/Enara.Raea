// Enara — Start: the fork, captured on its own. The forest is played as it ships; his feet reach the junction's three
// lights; the light that takes him holds long enough for its card to read; the chapter it opened then runs in this same
// program (components/entry.tsx).
//
// The slot is read through components/game-save.ts (loadSave), never `globalThis.localStorage`, which this page does not
// have. This root does *not* call enableSave(): saving belongs to compositions/enara.tsx, so the readout here says what
// this run actually read — nothing, saving off — and a render of the fork never touches the player's save. A capture can
// name a chapter with `--props '{"debug":true,"choice":"idol"}'`; a person walks it in compositions/enara.tsx.
import { Composition, registerRoot } from "raea";
import { FPS, HEIGHT, WIDTH } from "../components/limp-game";
import { EntryRun, hudOn } from "../components/entry";

registerRoot(() => (
  <Composition id="start" component={EntryRun} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 600} defaultProps={{ debug: hudOn(), choice: "" }} />
));
