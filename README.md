# Enara — rebuilt in raea

This is **Enara** (see `/Users/eliaa/Code/Enara/README.md` for the game) built on
[raea](https://raea.io) instead of Unity or Godot. Raea is a rendering and game engine that takes React and
TypeScript and draws on this Mac's own GPU, so the game is a `.tsx` file that plays live and renders to video from
the same code.

The first playable slice is **Forest_Limp**: the man walks away from the crash through a night forest, every few
steps a key prompt asks him to say the Jesus Prayer, and when he has said it enough the limp lets go and the prompts
stop.

**Start here: `projects/enara/README.md`** — how to open and play it, controls, and what is in the slice.

```
Enara.Raea/                 the raea workspace (one git repo)
  projects/enara/           the game
    compositions/forest-limp.tsx   the whole slice: state, rule, camera, QTE, subtitles, sound
    components/forest.tsx          the forest, the wreck, the lights
    components/trail.ts            where the path goes
    assets/audio/                  wind, boot, stumble, prayer tone, the light (generated, placeholder)
    assets/fonts/                  the two faces the game draws with
    tools/make-enara-audio.py      regenerates the sounds
  shared/                   empty, for components more than one project would use
```

Design comes from `/Users/eliaa/Code/Enara/docs/` (IDEATION.md is the spine). The Unity C# was not reused; the
chapter map, the prayer-as-reflex-then-habit idea, the limp as metronome and "light is the interface" are.
