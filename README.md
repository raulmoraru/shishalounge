# RAUL.DEV // Interactive 3D CV

Next.js 15 (App Router) · TypeScript · Tailwind 3 · React Three Fiber · drei · GSAP · Zustand

```bash
npm install
cp .env.example .env.local   # optional: add OPENAI_API_KEY or GEMINI_API_KEY
npm run dev                  # no key = built-in mock streamer
npm run typecheck
```

Edit **`src/data/cvData.ts`** to change the CV, persona prompt, projects and shisha specs. Items marked TODO are placeholders. The PDF lives at `public/Raul_Moraru_CV.pdf`.

## Swapping placeholders for Blender GLBs
Export each model with its origin at the **Group origin** below, 1 unit = 1 metre, Y-up, Z-forward (+Z faces the camera), then:

```bash
npx gltfjsx public/models/shisha.glb --transform --types -o src/components/scene/models/ShishaModel.tsx
```
Re-export the generated component's default from the existing placeholder file (or change the import in `SceneCanvas.tsx`) and keep the **wrapper props** (name, position, onClick, hover handlers). Camera, store and UI need no changes.

| Component | Group origin (world) | Scale | Required node names |
|---|---|---|---|
| `RoomEnvironment` | `[0,0,0]` | 1 | `Couch` `[0,0,0]`, `CoffeeTable` `[0.6,0,1.35]`, `SideTable` `[-1.25,0,0.7]`, **`poster`** `[0,2.0,-1.24]` (clickable); back wall at z=-1.3 |
| `AvatarPlaceholder` | `[-0.1,0,0.05]`; model offset `[0,-0.38,-0.02]` so hips (y=0.9 in GLB) sit on the seat | 1 (1.8 m tall) | **Live:** `public/models/me3d.glb` (Avaturn, Mixamo-style bones, no clips). Seated pose + inhale arm are computed in code from bone names `LeftUpLeg/RightArm/RightForeArm/Head/Spine...`. No jaw bone, so speaking is a head nod. |
| `ShishaPlaceholder` | `[-1.25,0.55,0.7]` table top | 1 (~1.2 m tall) | **`shisha`** (clickable), `Coals` (emissive mat), `Water`, `Hose`; hose end at local `[0.85,0.15,-0.48]` = avatar's seated right hand |
| `LaptopPlaceholder` | `[0.65,0.48,1.35]` base bottom-centre | 1 (0.8 x 0.55 m base) | **`laptop`** (clickable), `Lid` pivot at hinge local `[0,0.02,-0.27]`, `Screen` plane; Html mounts at lid-local `[0,0.25,0.014]` |

Laptop rotation: `rotation.y = PI` (screen faces avatar), animated to `0` when focused. Tune the screen UI size via `distanceFactor` in `LaptopPlaceholder.tsx`.

## Camera poses (`CameraRig.tsx`)
| Target | Position | Look-at |
|---|---|---|
| lounge desktop | `[0,1.6,5.4]` | `[0,0.9,0.3]` |
| lounge portrait | `[0,1.6,8.8]` | `[0,0.55,0.3]` |
| laptop | `[0.65,1.25,2.75]` | `[0.65,0.8,1.35]` |
| shisha | `[-0.55,1.3,2.5]` | `[-1.25,0.95,0.7]` |
| poster | `[0,1.9,2.6]` | `[0,1.9,-1.27]` |
