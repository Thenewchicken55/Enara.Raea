# Audio sources

Two kinds of file here, and it matters which is which.

**Made by the project's own script** (`tools/make-enara-audio.py`, Python standard library only, no download):
`wind.wav`, `step.wav`, `stumble.wav`, `prayer.wav`, `light.wav`, and Path 1's four new cues — `shriek.wav`,
`sizzle.wav`, `ring.wav`, `hum.wav`, `click.wav`, `dial.wav`. Regenerate them with
`python3 tools/make-enara-audio.py assets/audio` (and `--path1` for the six Path 1 added). They are ours: no licence
attached, nothing to attribute.

**CC0 / public domain**, brought across from the Godot project's `assets/audio` (`SOURCES.md` there is the primary
record; every one is CC0, attribution is not required, redistribution is allowed). These are the ones no synthesis can
fake — a bell, a choir, an impact:

| here | from (Godot) | source | used by |
|---|---|---|---|
| `bell.ogg` | `bell.ogg` | "impactBell_heavy_000.ogg", Kenney "Impact Sounds", kenney.nl, CC0 | Path 1's bells: the cadence every 18 s (§7.3), the angel's two, the door |
| `hymn.ogg` | `church_hymn.ogg` | "Creepy Incoherent Chanting", alternate take, OwlishMedia, OpenGameArt, CC0 | Path 1's hymn as the church nears (§7.3) — "the hymns … fill the road" |
| `creak.wav` | `creak.wav` | "creak1.ogg", Kenney "RPG Audio", kenney.nl, CC0 | the Devil's trigger and the idol's, and the vessels' clatter (three, 40 ms apart, §7.2) |
| `shatter.wav` | `crash.wav` | "impactMining_003.ogg", Kenney "Impact Sounds", CC0 | the Devil's vanish (§7.2), the rope giving and the first flare of the sigil (§7.5, §7.6) |
| `whip.wav` | `whip.wav` | "impactGlass_heavy_001.ogg", Kenney "Impact Sounds", CC0 | the rope giving under *Pull yourself free* (§7.6) |
| `rumble.ogg` | `rumble.ogg` | "deep_rumble.ogg", gmason, OpenGameArt, CC0 | Baal's refusal, when the gold goes to stone (§7.4) |
| `heartbeat.ogg` | `heartbeat.ogg` | "heartbeat_slow_0.wav", bart, OpenGameArt, CC0 | the noose room, at −10 dB (§7.6) |

The files were renamed to say what Path 1 uses them for; nothing was re-encoded or creatively altered, so the licence
carries over unchanged.

`assets/audio/voice/<line key>.wav` is the reserved slot for recorded lines (`handoffs/path1-content.md` §4.1): one
file per line key, and a key without a file draws no audio and changes no logic.
