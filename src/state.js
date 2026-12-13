// Persistent Application State (localStorage + IndexedDB mirror + Open Board Format .obf export)
import { DEFAULT_CUSTOM_PHRASES, QUICK_BOARDS, CORE_WORDS } from './vocabulary.js';

const STORAGE_KEY = 'clearvoice_state_v1';
const IDB_NAME = 'clearvoice_db';
const IDB_STORE = 'snapshots';

export const DEFAULT_SETTINGS = {
  // Visual & Elder Ergonomics
  defaultMode: 'tree',          // 'tree' | 'quick' | 'core' | 'keyboard'
  theme: 'warm-paper',          // 'warm-paper' | 'night-calm' | 'high-contrast'
  fontScale: 'large',           // 'standard' | 'large' | 'xlarge'
  showIcons: true,
  gutter: 'standard',           // 'compact' | 'standard' | 'wide'
  anchorPos: 'top',             // 'top' | 'bottom' | 'left' | 'right'

  // Keyguard Insets (px)
  keyguardTop: 0,
  keyguardRight: 0,
  keyguardBottom: 0,
  keyguardLeft: 0,

  // Direct Touch Accommodations
  touchMode: 'release',         // 'release' | 'slide' | 'dwell'
  dwellMs: 650,                 // 200 - 2000 ms
  debounceMs: 500,              // 0 - 2500 ms (tremor double-tap protection)
  drySkinGraceMs: 120,          // tolerates momentary dry-skin contact drops during hold
  slideAudioPreview: true,      // softly announces button label while exploring in slide mode
  tactileSound: true,           // gentle wooden click on touch confirmation
  hapticFeedback: true,         // Android navigator.vibrate confirmation

  // Android Chrome Speech Synthesis
  speechRate: 0.88,             // 0.6 - 1.2 (slightly slower & clearer for elderly ears)
  speechPitch: 1.0,             // 0.8 - 1.2
  voiceURI: '',                 // auto-select clear English voice if empty

  // Keyboard & Scanning
  keyboardLayout: 'aeiou',      // 'aeiou' | 'qwerty'
  scanEnabled: false,           // enables row-column scanning on Keyboard (or global)
  scanMode: 'auto',             // 'auto' | 'two-switch'
  scanIntervalMs: 1600,         // 700 - 4000 ms
  scanAuditoryCue: true,        // softly announces highlighted row/letter
  scanWholeScreen: false,       // tap anywhere on screen acts as Switch 1

  // Caregiver Protection
  caregiverHoldMs: 2000,        // hold-to-open caregiver settings
  caregiverPin: ''              // optional 4-digit PIN (empty = hold only)
};

export function createInitialState() {
  return {
    settings: { ...DEFAULT_SETTINGS },
    activeMode: DEFAULT_SETTINGS.defaultMode, // 'tree' | 'quick' | 'core' | 'keyboard'
    treePath: [],               // array of branch node IDs from COMMUNICATION_TREE root
    treeCustomPage: 0,          // 2x2 pagination for MY PHRASES inside Tree Mode
    activeQuickCat: 'essential',
    composedText: '',
    lastSpoken: '',
    lowEnergyMode: false,
    listenerOpen: false,
    listenerFlipped: false,
    painOpen: false,
    painLevel: 5,
    painArea: '',
    caregiverOpen: false,
    caregiverTab: 'touch',      // 'touch' | 'display' | 'phrases' | 'android'
    pinPromptOpen: false,
    customPhrases: DEFAULT_CUSTOM_PHRASES.map((p) => ({ ...p })),
    maskedCoreIds: [],
    recentWords: []
  };
}

function openIdb() {
  return new Promise((resolve) => {
    if (!('indexedDB' in window)) {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveToIdb(payload) {
  const db = await openIdb();
  if (!db) return;
  try {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(payload, 'current');
  } catch {
    // Graceful fallback to localStorage already persisted
  }
}

async function loadFromIdb() {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get('current');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function loadPersistedStateSync() {
  const base = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    return mergePersisted(base, parsed);
  } catch {
    return base;
  }
}

export async function hydrateFromIdbIfNeeded(state) {
  try {
    if (localStorage.getItem(STORAGE_KEY)) return state;
    const idbData = await loadFromIdb();
    if (!idbData) return state;
    return mergePersisted(state, idbData);
  } catch {
    return state;
  }
}

function mergePersisted(base, parsed) {
  if (!parsed || typeof parsed !== 'object') return base;
  const mergedSettings = { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) };
  return {
    ...base,
    settings: mergedSettings,
    activeMode: mergedSettings.defaultMode || 'tree',
    customPhrases: Array.isArray(parsed.customPhrases) ? parsed.customPhrases : base.customPhrases,
    maskedCoreIds: Array.isArray(parsed.maskedCoreIds) ? parsed.maskedCoreIds : [],
    recentWords: Array.isArray(parsed.recentWords) ? parsed.recentWords.slice(0, 60) : []
  };
}

export function persistState(state) {
  const snapshot = {
    version: 1,
    savedAt: new Date().toISOString(),
    settings: state.settings,
    customPhrases: state.customPhrases,
    maskedCoreIds: state.maskedCoreIds,
    recentWords: state.recentWords.slice(0, 60)
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Storage quota exceeded — IndexedDB still attempts backup
  }
  saveToIdb(snapshot);
}

export function recordRecentWords(state, text) {
  const tokens = (text || '')
    .toUpperCase()
    .replace(/[^A-Z\s']/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  if (tokens.length === 0) return;

  const next = [...tokens.reverse(), ...state.recentWords];
  const unique = [];
  const seen = new Set();
  for (const w of next) {
    if (!seen.has(w)) {
      seen.add(w);
      unique.push(w);
      if (unique.length >= 60) break;
    }
  }
  state.recentWords = unique;
  persistState(state);
}

// Export boards in Open Board Format (.obf 0.1) for zero vendor lock-in!
export function buildOpenBoardFormatExport(state, boardType = 'essential') {
  const isCore = boardType === 'core';
  const items = isCore
    ? CORE_WORDS.map((c) => ({ id: c.id, label: c.word, vocalization: c.word.toLowerCase(), tone: c.tone }))
    : [
        ...(QUICK_BOARDS.essential || []),
        ...(state.customPhrases || [])
      ].map((p) => ({ id: p.id, label: p.label, vocalization: p.spoken, tone: p.tone || 'social' }));

  const cols = isCore ? 6 : 4;
  const rows = Math.ceil(items.length / cols);
  const order = [];
  for (let r = 0; r < rows; r++) {
    const rowIds = [];
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      rowIds.push(items[idx] ? items[idx].id : null);
    }
    order.push(rowIds);
  }

  return {
    format: 'open-board-0.1',
    id: `clearvoice-${boardType}`,
    locale: 'en',
    name: isCore ? 'ClearVoice Core Vocabulary' : 'ClearVoice Essential & Custom Phrases',
    description_html: 'Exported from ClearVoice Tablet Communication Helper (Open Board Format 0.1).',
    grid: { rows, columns: cols, order },
    buttons: items.map((item) => ({
      id: item.id,
      label: item.label,
      vocalization: item.vocalization,
      ext_clearvoice_tone: item.tone
    })),
    images: [],
    sounds: []
  };
}

export function importBackupOrObf(state, jsonText) {
  const data = JSON.parse(jsonText);

  // Full ClearVoice backup JSON
  if (data && data.settings && Array.isArray(data.customPhrases)) {
    state.settings = { ...DEFAULT_SETTINGS, ...data.settings };
    state.customPhrases = data.customPhrases;
    state.maskedCoreIds = Array.isArray(data.maskedCoreIds) ? data.maskedCoreIds : [];
    state.recentWords = Array.isArray(data.recentWords) ? data.recentWords : [];
    persistState(state);
    return { type: 'backup', count: state.customPhrases.length };
  }

  // Open Board Format (.obf) import into My Phrases
  if (data && typeof data.format === 'string' && data.format.startsWith('open-board') && Array.isArray(data.buttons)) {
    const imported = data.buttons
      .filter((b) => b && (b.label || b.vocalization))
      .map((b, idx) => ({
        id: `obf-${Date.now()}-${idx}`,
        label: String(b.label || b.vocalization).toUpperCase().slice(0, 32),
        spoken: String(b.vocalization || b.label),
        tone: b.ext_clearvoice_tone || 'social'
      }));
    if (imported.length === 0) {
      throw new Error('No buttons found in OBF file.');
    }
    state.customPhrases = [...state.customPhrases, ...imported].slice(0, 12);
    persistState(state);
    return { type: 'obf', count: imported.length };
  }

  throw new Error('Unrecognized file format. Please choose a ClearVoice JSON backup or an Open Board Format (.obf) file.');
}
