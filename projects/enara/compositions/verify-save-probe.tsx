// A verification instrument: does the engine's native host let a composition reach a file it can come back to?
// Runs its calls at module load (before frame 0) and prints every answer, so one `raea play --snapshot` tells the whole
// story: whether __raea_call is there, whether fs.open answers, whether a write is visible on a read back.
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from "raea";
import { bootLine, loadSave, savingEnabled } from "../components/game-save";

const say = (s: string) => s;
const rows: string[] = [];
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const b64 = (t: string): string => {
  const b = new TextEncoder().encode(t);
  let out = "";
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : "=") + (i + 2 < b.length ? B64[n & 63] : "=");
  }
  return out;
};
const bridge = (globalThis as { __raea_call?: (name: string, json: string) => string | undefined }).__raea_call;
rows.push(`bridge ${bridge ? "present" : "ABSENT"}`);

const call = (name: string, args: unknown): unknown => {
  if (!bridge) return "no bridge";
  try {
    const out = bridge(name, JSON.stringify(args));
    return out === undefined || out === "" ? undefined : JSON.parse(out);
  } catch (e) {
    return `threw ${e instanceof Error ? e.message : String(e)}`;
  }
};

const atob_ = (s: string): string => {
  try {
    return new TextDecoder().decode(Uint8Array.from((globalThis as { atob?: (x: string) => string }).atob!(s), (c) => c.charCodeAt(0)));
  } catch {
    return "(no atob)";
  }
};
rows.push(`window ${JSON.stringify(call("raea.window.get", {}))}`);
rows.push(`has ${["raea.window.set", "os.open", "media.live", "bevy.app.open", "cli.raea", "frame.png"].map((n) => `${n}:${JSON.stringify(call("host.has", { name: n }))}`).join(" ")}`);
rows.push(`env ${["RAEA_ROOT", "RAEA_RENDER", "RAEA_PLAY", "BEVY_TSX_STORAGE", "RAEA_AUDIO_BOUNCE", "BEVY_TSX_UI", "PWD", "RAEA_ENTRY"].map((n) => `${n}:${JSON.stringify(call("host.env", { name: n }))}`).join(" ")}`);
const home = call("host.env", { name: "HOME" }) as string | null;
rows.push(`HOME ${home ?? "?"}`);
const root = `${home ?? "/tmp"}/.capy/work/enara-save`;
const opened = call("fs.open", { root }) as { id: number; root: string } | string;
rows.push(`fs.open ${JSON.stringify(opened)}`);
if (opened && typeof opened === "object") {
  const at = "/probe.json";
  const before = call("fs.read", { id: opened.id, path: at });
  rows.push(`read before ${JSON.stringify(before)}`);
  const wrote = call("fs.write", { id: opened.id, path: at, data: b64(JSON.stringify({ choice: "idol", z: -93.45, at: Date.now() })) });
  rows.push(`write ${JSON.stringify(wrote)}`);
  const after = call("fs.read", { id: opened.id, path: at });
  rows.push(`read after ${JSON.stringify(after)}`);
  if (typeof after === "string") rows.push(`decoded ${atob_(after)}`);
  rows.push(`exists ${JSON.stringify(call("fs.exists", { id: opened.id, path: at }))}`);
}

export function SaveProbe() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#101010", padding: 24, fontFamily: "monospace", fontSize: 15, color: "#e8e0cc", lineHeight: 1.45 }}>
      <div>frame {frame}</div>
      {rows.map((r, i) => (
        <div key={i}>{say(r)}</div>
      ))}
    </AbsoluteFill>
  );
}

/** The gate, in one frame: a composition that never called enableSave must report the save off and read nothing. */
const gateRows = [savingEnabled() ? "saving ENABLED" : "saving OFF", bootLine(), `loadSave ${JSON.stringify(loadSave())}`];
export function SaveGate() {
  return (
    <AbsoluteFill style={{ background: "#101010", padding: 24, fontFamily: "monospace", fontSize: 18, color: "#e8e0cc", lineHeight: 1.6 }}>
      {gateRows.map((r, i) => (
        <div key={i}>{r}</div>
      ))}
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <>
    <Composition id="verify-save-probe" component={SaveProbe} width={1280} height={720} fps={60} durationInFrames={600} />
    <Composition id="verify-save-gate" component={SaveGate} width={1280} height={720} fps={60} durationInFrames={600} />
  </>
));
