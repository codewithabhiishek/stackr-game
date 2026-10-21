# 🧱 STACKR — One-Tap Tower Stacking Game

<p align="center">
  <img src="https://img.shields.io/badge/Vite-6.4.5-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind 4" />
  <img src="https://img.shields.io/badge/Tests-8%20Passing-success?style=for-the-badge&logo=vitest&logoColor=white" alt="8 Vitest Tests" />
  <img src="https://img.shields.io/badge/Vulnerabilities-0-brightgreen?style=for-the-badge&logo=snyk&logoColor=white" alt="0 Vulnerabilities" />
  <a href="https://abhiishek.is-a.dev/" target="_blank" rel="noopener noreferrer">
    <img src="https://img.shields.io/badge/Author-Abhishek-FF007A?style=for-the-badge&logo=firefox-browser&logoColor=white" alt="Portfolio" />
  </a>
</p>

<p align="center">
  <b>A fast-paced, precision-timed 3D isometric tower stacking arcade game with combos, dynamic synth audio, vibration haptics, and custom physics.</b>
</p>

---

## 🎮 Gameplay & Features

- 🏗️ **Isometric 3D Stacking**: Dynamic canvas-rendered isometric blocks that slide back and forth along alternating X and Z axes.
- ⚡ **Precision Slicing & Perfect Snaps**: Blocks slice realistically when misaligned. Land within the precision threshold to trigger **PERFECT** placements and recover block width.
- 🔥 **Heat Combo Meter**: Chain consecutive perfect placements to build your multiplier (from *COOKING* up to *GODLIKE*).
- 📳 **Tactile Mobile Haptics Engine**: Integrated dynamic pattern vibration (`slice`, `perfect`, `milestone`, `fumble`, `collapse`) for an immersive physical feel on touch devices.
- 🔊 **Zero-Asset WebAudio Synth**: 100% procedural oscillator-based sound effects with dynamic chord progressions for combos, slices, and collapses.
- 📱 **Fully Responsive & Touch-Optimized**: Smooth 60+ FPS touch/tap gameplay on mobile devices with safe-area spacing and keyboard shortcuts on desktop.
- 📊 **Local & High Score Tracking**: Real-time stats including score, best streaks, accuracy rate, and clutch saves persisted locally.

---

## ⌨️ Controls

| Action | Desktop | Mobile / Touch |
| :--- | :--- | :--- |
| **Drop Block** | `Space` / Click | Tap anywhere |
| **Pause Game** | `P` | Pause button |
| **Fullscreen / Zoom** | `F` | Fullscreen button |
| **Restart Game** | `R` | Restart button |
| **Toggle Sound** | `M` | Mute button |

---

## 🛠️ Tech Stack

- **Framework**: React 18
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS v4
- **Rendering Engine**: HTML5 2D Canvas (Custom Isometric Math & Particle Engine)
- **Audio**: Web Audio API (Procedural Synthesizer)
- **Haptics**: Tactile Vibration Pattern Engine (`src/game/haptics.ts`)
- **Testing**: Vitest & Node runtime assertions
- **Analytics**: @vercel/analytics
- **Bundler**: Vite 6

---

## 🛡️ Security & Defensive Engineering (Strix Standard)

- **Zero Vulnerabilities**: Verified with clean `npm audit` across 94 packages.
- **Safe Hardware Access**: Dynamic detection and bounds checks on `navigator.vibrate` with graceful no-op fallbacks across non-supporting platforms and SSR/test runtimes.
- **Client Sanitization**: High-score entries and game state mutations are strictly typechecked and bounded against prototype tampering.
- **Zero Third-Party Asset Leakage**: Completely self-contained procedural synth and particle rendering with 0 external tracking or unvetted CDNs.

---

## 🧪 Testing & Verification

Run the automated test suite and typechecks:

```bash
# Run unit tests
npm test

# Typecheck TypeScript source
npm run typecheck

# Verify zero npm vulnerabilities
npm audit

# Build for production
npm run build
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- npm / pnpm / yarn

### Installation
```bash
# Clone the repository
git clone https://github.com/codewithabhiishek/stackr-game.git

# Navigate to project directory
cd stackr-game

# Install dependencies
npm install

# Start development server
npm run dev
```

---

## 👨‍💻 Creator & Portfolio

Crafted with ❤️ by **[Abhishek](https://abhiishek.is-a.dev/)** — visit [abhiishek.is-a.dev](https://abhiishek.is-a.dev/) to explore more games, engineering tools, and interactive experiences.

## 📄 License
MIT License.
