// The same walk, booted on the high quality tier: `raea play compositions/forest-limp-high.tsx --size 1280x720`
// registers this file's one composition as the first, so it is what the window plays and what a run measures.
import { Composition, registerRoot } from "raea";
import { FPS, ForestLimp, HEIGHT, WIDTH } from "../components/limp-game";


registerRoot(() => (
  <Composition
    id="forest-limp-high"
    component={ForestLimp}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={FPS * 180}
    defaultProps={{ debug: false, quality: "high" }}
  />
));
