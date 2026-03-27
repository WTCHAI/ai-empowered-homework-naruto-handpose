# 🍥 Naruto Jutsu Hand Seal Detector

A fun homework POC using Google's Teachable Machine image model to detect Naruto hand seals (Dog 🐕, Bird 🐦, Monkey 🐒) and play a unique sound for each!

---

## ⚡ Quick Start

### 1. Add your model files

Put your exported Teachable Machine model files in the `my_model/` folder:
```
my_model/
  model.json
  metadata.json
  weights.bin   (or model.weights.bin)
```

### 2. Start a local HTTP server

> ⚠️ Must use HTTP, not `file://` due to browser security restrictions.

**Option A – Node.js `serve` (recommended):**
```bash
npx serve .
```

**Option B – Python:**
```bash
python3 -m http.server 8080
```

Then open your browser at `http://localhost:3000` (or whichever port it says).

### 3. Use it!

1. Click **"Activate Chakra"**
2. Allow camera access
3. Form a hand seal in front of the camera
4. Hear the jutsu sound! 🎵

---

## 🎮 Controls

| Control | Description |
|---|---|
| Enable Sounds | Toggle all sounds on/off |
| Continuous Mode | Keep playing sound while pose is held |
| Volume | Control sound output |
| Confidence Threshold | Min confidence % to trigger detection |

---

## 🔧 Customizing Seal Names

If your Teachable Machine class names differ from `Dog`, `Bird`, `Monkey`, edit `app.js`:

```js
const SEAL_CONFIG = {
  "YourClassName": {  // Must match exactly (case-sensitive)
    emoji: "🐕",
    desc: "Your jutsu description",
    color: "#ff9933",
    sound: () => soundDog(),
    logClass: "log-dog"
  },
  // ...
};
```

---

## 📁 Project Structure

```
naruto-hand-pose/
├── index.html      # Main page
├── style.css       # Naruto-themed dark UI
├── app.js          # TM model + Web Audio sounds
├── banner.png      # Naruto banner image
├── my_model/       # 👈 Place your TM model here
│   ├── model.json
│   ├── metadata.json
│   └── *.bin
└── README.md
```

---

## 🎵 Sound Design

All sounds are generated via the **Web Audio API** — no external files needed!

| Seal | Sound |
|---|---|
| 🐕 Dog | Bark + rising howl |
| 🐦 Bird | Five-note chirp melody |
| 🐒 Monkey | Rapid chatter + low thud |
# ai-empowered-homework-naruto-handpose
