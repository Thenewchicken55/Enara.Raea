// Enara — the Ending, registered for play and renders. The chapter is components/ending-route.tsx, so the entry can
// mount the same component in-process; this file is only the root.
//
// defaultProps forces a choice so this file boots alone on a Path 3 save's shape (`raea play` refuses --props): a
// `raea render ... --props '{"choice":"babel","flags":["gave_alms_babel"]}'` overrides it per capture. The HUD is on,
// because the HUD is the proof: it prints the state readout and the boot line, and the boot line is where the
// composition says saving is off.
//
// The scene is scene-length, not a card: with Path 2's three decisions it runs about eighty seconds, and its fade-out
// comes after the last line, never at sixty. 150 s of composition leaves a person all the time in the world to answer.
import { Composition, registerRoot } from "raea";
import { EndingRoute } from "../components/ending-route";

const W = 1280;
const H = 720;
const FPS = 60;

registerRoot(() => (
  <Composition
    id="ending"
    component={EndingRoute}
    width={W}
    height={H}
    fps={FPS}
    durationInFrames={FPS * 150}
    defaultProps={{ debug: true, choice: "monastery", flags: ["psalm_sung", "comforted_pilgrim_monastery"] }}
  />
));
