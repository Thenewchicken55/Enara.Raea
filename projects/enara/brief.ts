import { brief } from "raea/brief";

export default brief({
  title: "Enara — Forest_Limp",
  logline:
    "A man walks away from a car he has just crashed, through a night forest, and every few steps the game asks him to say the Jesus Prayer. As he heals, it stops asking.",
  for: "Elia",
  audience: "Elia first, on her own Mac; later players who like slow first-person narrative games.",
  believe: "The prayer is not a mini-game. It is the only thing keeping him upright, and it is the thing he will abandon when he no longer needs it.",
  mode: ["play"],
  voice: "Spare, first person, present tense. No explanations, no tutorial text over the diegesis.",
  sound: "Wind over everything. Boots on wet needles. One soft struck tone per prayer said. After healing, the wind gets quieter and the beat stops.",
  look:
    "Night, no moon in frame. Almost black: the flashlight is the only light that shows the player anything, and it paints a warm pool of dirt path. Pines and bare broadleaves read as silhouettes. Cold blue rim on what the moon reaches. Fog swallows the trail 30 m out.",
  notDoing: [
    "No HUD, no health bar, no score, no minimap.",
    "No fail state: a missed prompt costs a stumble and time, never a death.",
    "No tutorial pop-ups explaining the QTE; the key and the words are the whole interface.",
  ],
});
