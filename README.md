# Color Block — Arcade Block Puzzle

A responsive full-stack falling-block puzzle game built with **React + TypeScript + Vite + Tailwind CSS**, a **Node.js / SQLite** local backend, and **Vercel Serverless Functions**.

## Features

- **Classic 8×12 Bevel Tetromino Gameplay**: Line-completion scoring (`Score: current / target`), gradually scaling stage targets, stage unlock progression, Hold Chamber, Next Queue, Blast Hammer booster, Queue Swap, and live **1x–3x custom game speed controls**.
- **Full HD HiDPI Graphics & Distinct Screens**: Dedicated **Campaign Lobby** front page (`FrontPage`) and **Cyber-Arcade 3-Column Cockpit** gameplay arena (`BevelArena`) with supersampled lossless WebP gem sprites and customizable themes, nuts, and bolts.
- **Quick Account System**: Instant registration and login using only a **Player Name (Username)** and a **6-digit numeric code** (`scrypt` salted hashing + `HttpOnly` session cookies), plus persistent Wallet Coins, Daily Rewards, Shop & Gear, Achievements, and Player Profile.

## Project Structure

- `react-frontend/` — React + TypeScript UI, Tetromino game engine (`src/game/engine.ts`), Full HD WebP assets (`public/assets/`), and Vercel serverless API (`api/index.js`).
- `backend/` — Node.js HTTP server (`src/server.mjs`), SQLite persistence (`src/db.mjs`), auth utilities (`src/auth.mjs`), and API/cold-start integration tests (`tests/`).
- `api/` — Root Vercel serverless entrypoint forwarding to `react-frontend/api/index.js`.

## Development & Verification

Frontend:
```bash
cd react-frontend
npm install
npm run dev
npm run build && npm run lint
.\node_modules\.bin\jiti tests\engine.test.ts
```

Backend:
```bash
cd backend
npm start
npm test
```
