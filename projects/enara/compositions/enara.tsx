// Enara's playable entry — the one composition that plays the game: the forest opening, the junction, and the chapter
// the light he walks into opens, all in this program.
//
// This is also the one place that turns the save on (components/game-save.ts enableSave). Every other composition under
// compositions/ is a render: they never call it, so they print `boot: save off` and writing nothing whatever is on the
// player's disk. The forest through the fork to a chapter is components/entry.tsx.
import { Composition, registerRoot } from "raea";
import { FPS, HEIGHT, WIDTH } from "../components/limp-game";
import { enableSave } from "../components/game-save";
import { EntryRun, hudOn } from "../components/entry";

enableSave();

registerRoot(() => (
  <Composition id="enara" component={EntryRun} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 900} defaultProps={{ debug: hudOn(), choice: "" }} />
));
