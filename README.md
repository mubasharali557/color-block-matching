# Block Burst! — Color Block Matching Game

A cohesive casual 8×8 color block puzzle project featuring a responsive **React + TypeScript + Framer Motion** frontend and a matching **Unity** game implementation sharing the exact same Nano Banana backgrounds, color palette, and glossy block/UI sprite assets.

## Project Structure

- `react-frontend/` — Complete interactive React + Vite frontend (Front Page, Settings/Daily/Shop modals, playable 8×8 puzzle board, Canvas starburst particles, Web Audio synth SFX, responsive desktop & mobile touch controls).
- `unity-game/` — Complete Unity 2D/UI project (`Assets/Scripts/`, `Assets/Editor/BlockBurstProjectSetup.cs`, `Assets/Resources/Art/`, `Packages/manifest.json`, `ProjectSettings/`).

## Running the React Frontend

```bash
cd react-frontend
npm install
npm run dev
```

Build & lint checks:
```bash
npm run build
npm run lint
```

## Opening the Unity Project

1. Open **Unity Hub** and click **Add -> Add project from disk**, selecting `unity-game/`.
2. Open with **Unity 2022.3 LTS** (or Unity 6).
3. All art assets in `unity-game/Assets/Resources/Art/` are stored in optimized `.webp` format (`~117 KB` total). Because Unity does not ship a built-in `.webp` TextureImporter, install a Unity WebP importer/plugin (such as `unity-webp`) if you want `.webp` decoded natively as `Texture2D`/`Sprite` (otherwise `GamePalette` falls back cleanly to rounded procedural sprites).
4. In the Unity Editor top menu, click **Block Burst -> Build Main Scene & Mobile Settings** to generate `Assets/Scenes/MainScene.unity` and apply Portrait mobile defaults.
5. Press **Play** in Unity Editor (note: `GameBootstrap.cs` also auto-initializes at runtime via `[RuntimeInitializeOnLoadMethod]`).

