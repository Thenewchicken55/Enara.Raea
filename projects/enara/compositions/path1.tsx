// The composition root for Path 1: which component, at what size and for how long, once per program.
// The route itself is components/path1-route.tsx — so the fork can mount `Path1Route` without a second registerRoot
// (only one is allowed per program). `raea play compositions/path1.tsx` and every still of the chapter are unchanged.
import { Composition, registerRoot } from "raea";
import { Path1Route } from "../components/path1-route";

const FPS = 60;
const WIDTH = 1280;
const HEIGHT = 720;

registerRoot(() => (
  <Composition id="path1" component={Path1Route} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 600} defaultProps={{ debug: false, reduceMotion: false }} />
));
