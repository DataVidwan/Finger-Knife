# Gesture Slice ⚡

> **Your Hand. Your Blade.**

A production-quality browser game demonstrating real-time AI hand tracking. Slice flying fruits using nothing but your hand — no mouse, no keyboard. Your webcam + AI turns your index fingertip into a virtual blade.

![Tech](https://img.shields.io/badge/JavaScript-ES6+-yellow?style=flat-square)
![Tech](https://img.shields.io/badge/MediaPipe-Hand%20Tracking-blue?style=flat-square)
![Tech](https://img.shields.io/badge/Canvas-2D%20API-green?style=flat-square)

---

## ✨ Features

- **Real-time AI Hand Tracking** — MediaPipe Hand Landmarker detects your hand at 30fps
- **Fingertip Blade** — Your index finger becomes a glowing virtual blade
- **8 Original Fruits** — Dragon Fruit, Kiwi, Peach, Pomegranate, Star Fruit, Fig, Passion Fruit + Crystal Starfruit (rare)
- **Swipe-to-Slice** — Velocity-based collision detection prevents accidental cuts
- **Combo System** — Chain slices for 2X, 3X, 4X, MEGA combos with score bonuses
- **Glitch Orb Hazard** — Don't slice the bomb! Costs a life with screen shake + flash
- **Difficulty Progression** — 8 levels, faster spawns, more objects, more hazards
- **Dual-Hand Support** — Both index fingers track independently
- **Synthesized Audio** — All sounds generated via Web Audio API (zero external files)
- **High Score Persistence** — Saved in localStorage
- **Responsive** — Works on 1366×768 to 4K displays
- **Privacy-First** — All camera processing happens locally in the browser

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| **HTML5** | Semantic structure |
| **CSS3** | Glassmorphism UI, animations, responsive design |
| **JavaScript ES6+** | Modular game architecture (16 modules) |
| **Canvas 2D API** | Game rendering at 60fps |
| **MediaPipe Hand Landmarker** | Real-time hand detection via WASM + GPU |
| **Web Audio API** | Synthesized sound effects |
| **getUserMedia** | Webcam access |

## 🏗️ Architecture

```
gesture-slice/
├── index.html              Entry point
├── README.md               This file
├── css/
│   ├── style.css           Design system + components
│   ├── animations.css      Keyframe animations
│   └── responsive.css      Media queries
└── js/
    ├── app.js              Main orchestrator + state machine
    ├── config.js           All tunable constants
    ├── utils.js            Math helpers
    ├── camera.js           Webcam access + mirrored drawing
    ├── handTracker.js      MediaPipe + adaptive EMA smoothing
    ├── blade.js            Trail buffer + glow rendering
    ├── game.js             Score, lives, combos, difficulty
    ├── fruit.js            8 fruit types + canvas rendering
    ├── hazard.js           Glitch Orb rendering
    ├── spawner.js          Wave timing + difficulty scaling
    ├── particles.js        Object-pooled particle system
    ├── effects.js          Screen shake, flash, floating text
    ├── collision.js        Line-segment vs circle detection
    ├── physics.js          Delta-time gravity + motion
    ├── audio.js            Web Audio synthesized sounds
    └── ui.js               Screen management + HUD
```

## 🚀 How to Run

### Option 1: VS Code Live Server (Recommended)
1. Install the "Live Server" extension in VS Code
2. Open this folder in VS Code
3. Right-click `index.html` → **Open with Live Server**
4. Chrome will open at `http://127.0.0.1:5500`

### Option 2: npx serve
```bash
npx serve .
```
Then open the URL shown in terminal (usually `http://localhost:3000`).

### Option 3: Python
```bash
python -m http.server 8080
```
Open `http://localhost:8080` in Chrome.

> **Important:** The game must be served over HTTP (not `file://`) because MediaPipe WASM modules and `getUserMedia` require a secure context.

## 📷 Camera Requirements

- A working webcam (built-in laptop camera works great)
- Good lighting (avoid strong backlight)
- Browser must have camera permission enabled
- Hand should be 1–3 feet from camera

## 🌐 Browser Support

| Browser | Support |
|---|---|
| **Chrome 90+** | ✅ Recommended |
| **Edge 90+** | ✅ Full support |
| Firefox | ⚠️ May work, not fully tested |
| Safari | ❌ Limited WebAssembly support for MediaPipe |

## 🎮 How It Works

1. **Hand Detection** — MediaPipe processes each video frame to locate 21 hand landmarks
2. **Fingertip Tracking** — Landmark #8 (index fingertip) is extracted and mirrored
3. **Adaptive Smoothing** — Velocity-aware EMA: heavy smoothing when still, light when swiping
4. **Blade Trail** — Last 15 positions rendered with decreasing opacity/thickness/glow
5. **Fruit Physics** — Objects launch upward with random velocity, gravity pulls them down
6. **Collision Detection** — Line segment (previous→current fingertip) tested against fruit circles
7. **Velocity Gate** — Slicing only registers above minimum swipe speed (prevents stationary cuts)
8. **Particle System** — Object-pooled particles burst from sliced fruits with matching colors
9. **Difficulty Curve** — Score thresholds unlock faster spawns, more objects, and hazards

## 🔒 Privacy

All camera frames are processed **locally in your browser** using MediaPipe's WASM runtime. No video data is uploaded, stored, or transmitted anywhere. The webcam feed never leaves your device.

## 🎯 Controls

| Action | How |
|---|---|
| Move blade | Move your index finger in front of the webcam |
| Slice fruit | Swipe finger quickly through a fruit |
| Pause | Click the ⏸ button (top-right) |
| Toggle sound | Click the 🔊 button (bottom-left) |

## 🐛 Troubleshooting

| Issue | Solution |
|---|---|
| "Camera access denied" | Check browser permissions: chrome://settings/content/camera |
| Hand not detected | Ensure good lighting, keep hand 1–3 ft from camera |
| Blade moves opposite direction | Clear cache and reload — mirroring should be automatic |
| Lag / low FPS | Close other tabs, ensure GPU acceleration is enabled |
| No sound | Click the sound toggle button, interact with the page first |

## 📝 Known Limitations

- MediaPipe's WASM model requires ~5–10 seconds to download on first load
- Performance depends on GPU availability for MediaPipe inference
- Very fast hand movement may occasionally outrun the tracking frame rate
- Mobile browser support is limited due to MediaPipe WASM compatibility

## 🔮 Future Improvements

- Fist-gesture pause control
- Slow-motion effect on huge combos
- Dynamic background that reacts to score
- Leaderboard with shareable scores
- Power-up fruits (freeze time, double points)
- Mobile-optimized layout

---

*Built with Computer Vision + JavaScript*
