/* =========================================================
   Language Flashcards — Phase 1–2 (Scaffold + Data Loading)
   - No frameworks. Pure HTML/CSS/JS.
   - Settings: Dark Mode + Audio toggle (stored, ready for later).
   - Loads language JSON, generates deck buttons.
   - Flashcard & List logic comes in Phase 3–4.
========================================================= */

/** =======================
 *  App State
 *  ======================= */
const state = {
  view: "home",            // "home" | "deck" | "flashcard" | "list"
  language: null,          // "Spanish" | "Italian" | "German" 
  deckList: [],            // from loaded JSON
  currentDeck: null,       // selected deck object (Phase 3)
  settings: {
    darkMode: false,
    audioEnabled: false
  }
};

// Fallback sample data so you can test immediately (if /data/*.json not present yet).
const SAMPLE_DATA = {
  Spanish: {
    language: "Spanish",
    categories: [
      {
        name: "Beginner 1",
        words: [
          { foreign: "hablar", english: "to speak", audio: "" },
          { foreign: "comer", english: "to eat", audio: "" },
          { foreign: "vivir", english: "to live", audio: "" }
        ]
      },
      {
        name: "Travel Phrases",
        words: [
          { foreign: "aeropuerto", english: "airport" },
          { foreign: "hotel", english: "hotel" }
        ]
      }
    ]
  },
  Italian: {
    language: "Italian",
    categories: [
      {
        name: "Beginner 1",
        words: [
          { foreign: "ciao", english: "hello/bye" },
          { foreign: "mangiare", english: "to eat" }
        ]
      }
    ]
  },
  German: {
    language: "German",
    categories: [
      {
        name: "Food",
        words: [
          { foreign: "Brot", english: "bread" },
          { foreign: "Apfel", english: "apple" }
        ]
      }
    ]
  }
};

/** =======================
 *  DOM Helpers
 *  ======================= */
const el = (id) => document.getElementById(id);
const views = {
  home: el("view-home"),
  deck: el("view-deck"),
  flashcard: el("view-flashcard"),
  list: el("view-list")
};

function showView(name) {
  state.view = name;
  Object.entries(views).forEach(([k, node]) => {
    if (!node) return;
    node.classList.toggle("active", k === name);
  });
}

/** =======================
 *  Settings (Dark Mode / Audio)
 *  ======================= */
function loadSettings() {
  try {
    const raw = localStorage.getItem("lf_settings");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.darkMode === "boolean") state.settings.darkMode = parsed.darkMode;
      if (typeof parsed.audioEnabled === "boolean") state.settings.audioEnabled = parsed.audioEnabled;
    }
  } catch {
    /* noop */
  }

  // Apply dark mode ONLY to <html>
  const isDark = state.settings.darkMode;
  document.documentElement.classList.toggle("dark", isDark);

  // Sync UI controls
  el("darkToggle").checked = isDark;
  el("audioToggle").checked = state.settings.audioEnabled;
}



function saveSettings() {
  localStorage.setItem("lf_settings", JSON.stringify(state.settings));
}

function initSettingsUI() {
  const modal = el("settingsModal");
  el("settingsBtn").addEventListener("click", () => {
    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
  });
  el("closeSettings").addEventListener("click", () => {
    modal.classList.remove("active");
    modal.setAttribute("aria-hidden", "true");
  });
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.classList.remove("active");
      modal.setAttribute("aria-hidden", "true");
    }
  });

  el("darkToggle").addEventListener("change", (e) => {
    state.settings.darkMode = e.target.checked;
    document.documentElement.classList.toggle("dark", state.settings.darkMode);
    saveSettings();
  });
  el("audioToggle").addEventListener("change", (e) => {
    state.settings.audioEnabled = e.target.checked;
    saveSettings();
  });
}

/** =======================
 *  Language Cards (Home)
 *  ======================= */
const LANGS = [
  { key: "Spanish", label: "Spanish", flag: "🇪🇸" },
  { key: "Italian", label: "Italian", flag: "🇮🇹" },
  { key: "German",  label: "German",  flag: "🇩🇪" },
];

function renderLanguageCards() {
  const grid = el("langGrid");
  grid.innerHTML = "";
  LANGS.forEach(({ key, label, flag }) => {
    const card = document.createElement("button");
    card.className = "lang-card";
    card.setAttribute("data-lang", key);
    card.innerHTML = `
      <span class="flag" aria-hidden="true">${flag}</span>
      <div><strong>${label}</strong></div>
      <div class="hint">Tap to load decks</div>
    `;
    card.addEventListener("click", () => selectLanguage(key));
    grid.appendChild(card);
  });
}

/** =======================
 *  Load Language Data
 *  ======================= */
async function fetchLanguageJSON(language) {
  // Try external file first: /data/{lang}.json (lowercase)
  const path = `./data/${language.toLowerCase()}.json`;
  try {
    const res = await fetch(path, { cache: "no-store" });
    if (res.ok) {
      return await res.json();
    }
    // if 404 or error, fall back
  } catch {
    // fetch can fail on file:// protocol — that’s fine; we use fallback
  }
  // Fallback to in-script sample
  return structuredClone(SAMPLE_DATA[language]);
}

async function selectLanguage(language) {
  state.language = language;
  const data = await fetchLanguageJSON(language);

  // Normalize to unified shape: { language, categories: [{name, words:[{foreign, english, audio?}]}] }
  if (!data || !Array.isArray(data.categories)) {
    alert("Invalid data format for language: " + language);
    return;
  }

  state.deckList = data.categories;
  renderDeckButtons();
  el("deckTitle").textContent = `${language} — Decks`;
  showView("deck");
}

/** =======================
 *  Deck Generation
 *  ======================= */
function renderDeckButtons() {
  const grid = el("deckGrid");
  grid.innerHTML = "";
  if (!state.deckList.length) {
    grid.innerHTML = `<div class="muted">No decks found.</div>`;
    return;
  }
  state.deckList.forEach((deck, idx) => {
    const btn = document.createElement("button");
    btn.className = "pill";
    btn.textContent = deck.name || `Deck ${idx + 1}`;
    btn.addEventListener("click", () => onDeckSelected(deck));
    grid.appendChild(btn);
  });
}

function onDeckSelected(deck) {
  state.currentDeck = deck;
  // For Phase 1–2 we won’t implement flashcards yet, but we’ll route to the placeholder
  showView("flashcard");
  // Note: deck.words is available here and ready for Phase 3 logic.
}

/** =======================
 *  Navigation
 *  ======================= */
function goHome() {
  state.view = "home";
  state.language = null;
  state.deckList = [];
  state.currentDeck = null;
  showView("home");
}

function goLanguageMenu() {
  state.view = "home"; // render home then instantly re-show deck? Better: rebuild home then stay on home.
  showView("home");
  // (Optional) we could preselect/scroll to previous language later.
}

/** =======================
 *  Wire up Header & Buttons
 *  ======================= */
function bindHeader() {
  el("homeBtn").addEventListener("click", goHome);
  el("backToLangBtn").addEventListener("click", goLanguageMenu);
  el("backToDeckBtn").addEventListener("click", () => showView("deck"));
}

/** =======================
 *  Init
 *  ======================= */
function init() {
  loadSettings();
  initSettingsUI();
  bindHeader();
  renderLanguageCards();
  showView("home");
}
document.addEventListener("DOMContentLoaded", init);

/* =========================================================
   Phase 3: Flashcard Engine
========================================================= */
let cardFlipped = false;
let currentIndex = 0;

// Cache elements
const flashcardEl = document.getElementById("flashcard");
const frontEl = document.getElementById("cardFront");
const backEl = document.getElementById("cardBack");
const deckLabelEl = document.getElementById("deckNameLabel");
const progressEl = document.getElementById("progressText");

function startDeck(deck) {
  state.currentDeck = deck;
  currentIndex = 0;
  cardFlipped = false;
  deckLabelEl.textContent = `${state.language} — ${deck.name}`;
  renderCard();
  showView("flashcard");
}

function renderCard() {
  const cards = state.currentDeck?.words || [];
  if (!cards.length) {
    frontEl.textContent = "(No words in deck)";
    backEl.textContent = "";
    progressEl.textContent = "";
    return;
  }
  const card = cards[currentIndex];
  frontEl.textContent = card.foreign || "–";
  backEl.textContent = card.english || "–";
  progressEl.textContent = `${currentIndex + 1} / ${cards.length}`;
  flashcardEl.classList.remove("flipped");
  cardFlipped = false;
}

function flipCard() {
  flashcardEl.classList.toggle("flipped");
  cardFlipped = !cardFlipped;
}

function nextCard() {
  const deck = state.currentDeck;
  if (!deck) return;

  const cardEl = document.getElementById("flashcard");

  // Temporarily disable flip animation
  cardEl.classList.add("no-transition");
  cardEl.classList.remove("flipped");

  currentIndex = (currentIndex + 1) % deck.words.length;
  renderCard();

  // Allow a tiny delay before re-enabling transition
  setTimeout(() => cardEl.classList.remove("no-transition"), 50);
}


function prevCard() {
  const deck = state.currentDeck;
  if (!deck) return;

  const cardEl = document.getElementById("flashcard");

  // Temporarily disable flip animation
  cardEl.classList.add("no-transition");
  cardEl.classList.remove("flipped");

  currentIndex =
    (currentIndex - 1 + deck.words.length) % deck.words.length;
  renderCard();

  // Allow a tiny delay before re-enabling transition
  setTimeout(() => cardEl.classList.remove("no-transition"), 50);
}

/* ---------- Bind Flashcard Events ---------- */
function bindFlashcardControls() {
  flashcardEl.addEventListener("click", flipCard);
  document.getElementById("flipBtn").addEventListener("click", flipCard);
  document.getElementById("nextBtn").addEventListener("click", nextCard);
  document.getElementById("prevBtn").addEventListener("click", prevCard);
  document.getElementById("homeFromCards").addEventListener("click", goHome);
}

// Override deck selection from earlier
function onDeckSelected(deck) {
  startDeck(deck);
}

bindFlashcardControls();

/* =========================================================
   Phase 4: Word List View
========================================================= */

function renderWordList() {
  const listEl = document.getElementById("wordList");
  const titleEl = document.getElementById("listTitle");
  const deck = state.currentDeck;

  if (!deck) return;
  titleEl.textContent = `${state.language} — ${deck.name}`;
  listEl.innerHTML = "";

  deck.words.forEach((w, i) => {
    const item = document.createElement("div");
    item.className = "word-item";
    item.innerHTML = `
      <div class="word-foreign">${w.foreign || "-"}</div>
      <div class="word-english">${w.english || "-"}</div>
    `;
    item.addEventListener("click", () => goToFlashcard(i));
    listEl.appendChild(item);
  });

  showView("list");
}

function goToFlashcard(index) {
  if (!state.currentDeck) return;
  currentIndex = index;
  renderCard();
  showView("flashcard");
}

/* ---------- Bind List Controls ---------- */
function bindListControls() {
  document.getElementById("backToCardsBtn").addEventListener("click", () => {
    showView("flashcard");
  });
  document.getElementById("backToDecksFromList").addEventListener("click", () => {
    showView("deck");
  });
}

// Add a "List" button to Flashcard controls
const controlsBar = document.querySelector(".controls");
const listBtn = document.createElement("button");
listBtn.id = "listBtn";
listBtn.textContent = "List";
listBtn.addEventListener("click", renderWordList);
controlsBar.appendChild(listBtn);

bindListControls();

/* =========================================================
   Phase X: Keyboard Controls (Desktop / Laptop)
========================================================= */

document.addEventListener("keydown", (e) => {
  const activeView = document.querySelector(".view.active")?.id;
  if (activeView !== "view-flashcard") return; // Only active on flashcard view

  switch (e.key) {
    case "ArrowRight":
      e.preventDefault();
      nextCard();
      break;
    case "ArrowLeft":
      e.preventDefault();
      prevCard();
      break;
    case " ":
    case "Spacebar": // for older browsers
      e.preventDefault();
      flipCard();
      break;
  }
});

// =======================
// PWA Service Worker Registration
// =======================
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./service-worker.js")
      .then(() => console.log("✅ Service worker registered"))
      .catch((err) =>
        console.error("❌ Service worker registration failed:", err)
      );
  });
}
