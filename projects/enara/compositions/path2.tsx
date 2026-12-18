// Path 2 — the Babel valley, booted standalone for `raea play compositions/path2.tsx`.
// The chapter itself is components/path2-route.tsx, so the fork can mount it in its own program.
import { Composition, registerRoot } from "raea";
import { Path2Route } from "../components/path2-route";

const W = 1280;
const H = 720;
const FPS = 60;

registerRoot(() => <Composition id="path2" component={Path2Route} width={W} height={H} fps={FPS} durationInFrames={FPS * 120} defaultProps={{ debug: false }} />);
