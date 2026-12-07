# Serpent & Summit · Liquid Glass Edition

A crisp, Apple Liquid Glass–inspired **Snakes & Ladders** web game featuring a true 3D tumbling cube die, procedural SVG serpents and ladders, curved path-following snake-slither physics (`getPointAtLength`), 3 selectable board maps, arcade mystery tiles, AI opponents, and synthesized Web Audio sound effects.

**Live Demo:** [https://serpent-and-summit.netlify.app](https://serpent-and-summit.netlify.app)
**Android App (.apk):** [Download Serpent & Summit APK (v1.0.0)](https://github.com/Satyamjha108/serpent-and-summit/releases/download/v1.0.0/serpent-and-summit.apk) — *Lightweight offline Android build, zero permissions required.*

---

## Highlights & Game Architecture

| Feature | Implementation |
| :--- | :--- |
| **Apple Liquid Glass UI** | Layered frosted-glass surfaces (`backdrop-filter: blur(28px) saturate(190%)`), specular rim highlights, drifting ambient mesh orbs, `linear()` spring physics, and **Dark Glass / Light Glass / Emerald** themes. |
| **True 3D Cube Die** | 6-sided CSS 3D perspective die (`preserve-3d`) that physically tumbles across X/Y/Z axes onto the rolled face. |
| **Curved Slither & Climb Physics** | Tokens hop tile-by-tile, glide smoothly up angled ladder rails, and follow exact cubic Bézier snake curves via `SVGPathElement.getPointAtLength()`. |
| **3 Collision-Free Maps** | **Emerald Canopy** (Balanced), **Serpent Gauntlet** (High Stakes), and **Twin Towers** (Rapid Climbs), plus hover-to-inspect destination pills. |
| **Arcade Mystery Tiles** | Toggleable power tiles: **🛡️ Snake Shield** (blocks next snake bite), **⚡ Turbo +3**, and **🎲 Extra Roll**. |
| **Career Stats & Emotes** | Persistent Career Stats (`localStorage`), contextual AI & player reaction emotes, and toggleable **Bounce Back** & **Bonus on 6** rules. |

---

## Controls & Shortcuts

- **Roll 3D Die:** Click the die button or press <kbd>Space</kbd>
- **Inspect Path:** Hover over any ladder base, snake head, or power tile to preview its jump
- **Audio Mute:** Press <kbd>M</kbd> or click the speaker button

---

## Tech Stack

- **Frontend:** Semantic HTML5 (`<dialog>`, landmarks), Layered Modern CSS (`@layer`, `@starting-style`, `linear()` springs, 3D transforms), ES6 Modules
- **Graphics & VFX:** Procedural SVG Bézier snakes & angled ladders + HTML5 `<canvas>` confetti
- **Audio:** Zero-asset Web Audio API synthesizer (`src/audio.js`)
- **Hosting:** Netlify (`netlify.toml` security headers + atomic deploy)

---

## Project Structure

```text
├── index.html
├── styles.css
├── favicon.svg
├── netlify.toml
├── LICENSE
└── src/
    ├── engine.js     # Boustrophedon math, 3 board maps & turn/rule resolver
    ├── renderer.js   # Procedural SVG snakes/ladders, 3D die & slither animator
    ├── audio.js      # Procedural Web Audio synthesizer
    └── main.js       # Match controller, career stats, themes & dialogs
```

---

## Local Development

No build step or external dependencies required—serve with any static server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

---

Crafted by **Satyam Jha** ([@Satyamjha108](https://github.com/Satyamjha108)) · Released under the MIT License.
