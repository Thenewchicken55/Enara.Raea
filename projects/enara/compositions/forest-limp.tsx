// Enara — Forest_Limp, registered for play and renders. The game itself is components/limp-game.tsx.
import { Composition, registerRoot } from "raea";
import { FPS, ForestLimp, HEIGHT, WIDTH } from "../components/limp-game";

export { playtest } from "../components/limp-game";

registerRoot(() => (
  <>
    <Composition id="forest-limp" component={ForestLimp} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 180} defaultProps={{ debug: false }} />
    {/* the same walk, cut at 20 s: what a capture renders, and what the frame is measured on */}
    <Composition id="forest-limp-opening" component={ForestLimp} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 20} defaultProps={{ debug: false }} />
  </>
));
