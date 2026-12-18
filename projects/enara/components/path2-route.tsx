// Path 2 — first playable slice: the Babel valley and the beggar's choice, and the thief's choice past it.
// The component lives here, apart from its composition, because a raea program has exactly one root: the fork
// (compositions/start.tsx) imports this route and mounts it, while compositions/path2.tsx boots it standalone.
import { AbsoluteFill, useCurrentFrame, useGameState, useVideoConfig, type FrameInput } from "raea";
import { Cone, Cylinder, Sphere } from "raea/3d";
import { AmbientLight, DirectionalLight, PointLight } from "raea/light";
import { StandardMaterial } from "raea/pbr";
import { Cuboid, Mesh3d } from "raea/mesh";
import { Quat, Transform } from "raea/transform";
import { Camera3d } from "raea/camera";
import { Fog } from "raea/3d";
import { Grade, gradeLook } from "raea/post_process";

const W = 1280;
const H = 720;
const FPS = 60;
const INITIAL = { x: 0, z: 8, stage: 0, line: 0, choice: 0, prev: [] as string[] };
type Game = typeof INITIAL;

function step(s: Game, input: FrameInput): Game {
  const keys = input.keys.map((key) => key.length === 1 ? key.toLowerCase() : key);
  const pressed = keys.filter((key) => !s.prev.includes(key));
  let { x, z, stage, line, choice } = s;
  const walking = stage === 0 || stage === 4 || stage === 7 || stage === 11;
  if (walking && (keys.includes("w") || keys.includes("ArrowUp"))) z -= 2.2 / FPS;
  if (walking && (keys.includes("s") || keys.includes("ArrowDown"))) z += 1.1 / FPS;
  if (keys.includes("a") || keys.includes("ArrowLeft")) x -= 1.5 / FPS;
  if (keys.includes("d") || keys.includes("ArrowRight")) x += 1.5 / FPS;
  x = Math.max(-3, Math.min(3, x));

  if (stage === 0 && z <= -14) { stage = 1; line = 0; }
  if (stage === 1 && pressed.includes("e")) { stage = 2; line = 0; }
  if (stage === 2) {
    if (pressed.includes("1")) { choice = 1; stage = 3; line = 0; }
    if (pressed.includes("2")) { choice = 2; stage = 3; line = 0; }
    if (pressed.includes("3")) { choice = 3; stage = 3; line = 0; }
  }
  if (stage === 3 && pressed.includes("e")) { stage = 4; line = 0; }
  if (stage === 4 && z <= -39) { stage = 5; line = 0; }
  if (stage === 5 && pressed.includes("e")) { stage = 6; line = 0; }
  if (stage === 6 && pressed.includes("e")) { stage = 7; line = 0; }
  if (stage === 7 && z <= -68) { stage = 8; line = 0; }
  if (stage === 8 && pressed.includes("e")) { stage = 9; choice = 0; }
  if (stage === 9) {
    if (pressed.includes("1")) { choice = 1; stage = 10; }
    if (pressed.includes("2")) { choice = 2; stage = 10; }
    if (pressed.includes("3")) { choice = 3; stage = 10; }
  }
  if (stage === 10 && pressed.includes("e")) stage = 11;
  if (stage === 11 && z <= -90) stage = 12;
  return { x, z, stage, line, choice, prev: keys };
}

function Block({ x, y, z, size, color, name }: { x:number; y:number; z:number; size:[number,number,number]; color:string; name:string }) {
  return <Mesh3d transform={Transform.fromXyz(x,y,z)} name={name} allowOverlap><Cuboid half_size={[size[0]/2,size[1]/2,size[2]/2]} /><StandardMaterial base_color={color} perceptual_roughness={0.96} reflectance={0.01} /></Mesh3d>;
}

export function Path2Route({ debug = false }: { debug?: boolean }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = useGameState(INITIAL, (state, input) => step(state, input));
  const prompt = s.stage === 1 || s.stage === 3 || s.stage === 5 || s.stage === 6 || s.stage === 8 || s.stage === 10;
  return <AbsoluteFill style={{ background: "#07090c", overflow: "hidden" }}>
    <Camera3d transform={Transform.fromXyz(s.x,1.62,s.z).lookingAt([s.x,2.1,s.z-12])} projection={{Perspective:{fov:1.02}}} />
    <AmbientLight brightness={160} color="#8d9ab0" />
    <DirectionalLight transform={Transform.fromXyz(-18,28,-12).lookingAt([0,0,-50])} illuminance={6200} color="#899bbc" />
    <Fog color="#0a0c11" near={10} far={105} />
    <Grade {...gradeLook("cinematic")} vignette={0.2} saturation={0.86} />
    <Block name="valley-ground" x={0} y={-0.2} z={-50} size={[100,0.4,150]} color="#28251f" />
    <Block name="haul-road" x={0} y= {0.012} z={-42} size={[5,0.025,100]} color="#5c4b35" />
    {Array.from({length:9},(_,i)=>[-1,1].map(side=>{
      const z=-12-i*9; const x=side*(8+(i%3)*1.3); const h=4.5+(i%3)*0.8; const width=4+(i%2);
      return <Block key={`${side}-${i}`} name={`mud-house-${side}-${i}`} x={x} y={h/2} z={z} size={[width,h,6]} color={i%2 ? "#383129":"#42372a"}/>;
    }))}
    {Array.from({length:8},(_,i)=><Block key={`tier-${i}`} name={`babel-tier-${i}`} x={0} y={i*6+3} z={-108} size={[26-i*2.2,6,26-i*2.2]} color={i%2 ? "#555049":"#48443e"}/>)}
    <Block name="tower-crown" x={0} y={52} z={-108} size={[9,2,9]} color="#76613e" />
    <PointLight transform={Transform.fromXyz(0,48,-103)} intensity={150000} color="#d6a956" range={38} />
    {[-2.7,2.7].map((x)=><Mesh3d key={x} transform={Transform.fromXyz(x,0.87,-35)} name={`hauler-${x}`} allowOverlap><Cone radius={0.42} height={1.7}/><StandardMaterial base_color="#655444" perceptual_roughness={1} reflectance={0}/></Mesh3d>)}
    <PointLight transform={Transform.fromXyz(7,2.4,-20)} intensity={18000} color="#d9984c" range={8} />
    {s.stage >= 1 && s.stage <= 3 && <>
      <Mesh3d transform={Transform.fromXyz(1.4,0.76,-20)} name="beggar-cloak" allowOverlap><Cone radius={0.34} height={1.4}/><StandardMaterial base_color="#625348" perceptual_roughness={1} reflectance={0}/></Mesh3d>
      <Mesh3d transform={Transform.fromXyz(1.4,1.55,-20)} name="beggar-face" allowOverlap><Sphere radius={0.19}/><StandardMaterial base_color="#9b8064" perceptual_roughness={1} reflectance={0}/></Mesh3d>
      <Mesh3d transform={Transform.fromXyz(1.68,1.02,-20.05).withRotation(Quat.fromEuler("XYZ",0,0,Math.PI/2))} name="beggar-outstretched-arm" allowOverlap><Cylinder radius={0.085} half_height={0.32}/><StandardMaterial base_color="#625348" perceptual_roughness={1} reflectance={0}/></Mesh3d>
      <Mesh3d transform={Transform.fromXyz(2.0,1.02,-20.05).withScale([0.12,0.07,0.11])} name="beggar-open-hand" allowOverlap><Sphere radius={1}/><StandardMaterial base_color="#9b8064" perceptual_roughness={1} reflectance={0}/></Mesh3d>
      <PointLight transform={Transform.fromXyz(1.4,2.1,-19.8)} intensity={42000} color="#dca75e" range={6} />
    </>}
    {s.stage >= 8 && s.stage <= 10 && <>
      <Mesh3d transform={Transform.fromXyz(-1.7,0.77,-72)} name="thief-cloak" allowOverlap><Cone radius={0.34} height={1.42}/><StandardMaterial base_color="#29272a" perceptual_roughness={1} reflectance={0}/></Mesh3d>
      <Mesh3d transform={Transform.fromXyz(-1.7,1.55,-72)} name="thief-face" allowOverlap><Sphere radius={0.18}/><StandardMaterial base_color="#61554b" perceptual_roughness={1} reflectance={0}/></Mesh3d>
      <Mesh3d transform={Transform.fromXyz(-1.45,1.15,-71.9)} name="stolen-flint" allowOverlap><Sphere radius={0.08}/><StandardMaterial base_color="#cab17a" emissive="#403018" perceptual_roughness={0.8} reflectance={0}/></Mesh3d>
    </>}
    <div style={{position:"absolute",inset:0,background:"radial-gradient(ellipse at 50% 48%, transparent 35%, rgba(0,0,0,.72) 100%)"}} />
    {s.stage === 0 && <div style={{position:"absolute",bottom:100,left:0,right:0,textAlign:"center",fontFamily:"serif",fontSize:32,color:"#e5dac4"}}>A town. Real walls, real smoke, real people.</div>}
    {s.stage === 1 && <div style={{position:"absolute",bottom:116,left:0,right:0,textAlign:"center",fontFamily:"serif",fontSize:32,color:"#e5dac4"}}>BEGGAR · “Alms? Bread? Anything... God stopped looking at this valley years ago.”</div>}
    {s.stage === 2 && <div style={{position:"absolute",right:72,bottom:92,textAlign:"right",fontFamily:"sans-serif",fontSize:34,lineHeight:1.4,color:"#eee2cb"}}><div>1 — Give him what little you have</div><div>2 — Ask about the tower</div><div>3 — Say nothing and walk on</div></div>}
    {s.stage === 3 && <div style={{position:"absolute",bottom:112,left:100,right:100,textAlign:"center",fontFamily:"serif",fontSize:34,color:"#e5dac4"}}>{s.choice===1 ? "You empty your pockets into his hand — not much, but everything." : s.choice===2 ? "The king promised the tower would reach past the sky. Nobody down here got asked." : "You walk past. His hand stays raised a moment longer than it should."}</div>}
    {s.stage===5 && <div style={{position:"absolute",bottom:112,left:0,right:0,textAlign:"center",fontFamily:"serif",fontSize:34,color:"#e5dac4"}}>Something brushes your pocket. Your flint is gone.</div>}
    {s.stage===6 && <div style={{position:"absolute",bottom:112,left:0,right:0,textAlign:"center",fontFamily:"serif",fontSize:34,color:"#e5dac4"}}>The tower eats the sky. Still they haul stones up its spine.</div>}
    {s.stage===8 && <div style={{position:"absolute",bottom:112,left:90,right:90,textAlign:"center",fontFamily:"serif",fontSize:32,color:"#e5dac4"}}>A familiar shape is pressed against the tower's stone. He still has your flint.</div>}
    {s.stage===9 && <div style={{position:"absolute",right:72,bottom:82,textAlign:"right",fontFamily:"sans-serif",fontSize:32,lineHeight:1.35,color:"#eee2cb"}}><div>1 — Demand your flint back</div><div>2 — Forgive him. Let him keep it</div><div>3 — Ignore him and walk past</div></div>}
    {s.stage===10 && <div style={{position:"absolute",bottom:112,left:90,right:90,textAlign:"center",fontFamily:"serif",fontSize:32,color:"#e5dac4"}}>{s.choice===1 ? "He drops the flint into your hand without meeting your eyes." : s.choice===2 ? "You let him keep the light. He does not understand why." : "You walk past without a word. He watches you go."}</div>}
    {s.stage===11 && <div style={{position:"absolute",bottom:112,left:90,right:90,textAlign:"center",fontFamily:"serif",fontSize:32,color:"#e5dac4"}}>The ramp coils upward around the tower. The road is only beginning.</div>}
    {s.stage===12 && <div style={{position:"absolute",top:62,left:0,right:0,textAlign:"center",fontFamily:"serif",fontSize:32,color:"#e5dac4"}}>THE TOWER BASE · The climb starts here.</div>}
    {prompt && <div style={{position:"absolute",top:62,right:64,fontFamily:"sans-serif",fontSize:30,color:"#dfd2b8"}}>E / SPACE — CONTINUE</div>}
    {debug && <div style={{position:"absolute",left:12,bottom:8,color:"#aaa",fontFamily:"monospace",fontSize:13}}>path2 stage{s.stage} z{s.z.toFixed(1)} f{frame} {fps}fps</div>}
  </AbsoluteFill>;
}
