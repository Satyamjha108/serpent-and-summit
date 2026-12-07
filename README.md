# Serpent & Summit · Liquid Glass Edition (v2.0)

A crisp, Liquid Glass–inspired **Snakes & Ladders** web game featuring a true 3D tumbling cube die, procedural SVG serpents and ladders, curved path-following snake-slither physics (`getPointAtLength`), 4 selectable board maps, Portal/Venom arcade tiles, pre-roll **Grace Charm**, auto-save resume, AI opponents, and synthesized Web Audio sound effects with toggleable ambient lounge music.

**Live Website:** [https://satyamjha108.github.io/serpent-and-summit/](https://satyamjha108.github.io/serpent-and-summit/)
**Android App (.apk):** [Download Serpent & Summit APK (v2.0.0)](https://github.com/Satyamjha108/serpent-and-summit/releases/download/v2.0.0/serpent-and-summit-v2.0.apk) — *Lightweight offline Android build, zero permissions required.*

---

## Highlights & Game Architecture

| Feature | Implementation |
| :--- | :--- |
| **Liquid Glass UI (4 Themes)** | Layered frosted-glass surfaces (`backdrop-filter: blur(28px) saturate(190%)`), specular rim highlights, drifting ambient mesh orbs, `linear()` spring physics, and **Dark Glass / Light Glass / Emerald / Saffron** themes. |
| **True 3D Cube Die** | 6-sided CSS 3D perspective die (`preserve-3d`) that physically tumbles across X/Y/Z axes onto the rolled face. |
| **Curved Slither & Climb Physics** | Tokens hop tile-by-tile, glide smoothly up angled ladder rails, and follow exact cubic Bézier snake curves via `SVGPathElement.getPointAtLength()`. |
| **4 Collision-Free Maps** | **Emerald Canopy** (Balanced), **Serpent Gauntlet** (High Stakes), **Twin Towers** (Rapid Climbs), and **Monsoon Citadel** (Portals & Traps), plus hover-to-inspect destination pills. |
| **Grace Charm & Power Tiles** | Activate your per-match **✨ Grace Charm** pre-roll (`+1` step & 1-turn snake immunity) plus arcade tiles: **🛡️ Shield**, **⚡ +3 Boost**, **🌀 Portal +5**, **💣 Venom Trap**, and **🎲 Extra Roll**. |
| **Match Save, Stats & Audio** | Persistent Career Stats & auto-saved mid-match resume (`localStorage`), contextual reaction emotes, haptics, Bounce Back & Bonus-on-6 toggles, SFX, and toggleable `🎵` ambient synth music. |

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
