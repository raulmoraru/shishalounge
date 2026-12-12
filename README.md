# RAUL.DEV // Interactive 3D CV

A warm night-time lounge you can look around: the avatar on the couch, a hookah, a laptop, a camera-gear shelf, a wall board and a PC corner. An AI chat answers questions about the CV and drives the avatar's animation while it streams.

Next.js 15 (App Router) · TypeScript · Tailwind 3 · React Three Fiber · drei · GSAP · Zustand

```bash
npm install
cp .env.example .env.local   # optional: add OPENAI_API_KEY or GEMINI_API_KEY
npm run dev                  # no key = built-in mock streamer
npm run typecheck
npm run build
```

Edit **`src/data/cvData.ts`** to change the CV facts, persona prompt, projects and shisha specs. The PDF lives at `public/Raul_Moraru_CV.pdf`.

## What is in the scene
| File | Contents |
|---|---|
| `scene/models/RoomEnvironment.tsx` | room, couch, tables, rug, night window, wall board (click to zoom), plants |
| `scene/models/AvatarPlaceholder.tsx` | `public/models/me3d.min.glb` (Mixamo-style rig, no clips; a Draco + WebP copy of the source `me3d.glb`). Poses, the hose pick-up / drag / cough sequence and finger curls are computed in code from bone names |
| `scene/models/ShishaPlaceholder.tsx` | `public/models/shisha.glb` (simplified to ~55k triangles, Draco), the hose that follows the hand and mouth, coals, smoke |
| `scene/models/LaptopPlaceholder.tsx` | MacBook-style laptop; the lid opens and shows the CV on click |
| `scene/models/CameraGear.tsx` | shelf with cameras, lenses, mic, headphones, tripod |
| `scene/models/PcSetup.tsx` | desk, two 32" monitors, RGB peripherals, glass-panel tower and an ergonomic mesh chair |
| `scene/models/MonsterCan.tsx` | `public/models/monster_can.glb`, a real-size can placed on several surfaces |
| `scene/models/StableHtml.tsx` | `<Html>` wrapper that mounts once (avoids a React 19 unmount-during-commit warning) |
| `scene/models/occluders.ts` | cheap proxy that lets the wall board hide behind the avatar without raycasting his skinned mesh |
| `scene/cats/` | four cats (`Cats.tsx`, `Cat.tsx`), their cat tree and yarn ball. One rigged model, `public/models/cat.glb`, is repainted per coat (baked ahead of time to `public/models/cats/*.webp`; re-bake in dev with `?bake-cats`) and reshaped per build in `catSkin.ts`, posed from bone names in `catRig.ts`; behaviour and the walkable map are in `catWorld.ts` |

## Notes
- Every prop rests on a surface or is attached to its neighbour; nothing floats.
- Blend weights of the avatar's IK are eased and the elbow reach is soft-limited, so no limb snaps. Pose changes wait until the arms are back on the baked pose.
- Performance: see below.
- Camera: `CameraRig.tsx` keeps the camera inside the room (box boundary, azimuth limits, max distance).
- `public/models/monster_can.glb` and `shisha.glb` come from third-party models; check their licences before publishing commercially.
- `public/models/cat.glb`: ["Cat" by Sumpitueslag](https://sketchfab.com/3d-models/cat-by-sumpitueslag-93ea9cf8b1ea4f74ad5ee47447f336f1), uploaded by photon (Professor_E12) on Sketchfab, [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/). Recoloured and reshaped in code; the credit also appears in the 2D page footer.

## Performance (built to run on weak laptops and phones)
- **Quality tiers** (`src/store/useQuality.ts`): `high`, `medium` and `low` ("Lite"). The starting tier comes from the GPU name, CPU cores, memory and device type. A sustained low frame rate first lowers the resolution, then steps the tier down. Visitors can force Lite on or off with the Lite button in the top bar (remembered in localStorage).
  - high: all lights, 1024 px shadows every frame, anti-aliasing, up to 1.75x resolution, 60 fps cap.
  - medium: no anti-aliasing, 512 px shadows redrawn every other frame, fewer accent lights, up to 1.25x, 60 fps cap.
  - low: no shadows, 4 key lights (a bit more ambient), lighter smoke, no glass blur in the HUD, up to 1x, 30 fps cap.
- No WebGL, or a software renderer (SwiftShader, llvmpipe): the site opens in 2D (`?view=3d` overrides).
- `SceneCanvas.tsx` drives rendering itself (`frameloop="never"` + `advance()`) at the tier's cap, so 120 Hz screens don't render 120 fps, and pauses while a dialog covers the room.
- Models are Draco-compressed with a self-hosted decoder in `public/draco/` (about 10 MB of models down to about 2 MB). Faded smoke puffs are hidden instead of drawn at zero opacity.
