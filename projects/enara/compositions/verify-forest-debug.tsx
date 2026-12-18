// A verification instrument, not a game composition: the same ForestLimp the forest registers, with the debug HUD on
// so a snapshot of a live `raea play` carries the boot line (`boot: save v1 … choiceidol`) and the phase.
// The save key and the fold are the shipped ones - this file only flips `debug`.
import { Composition, registerRoot } from "raea";
import { FPS, HEIGHT, WIDTH, ForestLimp } from "../components/limp-game";

registerRoot(() => (
  <Composition
    id="verify-forest-debug"
    component={ForestLimp}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={FPS * 180}
    defaultProps={{ debug: true }}
  />
));
