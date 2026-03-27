/* ══════════════════════════════════════════════════════════
   Naruto Jutsu Detector – app.js
   ══════════════════════════════════════════════════════════ */

// ── Preload real sound files ─────────────────────────────────
const SOUNDS = {
  Dog:    new Audio('./sound/dog.mp3'),
  Bird:   new Audio('./sound/bird.mp3'),
  Monkey: new Audio('./sound/monkey.mp3'),
};
Object.values(SOUNDS).forEach(a => {
  a.preload = 'auto';
  a.addEventListener('ended', () => { isPlaying = false; });
});

// ── Model config ────────────────────────────────────────────
const MODEL_URL = "./my_model/";

// ── Per-seal display config ──────────────────────────────────
// Keys must match EXACTLY the class names in your Teachable Machine model
// (case-sensitive). Update these if your class names differ.
const SEAL_CONFIG = {
  "Dog": {
    emoji: "🐕",
    jpName: "犬",
    desc: "Inuzuka Beast Style – Shadow Fang Jutsu!",
    color: "#ff9933",
    sound: () => soundDog(),
    logClass: "log-dog"
  },
  "Bird": {
    emoji: "🐦",
    jpName: "鳥",
    desc: "Flying Swallow – Wind Release Jutsu!",
    color: "#00aaff",
    sound: () => soundBird(),
    logClass: "log-bird"
  },
  "Monkey": {
    emoji: "🐒",
    jpName: "申",
    desc: "Earth Clone – Hidden Fist Jutsu!",
    color: "#00ff88",
    sound: () => soundMonkey(),
    logClass: "log-monkey"
  }
};

// ── State ────────────────────────────────────────────────────
let model, webcam, maxPredictions;
let currentSeal = null;
let lastSoundTime = 0;
let isPlaying = false;   // lock: wait for current sound to finish

// Settings
let soundEnabled  = true;
let continuousMode = false;
let volume        = 0.7;
let threshold     = 0.99;

// ── DOM refs ─────────────────────────────────────────────────
const $startBtn       = document.getElementById("start-btn");
const $webcamFrame    = document.getElementById("webcam-frame");
const $detectedEmoji  = document.getElementById("detected-emoji");
const $detectedLabel  = document.getElementById("detected-label");
const $detectedSeal   = document.getElementById("detected-seal");
const $jutsuDisplay   = document.getElementById("jutsu-display");
const $logEntries     = document.getElementById("log-entries");
const $scanLine       = document.getElementById("scan-line");
const $placeholder    = document.getElementById("webcam-placeholder");

// Controls
document.getElementById("sound-toggle").addEventListener("change", e => soundEnabled = e.target.checked);
document.getElementById("continuous-toggle").addEventListener("change", e => continuousMode = e.target.checked);
document.getElementById("volume-slider").addEventListener("input", e => volume = +e.target.value);
document.getElementById("threshold-slider").addEventListener("input", e => {
  threshold = +e.target.value;
  document.getElementById("threshold-label").textContent = Math.round(threshold * 100) + "%";
});

// ── Particles ────────────────────────────────────────────────
(function spawnParticles() {
  const container = document.getElementById("particles");
  const colors = ["#ff7c00", "#00c8ff", "#ffa333", "#0af", "#ffcc00"];
  for (let i = 0; i < 28; i++) {
    const p = document.createElement("div");
    p.className = "particle";
    const size = Math.random() * 6 + 2;
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random()*100}%;
      background:${colors[Math.floor(Math.random()*colors.length)]};
      animation-duration:${Math.random()*12+8}s;
      animation-delay:-${Math.random()*15}s;
    `;
    container.appendChild(p);
  }
})();

// ── Init Teachable Machine ────────────────────────────────────
async function init() {
  $startBtn.disabled = true;
  $startBtn.innerHTML = `<span class="btn-icon">⏳</span> Loading model…`;

  try {
    const modelURL    = MODEL_URL + "model.json";
    const metaURL     = MODEL_URL + "metadata.json";
    model             = await tmImage.load(modelURL, metaURL);
    maxPredictions    = model.getTotalClasses();

    const flip = true;
    webcam = new tmImage.Webcam(400, 400, flip);
    await webcam.setup();
    await webcam.play();

    $placeholder.style.display = "none";
    document.getElementById("webcam-container").appendChild(webcam.canvas);
    $webcamFrame.classList.add("running");
    $scanLine.style.display = "block";

    $startBtn.innerHTML = `<span class="btn-icon">✅</span> Chakra Active!`;
    addLog("Model loaded — camera active!", "log-idle");

    window.requestAnimationFrame(loop);
  } catch (err) {
    console.error(err);
    $startBtn.disabled = false;
    $startBtn.innerHTML = `<span class="btn-icon">⚡</span> Activate Chakra`;
    addLog("❌ Error: " + err.message, "log-other");
    alert("Could not load model.\n\nMake sure you placed model.json and metadata.json inside the my_model/ folder and are serving via HTTP (not file://).\n\nError: " + err.message);
  }
}

// ── Main loop ────────────────────────────────────────────────
async function loop() {
  webcam.update();
  await predict();
  window.requestAnimationFrame(loop);
}

// ── Predict ──────────────────────────────────────────────────
async function predict() {
  if (!model) return;
  const predictions = await model.predict(webcam.canvas);

  // Find best prediction
  let best = null;
  for (const p of predictions) {
    if (!best || p.probability > best.probability) best = p;
  }

  // Update bars for all classes
  for (const p of predictions) {
    const name = p.className;
    const cfg  = findConfig(name);
    const pct  = Math.round(p.probability * 100);
    const bar  = document.getElementById("bar-" + matchKey(name));
    const pctEl= document.getElementById("pct-" + matchKey(name));
    if (bar)   bar.style.width = pct + "%";
    if (pctEl) pctEl.textContent = pct + "%";

    const card = document.getElementById("card-" + matchKey(name));
    if (card) {
      if (best.className === name && p.probability >= threshold) {
        card.classList.add("active");
        if (cfg) card.querySelector(".seal-bar").style.background =
          `linear-gradient(90deg, ${cfg.color}, ${cfg.color}88)`;
      } else {
        card.classList.remove("active");
        card.querySelector(".seal-bar").style.background =
          "linear-gradient(90deg, var(--orange), var(--blue))";
      }
    }
  }

  // Handle detected class
  if (best && best.probability >= threshold) {
    const cfg = findConfig(best.className);
    const emoji = cfg ? cfg.emoji : "❓";

    $detectedEmoji.textContent = emoji;
    $detectedLabel.textContent = best.className + " " + Math.round(best.probability * 100) + "%";
    $detectedSeal.classList.add("flash");

    // Show jutsu panel
    if (cfg) {
      $jutsuDisplay.className = "jutsu-display activated";
      $jutsuDisplay.innerHTML = `
        <div class="jutsu-big">
          <div class="big-emoji">${cfg.emoji}</div>
          <div class="jutsu-name">${best.className} Seal!</div>
          <div class="jutsu-desc">${cfg.desc}</div>
        </div>`;
    }

    // Play sound on new detection or in continuous mode
    const now = Date.now();
    const isNew = best.className !== currentSeal;
    const cooldown = continuousMode ? 1500 : 99999;
    if (soundEnabled && (isNew || now - lastSoundTime > cooldown)) {
      if (cfg && cfg.sound) cfg.sound();
      lastSoundTime = now;
    }

    // Log only new detections
    if (isNew) {
      addLog(`${emoji} ${best.className} detected (${Math.round(best.probability*100)}%)`, cfg ? cfg.logClass : "log-other");
      currentSeal = best.className;
    }
  } else {
    $detectedEmoji.textContent = "🤫";
    $detectedLabel.textContent = "Waiting for seal…";
    $detectedSeal.classList.remove("flash");
    if (currentSeal !== null) {
      $jutsuDisplay.className = "jutsu-display";
      $jutsuDisplay.innerHTML = `<div class="jutsu-idle"><p>🌀 Form a hand seal in front of the camera</p><p class="hint">Place your hand in the frame and hold a pose</p></div>`;
      currentSeal = null;
    }
  }
}

// ── Helper: find config by class name (case-insensitive) ─────
function findConfig(className) {
  // Exact match first
  if (SEAL_CONFIG[className]) return SEAL_CONFIG[className];
  // Case-insensitive fallback
  const key = Object.keys(SEAL_CONFIG).find(k => k.toLowerCase() === className.toLowerCase());
  return key ? SEAL_CONFIG[key] : null;
}

// ── Helper: map class name to card/bar element IDs ───────────
function matchKey(className) {
  if (document.getElementById("card-" + className)) return className;
  const key = Object.keys(SEAL_CONFIG).find(k => k.toLowerCase() === className.toLowerCase());
  return key || className;
}

// ── Logging ──────────────────────────────────────────────────
function addLog(msg, cls = "log-idle") {
  const now = new Date();
  const ts  = now.toLocaleTimeString();
  const el  = document.createElement("div");
  el.className = "log-entry " + cls;
  el.textContent = `[${ts}] ${msg}`;
  $logEntries.appendChild(el);
  $logEntries.scrollTop = 0;
  // Keep max 40 entries
  while ($logEntries.children.length > 40) $logEntries.removeChild($logEntries.firstChild);
}

/* ══════════════════════════════════════════════════════════
   🔊 Real MP3 Sound Playback
   Files live in ./sound/  (dog.mp3, bird.mp3, monkey.mp3)
   ══════════════════════════════════════════════════════════ */

function playSound(key) {
  if (isPlaying) return;           // don't interrupt a playing sound
  const audio = SOUNDS[key];
  if (!audio) return;
  audio.volume = volume;
  audio.currentTime = 0;
  isPlaying = true;
  audio.play().catch(err => { console.warn('Audio play error:', err); isPlaying = false; });
}

function soundDog()    { playSound('Dog'); }
function soundBird()   { playSound('Bird'); }
function soundMonkey() { playSound('Monkey'); }
