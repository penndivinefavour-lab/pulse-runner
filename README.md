# Pulse Runner (v0.3)

Zero-dependency HTML5 Canvas 2D endless runner with procedural Web Audio SFX, a 150 KB stereo Opus music loop, **5 power-ups**, **3 hearts**, **4 dynamic biomes**, unlockable skins, rotating missions, offline PWA support, and a standalone **Android APK**. Built for **$0**.

<p align="center">
  <img src="media/pulse-runner-flyer.png" width="420" alt="Pulse Runner Promotional Flyer" />
</p>

## Play Now
- **Web / Offline PWA:** https://penndivinefavour-lab.github.io/pulse-runner/
- **Android APK:** Download `PulseRunner-v0.3.apk` from [Releases](https://github.com/penndivinefavour-lab/pulse-runner/releases/tag/v0.3-apk)

## Features
- **Controls:** Tap / Space / ↑ to jump & double-jump (coyote time + jump buffering); Swipe ↓ / `SLIDE ↓` button / ↓ to slide & fast-drop; P / Esc to pause. Built-in interactive tour guide.
- **5 Power-Ups & 3 Hearts:** Shield (blocks 1 hit), Magnet (8s shard pull), Slow-Mo (6.5s steady pace), 2× Boost (8s double score), and +1 Heart (smart heal when missing a heart).
- **4 Dynamic Biomes & Pace Zones:** Midnight Neon, Sunset Blaze, Cyber Emerald & Synth Magenta cross-fade smoothly across `CRUISE → FLOW → RUSH → APEX`.
- **Audio:** Procedural Web Audio SFX + 18s stereo Opus loop (`audio/neon_pulse.ogg`) with separate Music & SFX mute buttons.
- **Saved Progress & Progression:** Auto-saved `localStorage` best score, shard bank, 5 unlockable skins (**Pulse, Solar, Viper, Nova, Aurum**), and rotating bonus-shard missions — leave anytime and pick up right where you left off.

## Feature Carousel

| 01 · Hook | 02 · Features | 03 · Controls |
| :---: | :---: | :---: |
| ![Slide 1](media/pulse-runner-slide-1.png) | ![Slide 2](media/pulse-runner-slide-2.png) | ![Slide 3](media/pulse-runner-slide-3.png) |

| 04 · Power-Ups | 05 · Saved Progress | 06 · Play Free + QR |
| :---: | :---: | :---: |
| ![Slide 4](media/pulse-runner-slide-4.png) | ![Slide 5](media/pulse-runner-slide-5.png) | ![Slide 6](media/pulse-runner-slide-6.png) |

## Files
- `index.html`, `style.css` — Portrait UI, overlays, shop modal & safe areas
- `js/config.js` — Tunable physics, biome colors, skins & mission pool
- `js/audio.js` — Procedural SFX + looping music controller
- `js/shop.js` — Shard bank, skin unlocks & mission tracking
- `js/engine.js` — Game loop, spawner, power-ups & Canvas 2D renderer
- `js/main.js` — Input, HUD, shop UI & PWA registration
- `audio/neon_pulse.ogg` — 150 KB stereo Opus music loop
- `manifest.json`, `sw.js`, `icon.svg`, `.nojekyll` — Offline-first PWA + GitHub Pages config
- `android/` & `.github/workflows/build-apk.yml` — Offline Android WebView APK project & automated CI build
- `media/` — Promotional flyer & 6-slide feature carousel PNGs
