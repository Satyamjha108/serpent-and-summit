# Serpent & Summit · Snakes & Ladders

A crisp, arcade-tabletop **Snakes & Ladders** web game featuring procedural SVG serpents and ladders, curved path-following snake-slither physics (`getPointAtLength`), selectable board maps, AI opponents, and synthesized Web Audio sound effects.

**Live Demo:** [https://serpent-and-summit.netlify.app](https://serpent-and-summit.netlify.app)

---

## Highlights & Game Architecture

| Feature | Implementation |
| :--- | :--- |
| **Boustrophedon 10×10 Board** | Authentic zig-zag numbering (`1 → 100`) rendered over a responsive grid with vector SVG overlays. |
| **Curved Slither & Climb Physics** | Tokens hop square-by-square, glide smoothly up angled ladder rails, and follow exact cubic Bézier snake curves via `SVGPathElement.getPointAtLength()`. |
| **Board Maps** | **Emerald Canopy** (Balanced) and **Serpent Gauntlet** (High Stakes), verified collision-free across all 100 squares. |
| **Arcade Mystery Tiles** | Toggleable power tiles: **🛡️ Snake Shield** (blocks next snake bite), **⚡ Turbo +3**, and **🎲 Extra Roll**. |
| **Flexible Rules** | Toggle **Bounce Back** on 100 overshoot vs. exact finish, plus **Bonus Roll on 6** (with 3-sixes forfeit). |
| **Visual Themes & Audio** | **Emerald**, **Midnight Neon**, and **Royal Parchment** themes, `1× / 2×` speed, and procedural Web Audio SFX. |

---

## Controls & Shortcuts

- **Roll Die:** Click the die button or press <kbd>Space</kbd>
- **Audio Mute:** Press <kbd>M</kbd> or click **Sound**
- **Setup & Rules:** Configure 2–4 Humans or Bots, map layout, and rule toggles from **New Match**

---

## Tech Stack

- **Frontend:** Semantic HTML5 (`<dialog>`, landmarks), Layered Modern CSS (`@layer`, CSS Grid/Custom Properties), ES6 Modules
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
    ├── engine.js     # Boustrophedon math, board maps & turn/rule resolver
    ├── renderer.js   # Procedural SVG snakes/ladders & path-slither animator
    ├── audio.js      # Procedural Web Audio synthesizer
    └── main.js       # Match controller, themes, shortcuts & dialogs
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
