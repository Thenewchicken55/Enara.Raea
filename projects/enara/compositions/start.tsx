// Enara — Start: one way in. The forest opening plays; his feet reach the junction's three lights; the forest
// records which light took him in the save it already writes (enara.forest-limp.v1, choice: idol|babel|monastery),
// and this composition reads that record, holds the junction long enough for its card to be read, and names the
// chapter that choice opens.
//
// The forest is played, never rewritten: ForestLimp is mounted as it ships.
//
// Each chapter is split out of its composition into components/<path>-route.tsx so it can be mounted here, in this
// program: `registerRoot` is allowed once per program, and a chapter that is only a root of its own cannot be played
// from the fork at all. All three are wired:
//   path1     components/path1-route.tsx · Path1Route
//   path2     components/path2-route.tsx · Path2Route
//   path3     components/path3-route.tsx · Path3Route
// A boot readout prints what was read from disk. `defaultProps.choice` forces a chapter for a capture.
import { AbsoluteFill, Composition, registerRoot, Sequence, useCurrentFrame, useVideoConfig } from "raea";
import { FPS, ForestLimp, HEIGHT, WIDTH } from "../components/limp-game";
import { Path1Route } from "../components/path1-route";
import { Path2Route } from "../components/path2-route";
import { Path3Route } from "../components/path3-route";

const SAVE_KEY = "enara.forest-limp.v1";
const SERIF = "Enara Serif";
const SANS = "Enara Sans";

type Choice = "idol" | "babel" | "monastery";
const CHOICES: Choice[] = ["idol", "babel", "monastery"];

/** The three ways the junction offers. The lines are the forest's own, verbatim (components/limp-game.tsx LINES). */
const CHAPTERS: Record<Choice, { name: string; line: string; module: string; mount?: () => unknown }> = {
  idol: {
    name: "PATH 1 — THE IDOL",
    line: "Gold, hanging on a felled oak. It turns its head to watch you pass.",
    module: "components/path1-route.tsx · Path1Route",
    mount: () => <Path1Route />,
  },
  babel: { name: "PATH 2 — BABEL", line: "Fire, and voices in every tongue, hauling stone up a tower.", module: "components/path2-route.tsx · Path2Route", mount: () => <Path2Route /> },
  monastery: {
    name: "PATH 3 — THE MONASTERY",
    line: "A cold white lantern, and a bell rung once.",
    module: "components/path3-route.tsx · Path3Route",
    mount: () => <Path3Route />,
  },
};

/** How long the junction holds after a light takes him, so its card reads before the chapter would replace it. */
const HOLD = FPS * 7;

/** What the save says, read now. Null before a light has taken him, and when there is no store at all. */
function readChoice(): Choice | null {
  const store = (globalThis as { localStorage?: Storage }).localStorage;
  if (!store) return null;
  try {
    const save = JSON.parse(store.getItem(SAVE_KEY) ?? "null") as { choice?: string } | null;
    const found = save?.choice as Choice | undefined;
    return found && CHOICES.includes(found) ? found : null;
  } catch {
    return null;
  }
}

/** The readout's boot half: the save as it stood when this program started. */
const BOOT = readChoice();
/** The frame the choice arrived on, so the hold is measured from it. */
let tookAt = -1;

export function Start() {
  const frame = useCurrentFrame();
  const { defaultProps } = useVideoConfig();
  const props = defaultProps as { debug?: boolean; choice?: Choice | "" };
  const debug = Boolean(props.debug);
  const forced = props.choice && CHOICES.includes(props.choice) ? props.choice : null;
  const live = forced ?? readChoice();

  if (frame < tookAt) tookAt = -1;
  if (live && tookAt < 0) tookAt = forced ? 0 : frame;

  const handed = live !== null && tookAt >= 0 && frame >= tookAt + HOLD;
  const chapter = handed && live ? CHAPTERS[live] : null;

  return (
    <AbsoluteFill style={{ background: "#05070a" }}>
      {chapter?.mount ? <Sequence from={tookAt + HOLD}>{chapter.mount()}</Sequence> : <ForestLimp />}
      {chapter && !chapter.mount && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            gap: 26,
            textAlign: "center",
            color: "#e9e1cf",
            background: `rgba(5,7,10,${Math.min(1, (frame - tookAt - HOLD) / 90)})`,
          }}
        >
          <div style={{ fontFamily: SANS, fontSize: 24, letterSpacing: 7, color: "#d9b978" }}>ENARA</div>
          <div style={{ width: 150, height: 1, background: "linear-gradient(90deg, rgba(217,185,120,0), rgba(217,185,120,0.7), rgba(217,185,120,0))" }} />
          <div style={{ fontFamily: SERIF, fontSize: 66, letterSpacing: 5 }}>{chapter.name}</div>
          <div style={{ maxWidth: 760, fontFamily: SERIF, fontSize: 30, lineHeight: 1.5, color: "rgba(233,225,207,0.86)" }}>{chapter.line}</div>
          {frame - tookAt - HOLD >= 150 && (
            <div style={{ fontFamily: "monospace", fontSize: 20, color: "rgba(233,225,207,0.42)" }}>{`chapter ${chapter.module}`}</div>
          )}
        </AbsoluteFill>
      )}
      {debug && (
        <div style={{ position: "absolute", right: 16, top: 8, fontFamily: "monospace", fontSize: 13, color: "rgba(210,205,190,0.75)" }}>
          {`start: boot choice${BOOT ?? "-"} · now choice${live ?? "-"} · taken ${tookAt < 0 ? "-" : tookAt} · hold ${HOLD} · chapter${chapter ? live ?? "-" : "-"}`}
        </div>
      )}
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <Composition id="start" component={Start} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FPS * 330} defaultProps={{ debug: false }} />
));
