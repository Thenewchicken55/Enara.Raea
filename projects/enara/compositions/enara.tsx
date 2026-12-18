// Enara's playable entry: the forest opening, with the one save slot on (components/save-store.ts) so a quit is a
// resume. Every other composition under compositions/ stays a render: they never call enableSave, so a render of the
// wreck is always the wreck whatever is on the player's disk.
//
// This is the seam the fork chapter extends: the choice the forest's junction writes is what Paths 1, 2 and 3 boot from.
import { Composition, registerRoot } from "raea";
import { FPS, HEIGHT, WIDTH, ForestLimp } from "../components/limp-game";
import { enableSave } from "../components/game-save";

enableSave();

registerRoot(() => (
  <Composition id="enara" component={ForestLimp} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 180} defaultProps={{ debug: false }} />
));
