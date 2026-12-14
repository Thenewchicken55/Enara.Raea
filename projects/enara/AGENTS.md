# Agents

Run `raea context .` here before any work: the taste, this project's brief.ts and script.ts, its look and the guides
its modes need, in the order to read them. Specs are TypeScript (`export default brief({...})` from "raea/brief").

Where files go (docs/layout.feature):

- compositions/: what renders, a registerRoot <Composition> or a default export; versions are NAME-v2.tsx
- components/: what compositions import; every prop is a component whose props animate it
- assets/: media in (footage, stills, audio, models, fonts) and the brand kit in assets/brand/
- artifacts/: the small React apps posted to the feed
- out/: renders

The workspace's shared/ holds the same five folders for every project: import them as
`@shared/components/desk`, never by a relative path out of this folder.

## Quality gate — every change, before it is called done

Elia's rule for this repository: **quality only improves**. No change lands until these have been run, and the
numbers go in the commit message.

1. **Look at the frames you changed.** Render the same moments before and after (`raea render compositions/forest-limp.tsx
   --input ../../.capy/work/keys-win.json --at 300,2100,3450 -o stills-before/`), open both, and say what improved. A
   change you cannot see is not a graphics change.
2. **Measure the frame, in a window.** `raea play compositions/forest-limp.tsx --size 1280x720 --seconds 10
   --input-script keys-win-script.json --json /tmp/play.json`, then read `presented_fps`. The offscreen player lies
   (it reported 41 fps where the window gave 22); only the windowed number counts. Compare with the cost table in
   README.md and never accept a drop without naming what it bought.
3. **Re-check the loop.** The scripted happy run must reach `pray8 healed` and stop prompting (frame ~2100 of
   `keys-win.json`), and a run that presses no keys must miss and stumble without dying. A lighting pass that breaks
   the beat is a regression, not a look.
4. **Stay inside the look.** The palette, the light rig and the silhouette rules are in README.md, "The look
   (locked)". A new colour or a new light is a change to that section, made deliberately, not a local decision.
5. **Run raea's own checks.** `raea check`/the render's findings must not gain an error; a new finding is either
   fixed or written down with why it stands.
6. **Write down what you could not verify.** Frame rate, sound, save/resume: name what was checked and what was
   assumed. Making a claim without a frame behind it is how the Godot project went wrong.

"Better" means: the frame reads more like the design (night, one light, silhouettes, the prayer as the only verb),
without losing the beat and without losing frames. More effects is not better. More assets is not better unless the
silhouette or the light reads better at 720p.
