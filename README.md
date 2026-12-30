# Pulse Runner (v0.2)

Zero-dependency HTML5 Canvas 2D endless runner with procedural Web Audio SFX, a 150 KB stereo Opus music loop, power-ups, unlockable skins, rotating missions, and offline PWA support. Built for **$0**.

## Features
- **Controls:** Tap / Space / ↑ to jump & double-jump (coyote time + jump buffering); Swipe ↓ / `SLIDE ↓` button / ↓ to slide & fast-drop; P / Esc to pause.
- **Power-Ups:** Shield bubble (absorbs 1 hit) & Shard Magnet (7.5s pull radius with HUD timer).
- **Audio:** Zero-KB Web Audio SFX + 18s stereo Opus loop (`audio/neon_pulse.ogg`) with separate Music & SFX mute buttons.
- **Visuals:** Flowing neon scarf, double-jump thruster sparks, drifting haze, rooftop beacons, smooth RGB biome cross-fades & pulsing Laser Gate obstacles.
- **Progression:** Persistent `localStorage` best score, shard bank, 5 unlockable skins (**Pulse, Solar, Viper, Nova, Aurum**) & rotating bonus-shard missions.

## Live Preview Locally
```bash
cd /sdcard/GameProjects/pulse-runner
python3 -m http.server 8080 --bind 127.0.0.1
```
Open `http://127.0.0.1:8080` in Chrome.

## Deploy to GitHub Pages (Free HTTPS + PWA)
1. Create an empty public repo named **`pulse-runner`** on GitHub (`penndivinefavour-lab`).
2. Push from **iCode** (Terminal):
```bash
cd /sdcard/GameProjects/pulse-runner
git remote add origin https://github.com/penndivinefavour-lab/pulse-runner.git
git push -u origin main
```
3. In GitHub repo → **Settings → Pages → Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: **`main`** · Folder: **`/ (root)`** → **Save**
4. Wait ~1 minute, then open:
   `https://penndivinefavour-lab.github.io/pulse-runner/`

## Files
- `index.html`, `style.css` — Portrait UI, overlays, shop modal & safe areas
- `js/config.js` — Tunable physics, biome colors, skins & mission pool
- `js/audio.js` — Procedural SFX + looping music controller
- `js/shop.js` — Shard bank, skin unlocks & mission tracking
- `js/engine.js` — Game loop, spawner, power-ups & Canvas 2D renderer
- `js/main.js` — Input, HUD, shop UI & PWA registration
- `audio/neon_pulse.ogg` — 150 KB stereo Opus music loop
- `manifest.json`, `sw.js`, `icon.svg`, `.nojekyll` — Offline-first PWA + GitHub Pages config
