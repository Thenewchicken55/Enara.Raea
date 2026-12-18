// Enara — Path 3, registered for play and renders. The route itself is components/path3-route.tsx, so the fork
// can mount the same component in-process; this file is only the root.
import { Composition, registerRoot } from "raea";
import { FPS, HEIGHT, Path3Route, WIDTH } from "../components/path3-route";

registerRoot(() => (
  <>
    <Composition id="path3" component={Path3Route} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 420} defaultProps={{ debug: true }} />
    {/* the bug, built only to be measured: two 13 m slabs across the gate, and the door unreachable */}
    <Composition id="path3-wallbug" component={Path3Route} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 120} defaultProps={{ debug: true, wall: "godot" }} />
  </>
));
