// Enara — Path 2, the Tower of Babel, registered for play and renders. The chapter itself is
// components/path2-babel-game.tsx, and the town is components/babel-town.tsx.
import { Composition, registerRoot } from "raea";
import { FPS, HEIGHT, Path2Babel, WIDTH } from "../components/path2-babel-game";

export { playtest } from "../components/path2-babel-game";

registerRoot(() => (
  <>
    <Composition id="path2" component={Path2Babel} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 300} defaultProps={{ quality: "medium" }} />
    {/* the same chapter with the build's own readout (phase, z, y, the decisions): what a still is judged on */}
    <Composition id="path2-build" component={Path2Babel} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 300} defaultProps={{ quality: "medium", debug: true }} />
  </>
));
