const beats = [
  {
    id: 1,
    title: "Gece Yarısı 808",
    genre: "trap",
    bpm: 140,
    key: "F Min",
    color: "linear-gradient(135deg, #7c3aed, #2563eb)",
    notes: [174.61, 207.65, 261.63, 233.08]
  },
  {
    id: 2,
    title: "Yağmurlu Sokaklar",
    genre: "lofi",
    bpm: 85,
    key: "C Min",
    color: "linear-gradient(135deg, #059669, #0d9488)",
    notes: [261.63, 311.13, 392.0, 349.23]
  },
  {
    id: 3,
    title: "Neon Ufuk",
    genre: "synthwave",
    bpm: 118,
    key: "A Min",
    color: "linear-gradient(135deg, #db2777, #9333ea)",
    notes: [220.0, 261.63, 329.63, 293.66]
  },
  {
    id: 4,
    title: "Karanlık Şehir",
    genre: "trap",
    bpm: 146,
    key: "D Min",
    color: "linear-gradient(135deg, #dc2626, #7c3aed)",
    notes: [146.83, 174.61, 220.0, 196.0]
  },
  {
    id: 5,
    title: "Eski Kaset",
    genre: "lofi",
    bpm: 80,
    key: "G Min",
    color: "linear-gradient(135deg, #d97706, #b45309)",
    notes: [196.0, 233.08, 293.66, 261.63]
  },
  {
    id: 6,
    title: "Siber Ritim",
    genre: "synthwave",
    bpm: 124,
    key: "E Min",
    color: "linear-gradient(135deg, #0284c7, #4f46e5)",
    notes: [164.81, 196.0, 246.94, 220.0]
  }
];

const beatGrid = document.getElementById("beat-grid");
const filterButtons = document.querySelectorAll(".filter-btn");
const playPauseBtn = document.getElementById("play-pause-btn");
const playerTitle = document.getElementById("player-title");
const playerMeta = document.getElementById("player-meta");
const playerColor = document.getElementById("player-color");
const visualizer = document.getElementById("visualizer");
const volumeSlider = document.getElementById("volume-slider");

let currentBeat = null;
let isPlaying = false;
let audioCtx = null;
let stepInterval = null;
let stepIndex = 0;

// Kartları ekrana çiz
function renderBeats(filter = "all") {
  beatGrid.innerHTML = "";
  const filtered = filter === "all" ? beats : beats.filter((b) => b.genre === filter);

  filtered.forEach((beat) => {
    const card = document.createElement("div");
    card.className = `beat-card glass ${currentBeat && currentBeat.id === beat.id && isPlaying ? "playing" : ""}`;
    card.dataset.id = beat.id;

    card.innerHTML = `
      <div class="beat-cover" style="background: ${beat.color};">▶</div>
      <span class="tag">${beat.genre}</span>
      <h3 class="beat-title">${beat.title}</h3>
      <div class="beat-meta">
        <span>${beat.bpm} BPM</span>
        <span>${beat.key}</span>
      </div>
    `;

    card.addEventListener("click", () => selectAndPlayBeat(beat));
    beatGrid.appendChild(card);
  });
}

// Web Audio API ile canlı ritim ve melodi sentezi
function triggerStepSound(beat, step) {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }

  const now = audioCtx.currentTime;
  const masterVolume = parseFloat(volumeSlider.value);

  // Kick / 808 Bas (0 ve 4. adımlarda)
  if (step % 4 === 0) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.25);

    gain.gain.setValueAtTime(masterVolume * 0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  // Melodi Synth (Her 2 adımda bir)
  if (step % 2 === 0) {
    const noteFreq = beat.notes[(step / 2) % beat.notes.length];
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = beat.genre === "synthwave" ? "sawtooth" : beat.genre === "lofi" ? "sine" : "triangle";
    osc.frequency.setValueAtTime(noteFreq, now);

    gain.gain.setValueAtTime(masterVolume * 0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }
}

function startLoop(beat) {
  stopLoop();
  isPlaying = true;
  stepIndex = 0;
  playPauseBtn.textContent = "❚❚";
  visualizer.classList.add("active");

  const eighthNoteMs = (60 / beat.bpm / 2) * 1000;
  triggerStepSound(beat, stepIndex++);

  stepInterval = setInterval(() => {
    triggerStepSound(beat, stepIndex++);
  }, eighthNoteMs);

  updateActiveCardUI();
}

function stopLoop() {
  isPlaying = false;
  if (stepInterval) {
    clearInterval(stepInterval);
    stepInterval = null;
  }
  playPauseBtn.textContent = "▶";
  visualizer.classList.remove("active");
  updateActiveCardUI();
}

function selectAndPlayBeat(beat) {
  if (currentBeat && currentBeat.id === beat.id && isPlaying) {
    stopLoop();
    return;
  }

  currentBeat = beat;
  playerTitle.textContent = beat.title;
  playerMeta.textContent = `${beat.genre.toUpperCase()} • ${beat.bpm} BPM • ${beat.key}`;
  playerColor.style.background = beat.color;
  startLoop(beat);
}

function updateActiveCardUI() {
  document.querySelectorAll(".beat-card").forEach((card) => {
    const id = Number(card.dataset.id);
    if (currentBeat && id === currentBeat.id && isPlaying) {
      card.classList.add("playing");
    } else {
      card.classList.remove("playing");
    }
  });
}

// Oynat / Duraklat butonu
playPauseBtn.addEventListener("click", () => {
  if (!currentBeat) {
    selectAndPlayBeat(beats[0]);
    return;
  }
  if (isPlaying) {
    stopLoop();
  } else {
    startLoop(currentBeat);
  }
});

// Kategori filtreleri
filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderBeats(btn.dataset.filter);
  });
});

// İletişim Formu
document.getElementById("contact-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("name").value.trim();
  const feedback = document.getElementById("form-feedback");
  feedback.textContent = `Teşekkürler ${name}! Mesajın alındı, en kısa sürede dönüş yapılacak.`;
  e.target.reset();
});

// Başlangıçta tüm beatleri yükle
renderBeats();