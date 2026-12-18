# Enara

**Enara** is a short first-person game about a man who crashes his car in a forest at night. He walks away from the
wreck limping, saying the Jesus Prayer as he goes; at the end of the trail a light opens one of three paths, and each
of them ends in a hospital ward.

It is built on [raea](https://raea.io), a rendering and game engine that takes React and TypeScript and draws on your
own GPU. The whole game is `.tsx` files — no engine project, no asset pipeline, no build step — and the same code
plays live (`raea play`) and renders to video.

## Play it

You need raea installed, which is free: get it from [raea.io](https://raea.io), or with
`curl -fsSL https://raea.io/install | sh` on Linux and `irm https://raea.io/install.ps1 | iex` in PowerShell on
Windows. Then clone this repository and run the launcher for your system:

| | |
|---|---|
| macOS | double-click `run/enara.command` |
| Linux | `./run/enara.sh` |
| Windows | double-click `run\enara.bat` |

**Full instructions — installing raea, the controls, where the save lives, and what to do when it will not start —
are in [docs/PLAY.md](docs/PLAY.md).**

W/↑ walks, A/D or ←/→ turns, E interacts and advances text, Enter advances and restarts a chapter.

A playtest build is attached to the [v0.3-enara-playtest](https://github.com/Thenewchicken55/Enara.Raea/releases/tag/v0.3-enara-playtest)
release as a source archive, with stills from each path.

## What is in it

- **The forest.** You wake by the wreck, limp away, and every few steps a key appears: press it and the man says the
  next part of the Jesus Prayer. Say it eight times and the limp lets go — the temptation the rest of the game is
  about. At the junction, the light records which path you take.
- **Path 1 — the roadside idol.** The old man's seven snares, then Baal at the roadside: question him, refuse him,
  pray against him, walk away, or worship him and take the covenant. On through the companion, the Woman of Light, an
  attic vision, a church and an icon.
- **Path 2 — the tower.** A town with a beggar, a theft and a thief, then the climb of Babel: the king's five
  tongues, the babble of many voices, and the fall.
- **Path 3 — the monastery.** The gate, the chant, and Psalm 50 read, whispered and heard — never sung.
- **The ending.** All three paths end in the same ward: the denial, the remembering, the resolution.

## The repository

```
Enara.Raea/                    the raea workspace (one git repo)
  projects/enara/              the game
    compositions/enara.tsx     the entry: forest → junction → the path you chose → ending, one program
    compositions/*.tsx         every other scene as a standalone composition that renders
    components/                the forest, the three routes, the ending, the save, the HUD
    assets/                    textures (generated, never downloaded), fonts, audio
  run/                         the launcher for each OS
  docs/PLAY.md                 how to play it
  shared/                      components more than one project would use
```

Design comes from `/Users/eliaa/Code/Enara/docs/` in the original Godot project (`IDEATION.md` is the spine): the
chapter map, the prayer-as-reflex-then-habit idea, the limp as metronome and "light is the interface" are carried
over. `projects/enara/docs/` holds the build's own record of what each chapter is meant to do and what has been
verified; `projects/enara/.raea/` is raea's own scratch space and is not needed to play.
