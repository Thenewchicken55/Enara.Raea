// One text surface for the dialogue paths: a speaker row, the body, and a numbered decision list, all inside the
// locked look (EB Garamond 33 at bottom 92 in an 860 column). Path 1 predates it and draws its own; Paths 2 and 3
// share this one. No panel, no HUD, no cursor — the picture is the panel.
import type { CSSProperties } from "react";

export const SERIF = "Enara Serif";
export const SANS = "Enara Sans";

/** The reading position, and the only new look value: Godot's speaker colour, Color(0.9, 0.74, 0.36). */
export const DIALOGUE = {
  width: 860,
  bottom: 92,
  rowHeight: 46,
  /** between the options' block and the body above it */
  gap: 26,
  size: 33,
  speaker: "#e6bd5c",
  body: "#e7dfcd",
  /** a decision's unhovered rows */
  dim: 0.62,
} as const;

export interface DialogueLine {
  who: string;
  text: string;
  /** the five king lines' tongue: EN, LA, GR, RU, AR — drawn in the card slot, never inside the line */
  tag?: string;
}

export interface DialogueProps {
  line: DialogueLine | null;
  /** how many characters of the body have typed out */
  typed: number;
  /** the prompt's rows, when a decision is up */
  options?: readonly string[] | null;
  /** which row the pointer is over, or -1 */
  hover?: number;
  /** the language tag to show in the card slot (bottom 158), with or without a line */
  tag?: string;
  /** the speaker list's own opacity: decisions dim the body a little */
  dim?: number;
}

/** The row a pointer is over during a decision: the fold hit-tests with this, the renderer draws with the same
 *  numbers, so a click lands where it looks like it does. Composition px. */
export function optionAt(y: number, count: number, height: number): number {
  if (count <= 0) return -1;
  const bottom = height - DIALOGUE.bottom;
  if (y > bottom || y < bottom - count * DIALOGUE.rowHeight) return -1;
  const fromBottom = Math.floor((bottom - y) / DIALOGUE.rowHeight);
  return Math.max(0, Math.min(count - 1, count - 1 - fromBottom));
}

/** The 860 column's left edge, for a click's x test. */
export const COLUMN_LEFT = (1280 - DIALOGUE.width) / 2;
export const COLUMN_RIGHT = COLUMN_LEFT + DIALOGUE.width;

export function Dialogue({ line, typed, options = null, hover = -1, tag, dim = 1 }: DialogueProps) {
  const rows = options ?? [];
  const optionsHeight = rows.length ? rows.length * DIALOGUE.rowHeight + DIALOGUE.gap : 0;
  const body = line ? line.text.slice(0, Math.max(0, Math.min(line.text.length, typed))) : "";
  // the tongue sits above the line it belongs to: the card's 158 is where it lands when there is no body under it
  const lines = line ? Math.max(1, Math.ceil(line.text.length / 52)) : 0;
  const tagBottom = line
    ? DIALOGUE.bottom + optionsHeight + (line.who ? 28 : 0) + lines * Math.round(DIALOGUE.size * 1.38) + 16
    : 158;
  const bodyStyle: CSSProperties = {
    fontFamily: SERIF,
    fontSize: DIALOGUE.size,
    lineHeight: 1.38,
    letterSpacing: 0.4,
    color: DIALOGUE.body,
    textAlign: "center",
    maxWidth: DIALOGUE.width,
    textShadow: "0 2px 24px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,0.9)",
    opacity: dim,
  };
  return (
    <>
      {tag && (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: tagBottom, display: "flex", justifyContent: "center" }}>
          <div style={{ fontFamily: SANS, fontSize: 12, letterSpacing: 2.6, color: "rgba(231,223,203,0.55)" }}>{tag}</div>
        </div>
      )}
      {rows.length > 0 && (
        <div data-allow-overlap style={{ position: "absolute", left: 0, right: 0, bottom: DIALOGUE.bottom, display: "flex", justifyContent: "center" }}>
          <div style={{ width: DIALOGUE.width }}>
            {rows.map((label, i) => {
              const on = i === hover;
              return (
                <div
                  key={i}
                  style={{
                    height: DIALOGUE.rowHeight,
                    display: "flex",
                    alignItems: "baseline",
                    gap: 14,
                    paddingLeft: 18,
                    opacity: on ? 1 : DIALOGUE.dim,
                    position: "relative",
                  }}
                >
                  {on && <div style={{ position: "absolute", left: 0, top: 5, bottom: 9, width: 1.5, background: DIALOGUE.speaker }} />}
                  <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 20, color: DIALOGUE.speaker, width: 22 }}>
                    {i + 1}.
                  </div>
                  <div style={{ fontFamily: SERIF, fontSize: 27, lineHeight: 1.28, color: DIALOGUE.body }}>{label}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {(line || rows.length > 0) && (
        <div
          data-allow-overlap
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: DIALOGUE.bottom + optionsHeight,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "0 120px",
          }}
        >
          {line && line.who && (
            <div
              style={{
                fontFamily: SANS,
                fontSize: 12,
                letterSpacing: 2.6,
                textTransform: "uppercase",
                color: DIALOGUE.speaker,
                marginBottom: 10,
                opacity: dim,
              }}
            >
              {line.who}
            </div>
          )}
          {line && body && <div style={bodyStyle}>{body}</div>}
        </div>
      )}
    </>
  );
}

/** A fragment of the babble: one tongue at a time at the bottom, gone in three quarters of a second. The
 *  unreadability is the beat, so it is never lengthened to be read. */
export function Flash({ text, opacity }: { text: string; opacity: number }) {
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 100,
        display: "flex",
        justifyContent: "center",
        opacity,
      }}
    >
      <div
        style={{
          fontFamily: SERIF,
          fontSize: 32,
          letterSpacing: 0.6,
          color: DIALOGUE.body,
          textShadow: "0 2px 22px rgba(0,0,0,0.95)",
        }}
      >
        {text}
      </div>
    </div>
  );
}
