// ClearVoice — Main Controller, PWA Registration, Screen Wake Lock & Event Wiring
import {
  DEFAULT_SETTINGS,
  loadPersistedStateSync,
  hydrateFromIdbIfNeeded,
  persistState,
  recordRecentWords,
  buildOpenBoardFormatExport,
  importBackupOrObf
} from './state.js';
import { SpeechEngine } from './speech-engine.js';
import { TouchEngine, attachHoldButton } from './touch-engine.js';
import { ScanEngine } from './scan-engine.js';
import { scheduleAutoFit, initAutoFitListeners } from './autofit.js';
import {
  hydrateStaticHeaderIcons,
  renderAnchorBar,
  renderTreeMode,
  renderQuickNeeds,
  renderCoreBuilder,
  renderKeyboard,
  renderLowEnergyOverlay,
  renderListenerOverlay,
  renderPainOverlay,
  renderCaregiverOverlay,
  renderPinOverlay
} from './ui-renderer.js';

let state = loadPersistedStateSync();
let wakeLockSentinel = null;
let exitLowEnergyCleanup = null;
let pinBuffer = '';

const dom = {
  html: document.documentElement,
  messageWrap: document.getElementById('message-display-wrap'),
  messageModeTag: document.getElementById('message-mode-tag'),
  messageText: document.getElementById('message-text'),
  audioStatus: document.getElementById('audio-status-indicator'),
  btnBackspace: document.getElementById('btn-backspace'),
  btnClear: document.getElementById('btn-clear'),
  btnSettings: document.getElementById('btn-settings'),
  anchorBar: document.getElementById('anchor-bar'),
  boardViewport: document.getElementById('board-viewport'),
  modeTabs: document.querySelectorAll('.mode-tab'),
  statusTouchMode: document.getElementById('status-touch-mode'),
  statusScanInfo: document.getElementById('status-scan-info'),
  statusWakeLock: document.getElementById('status-wakelock'),
  statusOffline: document.getElementById('status-offline'),
  lowEnergyOverlay: document.getElementById('low-energy-overlay'),
  listenerOverlay: document.getElementById('listener-overlay'),
  painOverlay: document.getElementById('pain-overlay'),
  caregiverOverlay: document.getElementById('caregiver-overlay'),
  pinOverlay: document.getElementById('pin-overlay'),
  switchCaptureOverlay: document.getElementById('switch-capture-overlay'),
  switchCaptureBanner: document.getElementById('switch-capture-banner'),
  btnExitSwitchCapture: document.getElementById('btn-exit-switch-capture')
};

// 1. Speech Engine (Android Chrome Hardened)
const speech = new SpeechEngine(
  () => state.settings,
  ({ speaking, error }) => {
    dom.messageWrap.classList.toggle('is-speaking', Boolean(speaking));
    if (error) {
      dom.audioStatus.textContent = error;
      dom.audioStatus.hidden = false;
    } else {
      dom.audioStatus.hidden = true;
    }
    updateMessageHeader();
  }
);

// 2. Keyboard Row-Column Scanning Engine
const scanner = new ScanEngine({
  getSettings: () => state.settings,
  getRows: () => {
    if (state.activeMode !== 'keyboard' || hasBlockingOverlay()) return [];
    const rowEls = Array.from(dom.boardViewport.querySelectorAll('.scan-row'));
    return rowEls.map((rowEl) => ({
      rowEl,
      cueLabel: rowEl.dataset.scanCue || '',
      items: Array.from(rowEl.querySelectorAll('[data-scan-item="true"]'))
    }));
  },
  onSelectItem: (itemEl) => {
    handleTileAction(itemEl);
  },
  onAuditoryCue: (text) => {
    speech.speakCue(text);
  },
  onStateChange: ({ running, phase, mode }) => {
    dom.statusScanInfo.hidden = !running;
    if (running) {
      const modeName = mode === 'two-switch' ? '2-Switch Step' : 'Auto-Scan';
      dom.statusScanInfo.textContent = `Scan: ${modeName} (${phase === 'rows' ? 'Choose Row' : 'Choose Key'})`;
    }
    syncWholeScreenSwitchOverlay();
  }
});

// 3. Direct Touch Accommodation Engine (Release / Slide-to-Select / Hold-Dwell / Debounce)
new TouchEngine({
  root: document.body,
  getSettings: () => state.settings,
  onUnlockAudio: () => {
    speech.unlock();
    requestWakeLock();
  },
  onPreview: (tile) => {
    const preview = tile.dataset.preview || tile.textContent.trim();
    if (preview) speech.speakCue(preview);
  },
  onActivate: (tile) => {
    handleTileAction(tile);
  }
});

function hasBlockingOverlay() {
  return (
    state.lowEnergyMode ||
    state.listenerOpen ||
    state.painOpen ||
    state.caregiverOpen ||
    state.pinPromptOpen
  );
}

// ==========================================================================
// Theme, Keyguard Insets & Status Synchronization
// ==========================================================================
function applyVisualSettings() {
  const s = state.settings;
  dom.html.dataset.theme = s.theme;
  dom.html.dataset.fontScale = s.fontScale;
  dom.html.dataset.gutter = s.gutter;
  dom.html.dataset.anchorPos = s.anchorPos;
  dom.html.dataset.showIcons = String(Boolean(s.showIcons));

  dom.html.style.setProperty('--keyguard-top', `${s.keyguardTop || 0}px`);
  dom.html.style.setProperty('--keyguard-right', `${s.keyguardRight || 0}px`);
  dom.html.style.setProperty('--keyguard-bottom', `${s.keyguardBottom || 0}px`);
  dom.html.style.setProperty('--keyguard-left', `${s.keyguardLeft || 0}px`);

  const modeLabels = {
    release: 'Release to Select',
    slide: 'Slide to Select',
    dwell: `Hold ${s.dwellMs}ms`
  };
  dom.statusTouchMode.textContent = `Touch: ${modeLabels[s.touchMode] || 'Release'} · Repeat Guard ${s.debounceMs}ms`;
}

function updateMessageHeader() {
  const composing = state.activeMode === 'core' || state.activeMode === 'keyboard';
  const hasComposed = state.composedText.trim().length > 0;

  dom.btnBackspace.hidden = !composing;
  dom.btnClear.hidden = !composing;

  if (speech.isSpeaking) {
    dom.messageModeTag.textContent = 'SPEAKING ALOUD';
  } else if (composing && hasComposed) {
    dom.messageModeTag.textContent = 'YOUR MESSAGE (TAP SPEAK)';
  } else if (state.lastSpoken) {
    dom.messageModeTag.textContent = 'LAST SPOKEN';
  } else {
    dom.messageModeTag.textContent = 'READY TO SPEAK';
  }

  const display = composing && hasComposed
    ? state.composedText
    : (state.lastSpoken || 'Tap a word or phrase below');

  dom.messageText.textContent = display;
  dom.messageText.dataset.empty = String(!hasComposed && !state.lastSpoken);
}

function syncWholeScreenSwitchOverlay() {
  const shouldShow =
    state.activeMode === 'keyboard' &&
    state.settings.scanEnabled &&
    state.settings.scanWholeScreen &&
    !hasBlockingOverlay();

  dom.switchCaptureOverlay.hidden = !shouldShow;
  if (shouldShow) {
    dom.switchCaptureBanner.textContent =
      state.settings.scanMode === 'two-switch'
        ? 'TAP LEFT = NEXT  ·  TAP RIGHT = SELECT  (ESC TO EXIT)'
        : 'TAP ANYWHERE ON SCREEN TO SELECT HIGHLIGHTED ITEM';
  }
}

// ==========================================================================
// Core Render Cycle
// ==========================================================================
function renderActiveBoard() {
  applyVisualSettings();
  updateMessageHeader();

  dom.modeTabs.forEach((tab) => {
    const active = tab.dataset.mode === state.activeMode;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-pressed', String(active));
  });

  if (state.activeMode === 'tree') {
    scanner.stop();
    renderTreeMode(dom.boardViewport, state);
  } else if (state.activeMode === 'quick') {
    scanner.stop();
    renderQuickNeeds(dom.boardViewport, state);
  } else if (state.activeMode === 'core') {
    scanner.stop();
    renderCoreBuilder(dom.boardViewport, state);
  } else {
    renderKeyboard(dom.boardViewport, state);
    if (state.settings.scanEnabled && !hasBlockingOverlay()) {
      scanner.restartAfterRender();
    } else {
      scanner.stop();
    }
  }
  syncWholeScreenSwitchOverlay();
  scheduleAutoFit(() => state.settings.fontScale);
}

function syncOverlays() {
  // Low-Energy Simple 4-Button Mode
  dom.lowEnergyOverlay.hidden = !state.lowEnergyMode;
  if (exitLowEnergyCleanup) {
    exitLowEnergyCleanup();
    exitLowEnergyCleanup = null;
  }
  if (state.lowEnergyMode) {
    scanner.stop();
    renderLowEnergyOverlay(dom.lowEnergyOverlay);
    const exitBtn = document.getElementById('btn-exit-low-energy');
    exitLowEnergyCleanup = attachHoldButton(exitBtn, () => 1500, () => {
      speech.playTapClick();
      speech.triggerHaptic(30);
      state.lowEnergyMode = false;
      syncOverlays();
      renderActiveBoard();
    });
  }

  // Full-Screen Listener Display
  dom.listenerOverlay.hidden = !state.listenerOpen;
  if (state.listenerOpen) {
    scanner.stop();
    renderListenerOverlay(dom.listenerOverlay, state);
  }

  // Pain Scale & Body Map Helper
  dom.painOverlay.hidden = !state.painOpen;
  if (state.painOpen) {
    scanner.stop();
    renderPainOverlay(dom.painOverlay, state);
  }

  // Caregiver Settings Drawer
  dom.caregiverOverlay.hidden = !state.caregiverOpen;
  if (state.caregiverOpen) {
    scanner.stop();
    renderCaregiverOverlay(
      dom.caregiverOverlay,
      state,
      speech.getEnglishVoices(),
      Boolean(wakeLockSentinel)
    );
  }

  // PIN Prompt
  dom.pinOverlay.hidden = !state.pinPromptOpen;
  if (state.pinPromptOpen) {
    scanner.stop();
    renderPinOverlay(dom.pinOverlay, pinBuffer);
  }

  if (!hasBlockingOverlay() && state.activeMode === 'keyboard' && state.settings.scanEnabled) {
    scanner.restartAfterRender();
  }
  syncWholeScreenSwitchOverlay();
  scheduleAutoFit(() => state.settings.fontScale);
}

// ==========================================================================
// Tile & Communication Actions
// ==========================================================================
function speakSentence(text) {
  const clean = String(text || '').trim();
  if (!clean) return;
  state.lastSpoken = clean;
  recordRecentWords(state, clean);
  updateMessageHeader();
  speech.speak(clean);
}

function handleTileAction(tile) {
  const action = tile.dataset.action;
  const mode = tile.dataset.mode;

  speech.playTapClick();
  speech.triggerHaptic(22);

  if (mode) {
    if (mode === 'tree' && state.activeMode === 'tree') {
      state.treePath = [];
      state.treeCustomPage = 0;
    }
    state.activeMode = mode;
    renderActiveBoard();
    return;
  }

  switch (action) {
    case 'bell':
      speech.playBell();
      state.lastSpoken = '🔔 Caregiver call bell rung';
      updateMessageHeader();
      return;

    case 'speak-immediate': {
      const text = tile.dataset.spoken || tile.textContent.trim();
      speakSentence(text);
      return;
    }

    case 'speak': {
      const text = (state.composedText || state.lastSpoken || '').trim();
      if (text) {
        speakSentence(text);
      }
      return;
    }

    case 'show-big': {
      if (!state.composedText.trim() && !state.lastSpoken) {
        state.lastSpoken = 'I need help, please.';
      }
      state.listenerFlipped = false;
      state.listenerOpen = true;
      syncOverlays();
      return;
    }

    case 'backspace': {
      if (state.activeMode === 'core') {
        const parts = state.composedText.trim().split(/\s+/).filter(Boolean);
        parts.pop();
        state.composedText = parts.length > 0 ? `${parts.join(' ')} ` : '';
      } else {
        state.composedText = state.composedText.slice(0, -1);
      }
      renderActiveBoard();
      return;
    }

    case 'clear': {
      state.composedText = '';
      renderActiveBoard();
      return;
    }

    case 'toggle-low-energy': {
      state.lowEnergyMode = !state.lowEnergyMode;
      syncOverlays();
      return;
    }

    case 'select-quick-cat': {
      state.activeQuickCat = tile.dataset.cat || 'essential';
      renderActiveBoard();
      return;
    }

    case 'tree-open': {
      const nodeId = tile.dataset.nodeId;
      if (nodeId) {
        state.treePath = [...(state.treePath || []), nodeId];
        state.treeCustomPage = 0;
        renderActiveBoard();
      }
      return;
    }

    case 'tree-back': {
      if (state.treeCustomPage > 0) {
        state.treeCustomPage -= 1;
      } else if (state.treePath && state.treePath.length > 0) {
        state.treePath = state.treePath.slice(0, -1);
      }
      renderActiveBoard();
      return;
    }

    case 'tree-home': {
      state.treePath = [];
      state.treeCustomPage = 0;
      renderActiveBoard();
      return;
    }

    case 'tree-custom-next': {
      state.treeCustomPage = (state.treeCustomPage || 0) + 1;
      renderActiveBoard();
      return;
    }

    case 'switch-mode': {
      const targetMode = tile.dataset.targetMode;
      if (targetMode) {
        state.activeMode = targetMode;
        renderActiveBoard();
      }
      return;
    }

    case 'open-pain': {
      state.painOpen = true;
      syncOverlays();
      return;
    }

    case 'append-word': {
      const word = (tile.dataset.word || '').trim();
      if (!word) return;
      const base = state.composedText.trim();
      state.composedText = base ? `${base} ${word} ` : `${word} `;
      speech.speakCue(word.toLowerCase());
      renderActiveBoard();
      return;
    }

    case 'type-char': {
      const ch = tile.dataset.char || '';
      if (!ch) return;
      state.composedText += ch;
      renderActiveBoard();
      return;
    }

    case 'space': {
      if (state.composedText.length > 0 && !state.composedText.endsWith(' ')) {
        state.composedText += ' ';
        renderActiveBoard();
      }
      return;
    }

    case 'apply-prediction': {
      const word = (tile.dataset.word || '').trim();
      if (!word) return;
      const current = state.composedText;
      if (!current.trim()) {
        state.composedText = `${word} `;
      } else if (/\s$/.test(current)) {
        state.composedText = `${current}${word} `;
      } else {
        const parts = current.split(/\s+/);
        parts[parts.length - 1] = word;
        state.composedText = `${parts.join(' ')} `;
      }
      speech.speakCue(word.toLowerCase());
      renderActiveBoard();
      return;
    }

    case 'toggle-kb-layout': {
      state.settings.keyboardLayout = state.settings.keyboardLayout === 'aeiou' ? 'qwerty' : 'aeiou';
      persistState(state);
      renderActiveBoard();
      return;
    }

    case 'toggle-scan': {
      state.settings.scanEnabled = !state.settings.scanEnabled;
      persistState(state);
      renderActiveBoard();
      return;
    }

    // Listener Display actions
    case 'listener-speak': {
      speakSentence(tile.dataset.spoken || state.composedText || state.lastSpoken);
      return;
    }
    case 'listener-flip': {
      state.listenerFlipped = !state.listenerFlipped;
      syncOverlays();
      return;
    }
    case 'listener-close': {
      state.listenerOpen = false;
      syncOverlays();
      return;
    }

    // Pain Helper actions
    case 'pain-set-level': {
      state.painLevel = Number(tile.dataset.level) || 5;
      syncOverlays();
      return;
    }
    case 'pain-set-area': {
      const area = tile.dataset.area || '';
      state.painArea = state.painArea === area ? '' : area;
      syncOverlays();
      return;
    }
    case 'pain-speak': {
      const msg = tile.dataset.spoken || '';
      speakSentence(msg);
      return;
    }
    case 'pain-show-big': {
      const msg = tile.dataset.spoken || '';
      state.lastSpoken = msg;
      state.painOpen = false;
      state.listenerOpen = true;
      state.listenerFlipped = false;
      syncOverlays();
      return;
    }
    case 'pain-close': {
      state.painOpen = false;
      syncOverlays();
      return;
    }

    default:
      break;
  }
}

// ==========================================================================
// Caregiver Settings & PIN Event Handling
// ==========================================================================
function openCaregiverGate() {
  speech.playTapClick();
  speech.triggerHaptic(35);
  if (state.settings.caregiverPin && state.settings.caregiverPin.length === 4) {
    pinBuffer = '';
    state.pinPromptOpen = true;
    syncOverlays();
  } else {
    state.caregiverOpen = true;
    syncOverlays();
  }
}

attachHoldButton(dom.btnSettings, () => state.settings.caregiverHoldMs || 2000, openCaregiverGate);

dom.pinOverlay.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-pin-key]');
  if (!btn) return;
  const key = btn.dataset.pinKey;
  if (key === 'CANCEL') {
    state.pinPromptOpen = false;
    pinBuffer = '';
    syncOverlays();
    return;
  }
  if (key === 'CLEAR') {
    pinBuffer = '';
    renderPinOverlay(dom.pinOverlay, pinBuffer);
    return;
  }
  if (pinBuffer.length < 4) {
    pinBuffer += key;
  }
  if (pinBuffer.length === 4) {
    if (pinBuffer === state.settings.caregiverPin) {
      state.pinPromptOpen = false;
      state.caregiverOpen = true;
      pinBuffer = '';
      syncOverlays();
    } else {
      pinBuffer = '';
      renderPinOverlay(dom.pinOverlay, pinBuffer, 'Incorrect PIN — please try again');
    }
  } else {
    renderPinOverlay(dom.pinOverlay, pinBuffer);
  }
});

const STEP_LIMITS = {
  dwellMs: [200, 2000],
  drySkinGraceMs: [0, 320],
  debounceMs: [0, 2500],
  scanIntervalMs: [700, 4000],
  speechRate: [0.6, 1.2],
  speechPitch: [0.8, 1.2],
  keyguardTop: [0, 60],
  keyguardBottom: [0, 60],
  keyguardLeft: [0, 60],
  keyguardRight: [0, 60]
};

dom.caregiverOverlay.addEventListener('click', (e) => {
  const target = e.target.closest('button');
  if (!target) return;

  const action = target.dataset.cgAction;
  const setField = target.dataset.cgSet;
  const toggleField = target.dataset.cgToggle;
  const stepField = target.dataset.cgStep;

  if (setField) {
    state.settings[setField] = target.dataset.value;
    if (setField === 'defaultMode') {
      state.activeMode = target.dataset.value;
    }
    persistState(state);
    applyVisualSettings();
    syncOverlays();
    return;
  }

  if (toggleField) {
    state.settings[toggleField] = !state.settings[toggleField];
    persistState(state);
    applyVisualSettings();
    syncOverlays();
    return;
  }

  if (stepField) {
    const delta = Number(target.dataset.delta);
    const [min, max] = STEP_LIMITS[stepField] || [0, 5000];
    const current = Number(state.settings[stepField]) || 0;
    const raw = current + delta;
    const clamped = Math.min(max, Math.max(min, Math.round(raw * 100) / 100));
    state.settings[stepField] = clamped;
    persistState(state);
    applyVisualSettings();
    syncOverlays();
    return;
  }

  if (action === 'set-tab') {
    state.caregiverTab = target.dataset.tab;
    syncOverlays();
  } else if (action === 'close') {
    state.caregiverOpen = false;
    syncOverlays();
    renderActiveBoard();
  } else if (action === 'test-voice') {
    speech.speak('Hello. ClearVoice is ready to help you communicate clearly.');
  } else if (action === 'test-bell') {
    speech.playBell();
  } else if (action === 'add-phrase') {
    const labelEl = document.getElementById('cg-new-label');
    const spokenEl = document.getElementById('cg-new-spoken');
    const label = (labelEl?.value || '').trim().toUpperCase();
    const spoken = (spokenEl?.value || '').trim() || label;
    if (!label) return;
    if (state.customPhrases.length >= 12) {
      alert('Up to 12 custom phrases fit cleanly on the MY PHRASES grid. Remove one first to add another.');
      return;
    }
    state.customPhrases.push({
      id: `cust-${Date.now()}`,
      label,
      spoken,
      tone: 'person'
    });
    persistState(state);
    syncOverlays();
  } else if (action === 'delete-phrase') {
    const id = target.dataset.id;
    state.customPhrases = state.customPhrases.filter((p) => p.id !== id);
    persistState(state);
    syncOverlays();
  } else if (action === 'toggle-mask-core') {
    const id = target.dataset.id;
    const exists = state.maskedCoreIds.includes(id);
    state.maskedCoreIds = exists
      ? state.maskedCoreIds.filter((x) => x !== id)
      : [...state.maskedCoreIds, id];
    persistState(state);
    syncOverlays();
  } else if (action === 'save-pin') {
    const pinEl = document.getElementById('cg-pin-input');
    const val = (pinEl?.value || '').replace(/\D/g, '').slice(0, 4);
    if (val.length === 0 || val.length === 4) {
      state.settings.caregiverPin = val;
      persistState(state);
      alert(val ? '4-digit Caregiver PIN saved.' : 'Caregiver PIN cleared (Hold-to-Open only).');
    } else {
      alert('Please enter exactly 4 digits, or leave empty to disable PIN.');
    }
  } else if (action === 'export-backup') {
    downloadJson('clearvoice-backup.json', {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: state.settings,
      customPhrases: state.customPhrases,
      maskedCoreIds: state.maskedCoreIds,
      recentWords: state.recentWords
    });
  } else if (action === 'export-obf-quick') {
    downloadJson('clearvoice-phrases.obf', buildOpenBoardFormatExport(state, 'essential'));
  } else if (action === 'export-obf-core') {
    downloadJson('clearvoice-core.obf', buildOpenBoardFormatExport(state, 'core'));
  } else if (action === 'reset-defaults') {
    if (confirm('Reset all touch, display, and voice settings back to defaults? Your custom phrases will be kept.')) {
      state.settings = { ...DEFAULT_SETTINGS };
      persistState(state);
      applyVisualSettings();
      syncOverlays();
    }
  }
});

dom.caregiverOverlay.addEventListener('change', (e) => {
  const sel = e.target.closest('[data-cg-select]');
  if (sel) {
    state.settings[sel.dataset.cgSelect] = sel.value;
    persistState(state);
    return;
  }
  if (e.target && e.target.id === 'cg-import-file') {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((text) => {
      try {
        const res = importBackupOrObf(state, text);
        applyVisualSettings();
        syncOverlays();
        renderActiveBoard();
        alert(`Imported ${res.type === 'obf' ? 'Open Board Format (.obf)' : 'ClearVoice backup'} (${res.count} phrases).`);
      } catch (err) {
        alert(err.message || 'Failed to import file.');
      }
    });
  }
});

function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ==========================================================================
// Scanning Paddles, Whole-Screen Switch & External Bluetooth Switch Keycodes
// ==========================================================================
dom.boardViewport.addEventListener('pointerdown', (e) => {
  const paddle = e.target.closest('[data-scan-control]');
  if (!paddle || !scanner.running) return;
  e.preventDefault();
  speech.unlock();
  speech.playTapClick();
  speech.triggerHaptic(22);
  if (paddle.dataset.scanControl === 'advance') {
    scanner.advance();
  } else {
    scanner.select();
  }
});

dom.switchCaptureOverlay.addEventListener('pointerdown', (e) => {
  if (e.target.closest('#btn-exit-switch-capture')) return;
  if (!scanner.running) return;
  e.preventDefault();
  speech.unlock();
  speech.playTapClick();
  speech.triggerHaptic(24);
  if (state.settings.scanMode === 'two-switch') {
    if (e.clientX < window.innerWidth / 2) {
      scanner.advance();
    } else {
      scanner.select();
    }
  } else {
    scanner.select();
  }
});

attachHoldButton(dom.btnExitSwitchCapture, () => 1500, () => {
  speech.playTapClick();
  speech.triggerHaptic(30);
  state.settings.scanWholeScreen = false;
  persistState(state);
  syncWholeScreenSwitchOverlay();
});

window.addEventListener('keydown', (e) => {
  // Always allow Escape to exit Whole-Screen Switch or Overlays cleanly
  if (e.key === 'Escape') {
    if (state.settings.scanWholeScreen && state.settings.scanEnabled) {
      state.settings.scanWholeScreen = false;
      persistState(state);
      syncWholeScreenSwitchOverlay();
      return;
    }
    if (state.listenerOpen || state.painOpen || state.caregiverOpen || state.pinPromptOpen) {
      state.listenerOpen = false;
      state.painOpen = false;
      state.caregiverOpen = false;
      state.pinPromptOpen = false;
      syncOverlays();
      renderActiveBoard();
      return;
    }
  }

  // External Bluetooth Assistive Switch support (Space / Enter / ArrowRight / 1 / 2)
  if (!scanner.running || hasBlockingOverlay()) return;
  if (state.settings.scanMode === 'two-switch') {
    if (e.key === ' ' || e.key === 'ArrowRight' || e.key === '1') {
      e.preventDefault();
      speech.playTapClick();
      scanner.advance();
    } else if (e.key === 'Enter' || e.key === '2') {
      e.preventDefault();
      speech.playTapClick();
      scanner.select();
    }
  } else {
    if (e.key === ' ' || e.key === 'Enter' || e.key === '1') {
      e.preventDefault();
      speech.playTapClick();
      scanner.select();
    }
  }
});

// ==========================================================================
// Android Chrome Screen Wake Lock & Offline Service Worker
// ==========================================================================
async function requestWakeLock() {
  if (!('wakeLock' in navigator) || wakeLockSentinel) return;
  try {
    wakeLockSentinel = await navigator.wakeLock.request('screen');
    dom.statusWakeLock.textContent = 'Screen Stay-Awake: Active';
    wakeLockSentinel.addEventListener('release', () => {
      wakeLockSentinel = null;
      dom.statusWakeLock.textContent = 'Screen Stay-Awake: Standby';
    });
  } catch {
    dom.statusWakeLock.textContent = 'Screen Stay-Awake: System Default';
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    requestWakeLock();
  }
});

function updateOfflineBadge() {
  dom.statusOffline.textContent = navigator.onLine ? 'Offline Ready (Cached)' : 'Offline Mode Active';
}

window.addEventListener('online', updateOfflineBadge);
window.addEventListener('offline', updateOfflineBadge);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Prevent Android Chrome native long-press context menus & text-selection callouts
// during deliberate holds (Full Board exit, Caregiver hold, Hold-to-Confirm dwell).
window.addEventListener('contextmenu', (e) => {
  if (e.target instanceof Element && e.target.closest('input, textarea')) return;
  e.preventDefault();
}, { capture: true });

window.addEventListener('selectstart', (e) => {
  if (e.target instanceof Element && e.target.closest('input, textarea')) return;
  e.preventDefault();
});

window.addEventListener('dragstart', (e) => {
  e.preventDefault();
});

// ==========================================================================
// Boot Application
// ==========================================================================
hydrateStaticHeaderIcons();
renderAnchorBar(dom.anchorBar);
updateOfflineBadge();
initAutoFitListeners(() => state.settings.fontScale);
renderActiveBoard();

hydrateFromIdbIfNeeded(state).then((hydrated) => {
  if (hydrated !== state) {
    state = hydrated;
    renderActiveBoard();
  }
});
