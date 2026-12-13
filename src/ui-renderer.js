// Modular DOM Renderers for ClearVoice Tablet Communication Helper
import {
  ANCHOR_TILES,
  QUICK_CATEGORIES,
  QUICK_BOARDS,
  CORE_WORDS,
  CORE_FOLLOWUPS,
  KEYBOARD_LAYOUTS,
  PAIN_BODY_AREAS,
  findTreePathNodes,
  predictWords
} from './vocabulary.js';
import { iconMarkup } from './icons.js';

export function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function hydrateStaticHeaderIcons() {
  const map = {
    'btn-speak': 'speak',
    'btn-show-big': 'expand',
    'btn-backspace': 'undo',
    'btn-clear': 'clear',
    'btn-low-energy': 'simple',
    'btn-settings': 'settings'
  };
  Object.entries(map).forEach(([id, icon]) => {
    const el = document.querySelector(`#${id} .btn-icon`);
    if (el) el.innerHTML = iconMarkup(icon);
  });
}

export function renderAnchorBar(container) {
  container.innerHTML = ANCHOR_TILES.map((tile) => `
    <button
      type="button"
      id="${tile.id}"
      class="comm-tile comm-tile--${tile.variant}"
      data-touch-tile="true"
      data-action="${tile.isBell ? 'bell' : 'speak-immediate'}"
      data-spoken="${escapeHtml(tile.spoken)}"
      data-preview="${escapeHtml(tile.label)}"
      aria-label="${escapeHtml(tile.isBell ? 'Ring caregiver attention bell' : tile.spoken)}"
    >
      <span class="tile-icon" aria-hidden="true">${iconMarkup(tile.icon)}</span>
      <span class="tile-label" data-autofit="true">${escapeHtml(tile.label)}</span>
    </button>
  `).join('');
}

export function renderTreeMode(container, state) {
  const trail = findTreePathNodes(state.treePath || []);
  const currentNode = trail[trail.length - 1];
  const isRoot = trail.length <= 1;

  let tiles = [];
  if (currentNode && currentNode.dynamicCustom) {
    const phrases = Array.isArray(state.customPhrases) ? state.customPhrases : [];
    if (phrases.length === 0) {
      tiles = [
        {
          id: 'tree-custom-empty',
          label: 'ADD PHRASES IN CAREGIVER',
          spoken: 'Please open Caregiver Settings to add my personal phrases.',
          icon: 'settings',
          tone: 'social'
        }
      ];
    } else if (phrases.length <= 4) {
      tiles = phrases.map((p) => ({ ...p, icon: p.icon || 'chat' }));
    } else {
      const perPage = 3;
      const totalPages = Math.ceil(phrases.length / perPage);
      const page = ((state.treeCustomPage || 0) % totalPages + totalPages) % totalPages;
      const slice = phrases.slice(page * perPage, page * perPage + perPage).map((p) => ({
        ...p,
        icon: p.icon || 'chat'
      }));
      slice.push({
        id: 'tree-custom-next',
        label: `MORE (${page + 1}/${totalPages})`,
        icon: 'chat',
        tone: 'social',
        action: 'tree-custom-next',
        isBranchCue: true
      });
      tiles = slice;
    }
  } else {
    tiles = (currentNode && Array.isArray(currentNode.children) ? currentNode.children : []).slice(0, 4);
  }

  // Pad to 4 slots so the 2x2 grid always keeps huge, uniform touch-target geometry
  while (tiles.length < 4) {
    tiles.push({ empty: true });
  }

  const navHtml = isRoot
    ? ''
    : `
      <div class="tree-nav-bar" role="navigation" aria-label="Category tree navigation">
        <button
          type="button"
          id="btn-tree-back"
          class="tree-nav-btn"
          data-touch-tile="true"
          data-action="tree-back"
          data-preview="Go back"
        >
          <span data-autofit="true" data-fit-max="42">← BACK</span>
        </button>
        <div class="tree-breadcrumb" aria-live="polite">
          ${escapeHtml(trail.slice(1).map((n) => n.label).join(' › '))}
        </div>
        <button
          type="button"
          id="btn-tree-home"
          class="tree-nav-btn tree-nav-btn--home"
          data-touch-tile="true"
          data-action="tree-home"
          data-preview="All topics"
        >
          <span data-autofit="true" data-fit-max="42">ALL TOPICS</span>
        </button>
      </div>
    `;

  const gridHtml = tiles.map((item, idx) => {
    if (item.empty) {
      return `<div class="comm-tile comm-tile--masked" aria-hidden="true"></div>`;
    }
    const isBranch = Array.isArray(item.children) || Boolean(item.dynamicCustom);
    const toneClass = item.tone ? `comm-tile--${item.tone}` : '';
    const branchClass = isBranch || item.isBranchCue ? 'comm-tile--branch' : '';
    const action = isBranch ? 'tree-open' : (item.action || 'speak-immediate');

    return `
      <button
        type="button"
        id="${escapeHtml(item.id || `tree-tile-${idx}`)}"
        class="comm-tile ${toneClass} ${branchClass}"
        data-touch-tile="true"
        data-action="${escapeHtml(action)}"
        ${isBranch ? `data-node-id="${escapeHtml(item.id)}"` : ''}
        ${item.targetMode ? `data-target-mode="${escapeHtml(item.targetMode)}"` : ''}
        data-spoken="${escapeHtml(item.spoken || '')}"
        data-preview="${escapeHtml(item.label)}"
        aria-label="${escapeHtml(isBranch ? `Open ${item.label} category` : (item.spoken || item.label))}"
      >
        ${item.icon ? `<span class="tile-icon" aria-hidden="true">${iconMarkup(item.icon)}</span>` : ''}
        <span class="tile-label" data-autofit="true">${escapeHtml(item.label)}</span>
        ${isBranch ? `<span class="tree-branch-badge" aria-hidden="true">CATEGORY ▸</span>` : ''}
      </button>
    `;
  }).join('');

  container.innerHTML = `
    ${navHtml}
    <div class="tree-grid" role="group" aria-label="${escapeHtml(currentNode ? currentNode.label : 'Topics')}">
      ${gridHtml}
    </div>
  `;
}

export function renderQuickNeeds(container, state) {
  const activeCat = state.activeQuickCat || 'essential';
  const items = activeCat === 'custom'
    ? buildCustomGridItems(state.customPhrases)
    : (QUICK_BOARDS[activeCat] || QUICK_BOARDS.essential);

  const tabsHtml = QUICK_CATEGORIES.map((cat) => `
    <button
      type="button"
      id="quick-cat-${cat.id}"
      class="subcat-btn ${cat.id === activeCat ? 'is-active' : ''}"
      data-touch-tile="true"
      data-action="select-quick-cat"
      data-cat="${cat.id}"
      data-preview="${escapeHtml(cat.label)}"
      aria-pressed="${cat.id === activeCat ? 'true' : 'false'}"
    >
      <span data-autofit="true" data-fit-max="32">${escapeHtml(cat.label)}</span>
    </button>
  `).join('');

  const gridHtml = items.map((item, idx) => {
    if (item.empty) {
      return `
        <div class="comm-tile comm-tile--masked" aria-hidden="true"></div>
      `;
    }
    const toneClass = item.tone ? `comm-tile--${item.tone}` : '';
    const action = item.action || 'speak-immediate';
    return `
      <button
        type="button"
        id="${escapeHtml(item.id || `quick-tile-${idx}`)}"
        class="comm-tile ${toneClass}"
        data-touch-tile="true"
        data-action="${escapeHtml(action)}"
        data-spoken="${escapeHtml(item.spoken)}"
        data-preview="${escapeHtml(item.label)}"
        aria-label="${escapeHtml(item.spoken || item.label)}"
      >
        ${item.icon ? `<span class="tile-icon" aria-hidden="true">${iconMarkup(item.icon)}</span>` : ''}
        <span class="tile-label" data-autofit="true">${escapeHtml(item.label)}</span>
      </button>
    `;
  }).join('');

  container.innerHTML = `
    <div class="subcat-bar" role="tablist" aria-label="Quick need categories">${tabsHtml}</div>
    <div class="quick-grid" role="group" aria-label="Quick phrases">${gridHtml}</div>
  `;
}

function buildCustomGridItems(customPhrases) {
  const list = Array.isArray(customPhrases) ? customPhrases.slice(0, 12) : [];
  const padded = list.map((p) => ({ ...p, icon: p.icon || 'chat' }));
  while (padded.length < 12) {
    padded.push({ empty: true });
  }
  return padded;
}

export function renderCoreBuilder(container, state) {
  const words = (state.composedText || '').trim().split(/\s+/).filter(Boolean);
  const lastWord = words.length > 0 ? words[words.length - 1].toUpperCase() : 'DEFAULT';
  const followups = CORE_FOLLOWUPS[lastWord] || CORE_FOLLOWUPS.DEFAULT;
  const masked = new Set(state.maskedCoreIds || []);

  const followupHtml = followups.map((phrase, idx) => `
    <button
      type="button"
      id="core-followup-${idx}"
      class="prediction-chip"
      data-touch-tile="true"
      data-action="append-word"
      data-word="${escapeHtml(phrase)}"
      data-preview="${escapeHtml(phrase)}"
    >
      <span data-autofit="true" data-fit-max="36">${escapeHtml(phrase)}</span>
    </button>
  `).join('');

  const coreGridHtml = CORE_WORDS.map((item) => {
    const isMasked = masked.has(item.id);
    if (isMasked) {
      return `<div class="comm-tile comm-tile--masked" aria-hidden="true"></div>`;
    }
    return `
      <button
        type="button"
        id="${item.id}"
        class="comm-tile comm-tile--${item.tone}"
        data-touch-tile="true"
        data-action="append-word"
        data-word="${escapeHtml(item.word)}"
        data-preview="${escapeHtml(item.word)}"
      >
        <span class="tile-label" data-autofit="true">${escapeHtml(item.word)}</span>
      </button>
    `;
  }).join('');

  container.innerHTML = `
    <div class="followup-bar" role="group" aria-label="Suggested next words">
      <div class="followup-title">NEXT WORD</div>
      <div class="followup-chips">${followupHtml}</div>
    </div>
    <div class="core-grid" role="group" aria-label="Fixed core English words">
      ${coreGridHtml}
    </div>
  `;
}

export function renderKeyboard(container, state) {
  const layoutKey = state.settings.keyboardLayout === 'qwerty' ? 'qwerty' : 'aeiou';
  const rows = KEYBOARD_LAYOUTS[layoutKey];
  const predictions = predictWords(state.composedText, state.recentWords, 4);
  const scanOn = Boolean(state.settings.scanEnabled);
  const isTwoSwitch = state.settings.scanMode === 'two-switch';

  const predHtml = predictions.map((word, idx) => `
    <button
      type="button"
      id="kb-pred-${idx}"
      class="prediction-chip"
      data-touch-tile="true"
      data-scan-item="true"
      data-scan-label="${escapeHtml(word)}"
      data-action="apply-prediction"
      data-word="${escapeHtml(word)}"
      data-preview="${escapeHtml(word)}"
    >
      <span data-autofit="true" data-fit-max="36">${escapeHtml(word)}</span>
    </button>
  `).join('');

  const rowsHtml = rows.map((row, rowIdx) => {
    let rowClass = 'kb-row--aeiou';
    if (layoutKey === 'qwerty') {
      if (rowIdx === 0) rowClass = 'kb-row--qwerty-10';
      else if (rowIdx === 1) rowClass = 'kb-row--qwerty-9';
      else if (rowIdx === 2) rowClass = 'kb-row--qwerty-8';
      else rowClass = 'kb-row--qwerty-bottom';
    }
    const lettersCue = row
      .map((k) => k.label || k.key)
      .slice(0, 5)
      .join(' ');

    const keysHtml = row.map((item) => {
      const display = item.label || item.key;
      const cls = [
        'kb-key',
        item.vowel ? 'kb-key--vowel' : '',
        item.action && !item.speakBtn ? 'kb-key--action' : '',
        item.speakBtn ? 'kb-key--speak' : ''
      ].filter(Boolean).join(' ');

      const action = item.action || 'type-char';
      const charVal = item.char || item.key;
      return `
        <button
          type="button"
          id="kb-key-${escapeHtml(item.key.toLowerCase())}"
          class="${cls}"
          data-touch-tile="true"
          data-scan-item="true"
          data-scan-label="${escapeHtml(display)}"
          data-action="${escapeHtml(action)}"
          data-char="${escapeHtml(charVal)}"
          data-preview="${escapeHtml(display)}"
        >
          <span class="kb-key-label" data-autofit="true">${escapeHtml(display)}</span>
        </button>
      `;
    }).join('');

    return `
      <div class="kb-row ${rowClass} scan-row" data-scan-cue="${escapeHtml(lettersCue)}" role="group" aria-label="Keyboard row ${rowIdx + 1}">
        ${keysHtml}
      </div>
    `;
  }).join('');

  const paddleHtml = scanOn
    ? `
      <div class="scan-paddle-bar ${isTwoSwitch ? 'is-two-switch' : ''}" role="group" aria-label="Switch scanning controls">
        ${isTwoSwitch
          ? `<button type="button" id="btn-scan-next" class="scan-paddle scan-paddle--next" data-scan-control="advance">NEXT ITEM (SWITCH 1)</button>`
          : ''
        }
        <button type="button" id="btn-scan-select" class="scan-paddle" data-scan-control="select">
          ${isTwoSwitch ? 'SELECT HIGHLIGHTED (SWITCH 2)' : 'TAP TO SELECT HIGHLIGHTED'}
        </button>
      </div>
    `
    : '';

  container.innerHTML = `
    <div class="keyboard-shell">
      <div class="keyboard-toolbar">
        <div class="prediction-row scan-row" data-scan-cue="Suggested words" role="group" aria-label="Word predictions">
          ${predHtml}
        </div>
        <div class="keyboard-controls">
          <button
            type="button"
            id="btn-kb-layout"
            class="kb-toggle-btn"
            data-touch-tile="true"
            data-action="toggle-kb-layout"
            data-preview="Switch keyboard layout"
          >
            ${layoutKey === 'aeiou' ? 'LAYOUT: AEIOU' : 'LAYOUT: QWERTY'}
          </button>
          <button
            type="button"
            id="btn-kb-scan"
            class="kb-toggle-btn ${scanOn ? 'is-active' : ''}"
            data-touch-tile="true"
            data-action="toggle-scan"
            data-preview="${scanOn ? 'Turn scan off' : 'Turn scan on'}"
            aria-pressed="${scanOn ? 'true' : 'false'}"
          >
            ${scanOn ? 'SCAN: ON' : 'SCAN: OFF'}
          </button>
        </div>
      </div>
      <div class="keyboard-rows">
        ${rowsHtml}
      </div>
      ${paddleHtml}
    </div>
  `;
}

export function renderLowEnergyOverlay(container) {
  container.innerHTML = `
    <div class="low-energy-grid" role="group" aria-label="Four large basic intent buttons">
      <button type="button" id="le-yes" class="comm-tile comm-tile--yes" data-touch-tile="true" data-action="speak-immediate" data-spoken="Yes." data-preview="Yes">
        <span class="tile-icon" aria-hidden="true">${iconMarkup('yes')}</span>
        <span class="tile-label" data-autofit="true">YES</span>
      </button>
      <button type="button" id="le-no" class="comm-tile comm-tile--no" data-touch-tile="true" data-action="speak-immediate" data-spoken="No." data-preview="No">
        <span class="tile-icon" aria-hidden="true">${iconMarkup('no')}</span>
        <span class="tile-label" data-autofit="true">NO</span>
      </button>
      <button type="button" id="le-pain" class="comm-tile comm-tile--help" data-touch-tile="true" data-action="speak-immediate" data-spoken="I am in pain and need help, please." data-preview="Pain or Help">
        <span class="tile-icon" aria-hidden="true">${iconMarkup('pain')}</span>
        <span class="tile-label" data-autofit="true">PAIN / HELP</span>
      </button>
      <button type="button" id="le-comfort" class="comm-tile comm-tile--wait" data-touch-tile="true" data-action="speak-immediate" data-spoken="I need water, bathroom, or help getting comfortable." data-preview="Water or Comfort">
        <span class="tile-icon" aria-hidden="true">${iconMarkup('water')}</span>
        <span class="tile-label" data-autofit="true">COMFORT / WATER</span>
      </button>
    </div>
    <div class="low-energy-footer">
      <button type="button" id="le-bell" class="comm-tile comm-tile--bell" data-touch-tile="true" data-action="bell" data-preview="Call bell">
        <span class="tile-icon" aria-hidden="true">${iconMarkup('bell')}</span>
        <span class="tile-label" data-autofit="true">RING CALL BELL</span>
      </button>
      <button type="button" id="btn-exit-low-energy" class="comm-tile comm-tile--social" data-hold-button="true" aria-label="Hold to exit Simple Mode">
        <span class="tile-label" data-autofit="true">FULL BOARD</span>
        <span class="tile-sublabel">HOLD 1.5 SECONDS</span>
      </button>
    </div>
  `;
}

export function renderListenerOverlay(container, state) {
  const displayMessage = (state.composedText || state.lastSpoken || 'I need help, please.').trim();
  container.innerHTML = `
    <div id="listener-stage" class="listener-stage ${state.listenerFlipped ? 'is-flipped' : ''}">
      <div class="listener-message" data-autofit="true" data-fit-max="180">${escapeHtml(displayMessage)}</div>
    </div>
    <div class="listener-controls">
      <button type="button" id="btn-listener-speak" class="comm-tile comm-tile--yes" data-touch-tile="true" data-action="listener-speak" data-spoken="${escapeHtml(displayMessage)}">
        <span class="tile-icon" aria-hidden="true">${iconMarkup('speak')}</span>
        <span class="tile-label" data-autofit="true">SPEAK AGAIN</span>
      </button>
      <button type="button" id="btn-listener-flip" class="comm-tile comm-tile--wait" data-touch-tile="true" data-action="listener-flip">
        <span class="tile-label" data-autofit="true">FLIP TEXT 180°</span>
      </button>
      <button type="button" id="btn-listener-close" class="comm-tile comm-tile--social" data-touch-tile="true" data-action="listener-close">
        <span class="tile-label" data-autofit="true">CLOSE</span>
      </button>
    </div>
  `;
}

export function buildPainSentence(level, areaLabel) {
  if (areaLabel) {
    return `My pain is ${level} out of 10 in my ${areaLabel.toLowerCase()}.`;
  }
  return `My pain level is ${level} out of 10.`;
}

export function renderPainOverlay(container, state) {
  const selectedLevel = state.painLevel || 5;
  const selectedArea = state.painArea || '';
  const areaObj = PAIN_BODY_AREAS.find((a) => a.id === selectedArea);
  const sentence = buildPainSentence(selectedLevel, areaObj ? areaObj.label : '');

  const scaleHtml = Array.from({ length: 10 }, (_, idx) => {
    const num = idx + 1;
    const sev = num <= 3 ? 'mild' : num <= 6 ? 'mod' : 'severe';
    return `
      <button
        type="button"
        id="pain-lvl-${num}"
        class="pain-num-btn ${num === selectedLevel ? 'is-selected' : ''}"
        data-severity="${sev}"
        data-touch-tile="true"
        data-action="pain-set-level"
        data-level="${num}"
        data-preview="Pain ${num}"
      >
        <span data-autofit="true">${num}</span>
      </button>
    `;
  }).join('');

  const bodyHtml = PAIN_BODY_AREAS.map((area) => `
    <button
      type="button"
      id="pain-area-${area.id}"
      class="comm-tile ${area.id === selectedArea ? 'is-selected' : ''}"
      data-touch-tile="true"
      data-action="pain-set-area"
      data-area="${area.id}"
      data-preview="${escapeHtml(area.label)}"
    >
      <span class="tile-label" data-autofit="true">${escapeHtml(area.label)}</span>
    </button>
  `).join('');

  container.innerHTML = `
    <div class="pain-header">
      <h2>PAIN SCALE &amp; BODY LOCATION</h2>
      <div class="message-display-wrap" style="max-width: 55vw;">
        <div class="message-mode-tag">WILL SPEAK</div>
        <div class="message-text">${escapeHtml(sentence)}</div>
      </div>
    </div>
    <div class="pain-layout">
      <div>
        <p class="pain-section-label">1. HOW STRONG IS THE PAIN? (1 = MILD, 10 = SEVERE)</p>
        <div class="pain-scale-row" role="group" aria-label="Pain intensity 1 to 10">${scaleHtml}</div>
      </div>
      <div style="flex: 1 1 auto; display: flex; flex-direction: column; min-height: 0;">
        <p class="pain-section-label">2. WHERE DOES IT HURT?</p>
        <div class="pain-body-grid" role="group" aria-label="Body areas">${bodyHtml}</div>
      </div>
    </div>
    <div class="pain-footer">
      <button type="button" id="btn-pain-speak" class="comm-tile comm-tile--help" data-touch-tile="true" data-action="pain-speak" data-spoken="${escapeHtml(sentence)}">
        <span class="tile-icon" aria-hidden="true">${iconMarkup('speak')}</span>
        <span class="tile-label" data-autofit="true">SPEAK PAIN MESSAGE</span>
      </button>
      <button type="button" id="btn-pain-show" class="comm-tile comm-tile--wait" data-touch-tile="true" data-action="pain-show-big" data-spoken="${escapeHtml(sentence)}">
        <span class="tile-label" data-autofit="true">SHOW BIG</span>
      </button>
      <button type="button" id="btn-pain-close" class="comm-tile comm-tile--social" data-touch-tile="true" data-action="pain-close">
        <span class="tile-label" data-autofit="true">BACK</span>
      </button>
    </div>
  `;
}

export function renderCaregiverOverlay(container, state, voices, wakeLockActive) {
  const s = state.settings;
  const tab = state.caregiverTab || 'touch';

  const tabBtn = (id, label) => `
    <button type="button" class="caregiver-tab ${tab === id ? 'is-active' : ''}" data-cg-action="set-tab" data-tab="${id}">
      ${label}
    </button>
  `;

  let bodyHtml = '';

  if (tab === 'touch') {
    bodyHtml = `
      <div class="setting-card">
        <div class="setting-row">
          <div class="setting-meta">
            <h3>Direct Touch Activation Mode</h3>
            <p><strong>Release:</strong> fires on lift-off (sliding off cancels). <strong>Slide-to-Select:</strong> rest finger anywhere, explore tiles, lift to speak. <strong>Hold to Confirm:</strong> ignores brief tremors and brushes.</p>
          </div>
          <div class="segmented-group">
            ${segBtn('touchMode', 'release', 'Release to Select', s.touchMode)}
            ${segBtn('touchMode', 'slide', 'Slide to Select', s.touchMode)}
            ${segBtn('touchMode', 'dwell', 'Hold to Confirm', s.touchMode)}
          </div>
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>Hold Duration (for Hold-to-Confirm)</h3>
            <p>How long a finger must remain on a button before speaking.</p>
          </div>
          ${stepper('dwellMs', `${s.dwellMs} ms`, -100, 100)}
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>Dry-Skin Contact Grace</h3>
            <p>Tolerates brief capacitive dropouts common on dry elderly fingertips during holds.</p>
          </div>
          ${stepper('drySkinGraceMs', `${s.drySkinGraceMs} ms`, -40, 40)}
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>Tremor Repeat Lockout (Debounce)</h3>
            <p>Ignores rapid accidental double-taps after any button activates.</p>
          </div>
          ${stepper('debounceMs', `${s.debounceMs} ms`, -100, 100)}
        </div>
      </div>

      <div class="setting-card">
        <div class="setting-row">
          <div class="setting-meta">
            <h3>Button Spacing (Dead-Space Gutters)</h3>
            <p>Wider inactive gaps prevent hitting neighboring buttons when hands shake.</p>
          </div>
          <div class="segmented-group">
            ${segBtn('gutter', 'compact', 'Compact (8px)', s.gutter)}
            ${segBtn('gutter', 'standard', 'Standard (14px)', s.gutter)}
            ${segBtn('gutter', 'wide', 'Wide Tremor-Safe (22px)', s.gutter)}
          </div>
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>YES / NO / HELP Bar Position (Reachable Zone)</h3>
            <p>Move urgent buttons to the stronger side for stroke hemiparesis or limited arm reach.</p>
          </div>
          <div class="segmented-group">
            ${segBtn('anchorPos', 'top', 'Top', s.anchorPos)}
            ${segBtn('anchorPos', 'bottom', 'Bottom', s.anchorPos)}
            ${segBtn('anchorPos', 'left', 'Left Side', s.anchorPos)}
            ${segBtn('anchorPos', 'right', 'Right Side', s.anchorPos)}
          </div>
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>Physical Keyguard Margins (Pixels)</h3>
            <p>Adjust inner margins if using a physical acrylic or 3D-printed tablet keyguard.</p>
          </div>
          <div class="segmented-group">
            ${miniStepper('keyguardTop', 'Top', s.keyguardTop)}
            ${miniStepper('keyguardBottom', 'Bottom', s.keyguardBottom)}
            ${miniStepper('keyguardLeft', 'Left', s.keyguardLeft)}
            ${miniStepper('keyguardRight', 'Right', s.keyguardRight)}
          </div>
        </div>
      </div>

      <div class="setting-card">
        <div class="setting-row">
          <div class="setting-meta">
            <h3>Scanning Keyboard Mode</h3>
            <p><strong>Auto-Scan</strong> moves row-by-row automatically (tap paddle, screen, or Space/Enter to select). <strong>2-Switch Step</strong> advances on Switch 1 and selects on Switch 2 with zero time pressure.</p>
          </div>
          <div class="segmented-group">
            ${segBtn('scanMode', 'auto', 'Auto-Scan', s.scanMode)}
            ${segBtn('scanMode', 'two-switch', '2-Switch Step', s.scanMode)}
          </div>
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>Auto-Scan Interval Speed</h3>
            <p>Time between highlights (higher is calmer and easier to track).</p>
          </div>
          ${stepper('scanIntervalMs', `${(s.scanIntervalMs / 1000).toFixed(1)} sec`, -200, 200)}
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>Auditory Scan Cue &amp; Whole-Screen Tap</h3>
            <p>Auditory cue softly announces highlighted rows/letters. Whole-Screen Tap lets the user tap anywhere on the glass during Keyboard Scan.</p>
          </div>
          <div class="segmented-group">
            ${boolBtn('scanAuditoryCue', 'Auditory Cue', s.scanAuditoryCue)}
            ${boolBtn('scanWholeScreen', 'Tap Anywhere Switch', s.scanWholeScreen)}
          </div>
        </div>
      </div>
    `;
  } else if (tab === 'display') {
    const voiceOptions = [
      `<option value="">Auto (Best Offline English Voice)</option>`,
      ...voices.map((v) => `
        <option value="${escapeHtml(v.voiceURI)}" ${v.voiceURI === s.voiceURI ? 'selected' : ''}>
          ${escapeHtml(v.name)} (${escapeHtml(v.lang)})${v.localService ? ' · Offline' : ''}
        </option>
      `)
    ].join('');

    bodyHtml = `
      <div class="setting-card">
        <div class="setting-row">
          <div class="setting-meta">
            <h3>Display Theme (Low Glare &amp; Aging Vision)</h3>
            <p><strong>Warm Paper</strong> reduces harsh glare; <strong>Night Calm</strong> suits dark rooms; <strong>High Contrast</strong> provides WCAG AAA &gt;18:1 clarity.</p>
          </div>
          <div class="segmented-group">
            ${segBtn('theme', 'warm-paper', 'Warm Paper', s.theme)}
            ${segBtn('theme', 'night-calm', 'Night Calm', s.theme)}
            ${segBtn('theme', 'high-contrast', 'High Contrast', s.theme)}
          </div>
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>Default Starting Mode</h3>
            <p><strong>Big Tree</strong> shows 4 giant category buttons at a time (easiest for severe motor limits). <strong>All Phrases</strong> shows 12 phrases at once.</p>
          </div>
          <div class="segmented-group">
            ${segBtn('defaultMode', 'tree', 'Big Tree (4 Giant)', s.defaultMode)}
            ${segBtn('defaultMode', 'quick', 'All Phrases (12)', s.defaultMode)}
            ${segBtn('defaultMode', 'core', 'Sentence', s.defaultMode)}
            ${segBtn('defaultMode', 'keyboard', 'Keyboard', s.defaultMode)}
          </div>
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>Auto-Fit Label Fill Size</h3>
            <p>Each box automatically maximizes its own English text size using Atkinson Hyperlegible. Choose how tightly text fills each box.</p>
          </div>
          <div class="segmented-group">
            ${segBtn('fontScale', 'standard', 'Comfortable', s.fontScale)}
            ${segBtn('fontScale', 'large', 'Large Fill', s.fontScale)}
            ${segBtn('fontScale', 'xlarge', 'Maximum Fill', s.fontScale)}
          </div>
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>Button Icons</h3>
            <p>Turn off icons for pure Large English Text-Only tiles.</p>
          </div>
          <div class="segmented-group">
            ${boolBtn('showIcons', 'Show Icons', s.showIcons)}
            ${boolBtn('slideAudioPreview', 'Slide Spoken Preview', s.slideAudioPreview)}
            ${boolBtn('tactileSound', 'Tap Click Sound', s.tactileSound)}
            ${boolBtn('hapticFeedback', 'Vibration Feedback', s.hapticFeedback)}
          </div>
        </div>
      </div>

      <div class="setting-card">
        <div class="setting-row">
          <div class="setting-meta">
            <h3>Android Speech Voice</h3>
            <p>Uses installed Android Text-to-Speech voices offline. Verify tablet media volume is turned up.</p>
          </div>
          <div class="segmented-group">
            <select id="cg-voice-select" class="caregiver-select" data-cg-select="voiceURI" aria-label="Select English voice">
              ${voiceOptions}
            </select>
            <button type="button" class="seg-btn is-selected" data-cg-action="test-voice">TEST VOICE</button>
            <button type="button" class="seg-btn" data-cg-action="test-bell">TEST BELL</button>
          </div>
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>Speaking Speed</h3>
            <p>0.85× – 0.90× is often clearest for older listeners and noisy rooms.</p>
          </div>
          ${stepper('speechRate', `${Number(s.speechRate).toFixed(2)}×`, -0.05, 0.05)}
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>Voice Pitch</h3>
            <p>Slightly lower pitch (0.90 – 1.00) is easier to hear with high-frequency hearing loss.</p>
          </div>
          ${stepper('speechPitch', `${Number(s.speechPitch).toFixed(2)}`, -0.05, 0.05)}
        </div>
      </div>
    `;
  } else if (tab === 'phrases') {
    const customListHtml = (state.customPhrases || []).map((p) => `
      <div class="phrase-manager-item">
        <div>
          <strong>${escapeHtml(p.label)}</strong>
          <div style="color: var(--ink-secondary); font-size: 0.92rem;">"${escapeHtml(p.spoken)}"</div>
        </div>
        <button type="button" class="seg-btn" data-cg-action="delete-phrase" data-id="${escapeHtml(p.id)}">REMOVE</button>
      </div>
    `).join('') || `<p style="color: var(--ink-secondary);">No custom phrases yet. Add family names or personal routines below.</p>`;

    const maskedSet = new Set(state.maskedCoreIds || []);
    const coreToggleHtml = CORE_WORDS.map((cw) => `
      <button type="button" class="seg-btn ${maskedSet.has(cw.id) ? '' : 'is-selected'}" data-cg-action="toggle-mask-core" data-id="${cw.id}">
        ${escapeHtml(cw.word)}
      </button>
    `).join('');

    bodyHtml = `
      <div class="setting-card">
        <div class="setting-meta">
          <h3>Add a Personal Phrase (Shown in "MY PHRASES", up to 12)</h3>
          <p>Great for family names ("Call Mary"), specific medications, pets, or favorite shows.</p>
        </div>
        <div class="setting-row">
          <input id="cg-new-label" class="caregiver-input" type="text" maxlength="28" placeholder="Button label (e.g. CALL SARAH)" style="flex: 1 1 200px;">
          <input id="cg-new-spoken" class="caregiver-input" type="text" maxlength="140" placeholder="Full sentence spoken aloud" style="flex: 2 1 280px;">
          <button type="button" class="seg-btn is-selected" data-cg-action="add-phrase">ADD PHRASE</button>
        </div>
        <div class="phrase-manager-list">${customListHtml}</div>
      </div>

      <div class="setting-card">
        <div class="setting-meta">
          <h3>Simplify Core Word Grid (Mask Without Shifting Positions)</h3>
          <p>Tap any word to hide or show it. Hidden words stay as blank spaces so muscle memory never breaks.</p>
        </div>
        <div class="segmented-group">${coreToggleHtml}</div>
      </div>

      <div class="setting-card">
        <div class="setting-row">
          <div class="setting-meta">
            <h3>Caregiver PIN Lock (Optional)</h3>
            <p>Add a 4-digit PIN in addition to Hold-to-Open. Leave blank for hold-only unlock.</p>
          </div>
          <div class="segmented-group">
            <input id="cg-pin-input" class="caregiver-input" type="password" inputmode="numeric" maxlength="4" value="${escapeHtml(s.caregiverPin || '')}" placeholder="4 digits (optional)" style="width: 170px;">
            <button type="button" class="seg-btn is-selected" data-cg-action="save-pin">SAVE PIN</button>
          </div>
        </div>

        <div class="setting-row">
          <div class="setting-meta">
            <h3>Backup &amp; Open Board Format (.obf)</h3>
            <p>Export settings &amp; custom phrases, or export/import standard Open Board Format (.obf) boards.</p>
          </div>
          <div class="segmented-group">
            <button type="button" class="seg-btn" data-cg-action="export-backup">EXPORT BACKUP JSON</button>
            <button type="button" class="seg-btn" data-cg-action="export-obf-quick">EXPORT .OBF PHRASES</button>
            <button type="button" class="seg-btn" data-cg-action="export-obf-core">EXPORT .OBF CORE</button>
            <label class="seg-btn" style="display:inline-flex;align-items:center;cursor:pointer;">
              IMPORT JSON / .OBF
              <input id="cg-import-file" type="file" accept=".json,.obf,application/json" style="display:none;">
            </label>
            <button type="button" class="seg-btn" data-cg-action="reset-defaults">RESET DEFAULTS</button>
          </div>
        </div>
      </div>
    `;
  } else {
    bodyHtml = `
      <div class="setting-card">
        <div class="setting-meta">
          <h3>1. Install ClearVoice Offline in Android Chrome</h3>
        </div>
        <ol class="guide-list">
          <li>Open this page in <strong>Google Chrome</strong> on the Android tablet.</li>
          <li>Tap the <strong>three-dot menu (⋮)</strong> in the top right and select <strong>Add to Home screen</strong> &rarr; <strong>Install</strong>.</li>
          <li>Launch ClearVoice from the Home Screen icon so the browser address bar disappears and it works <strong>100% offline</strong>.</li>
        </ol>
      </div>

      <div class="setting-card">
        <div class="setting-meta">
          <h3>2. Lock the Tablet to ClearVoice (Android App Pinning)</h3>
          <p>Prevents accidental swipes from closing the communication board or opening other apps.</p>
        </div>
        <ol class="guide-list">
          <li>Open Android <strong>Settings &rarr; Security &amp; privacy &rarr; More security settings &rarr; App pinning</strong> and turn it <strong>ON</strong>.</li>
          <li>Open ClearVoice, open the Recent Apps switcher, tap the ClearVoice app icon at the top, and tap <strong>Pin</strong>.</li>
          <li>To unpin later, hold <strong>Back + Overview</strong> (or swipe up and hold) and enter the tablet unlock PIN.</li>
        </ol>
      </div>

      <div class="setting-card">
        <div class="setting-meta">
          <h3>3. Recommended Android Tablet Settings for Elderly Users</h3>
        </div>
        <ol class="guide-list">
          <li><strong>Screen Stay-Awake Status:</strong> ${wakeLockActive ? 'Active (Screen Wake Lock running).' : 'Will activate automatically after the first tap.'} You can also set Android Display &rarr; Screen Timeout to 10–30 minutes.</li>
          <li><strong>Offline Speech Voices:</strong> Open Android <strong>Settings &rarr; System &rarr; Languages &rarr; Text-to-speech output &rarr; Speech Recognition &amp; Synthesis from Google</strong> and download an offline English voice pack.</li>
          <li><strong>Media Volume &amp; Glare:</strong> Keep tablet <strong>Media Volume</strong> high (80%+), turn on <strong>Do Not Disturb</strong> to block distracting popups, and consider a <strong>matte anti-glare screen protector</strong> and secure bed/wheelchair arm mount.</li>
        </ol>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="caregiver-header">
      <h2>CAREGIVER SETTINGS</h2>
      <button type="button" id="btn-cg-close" class="seg-btn is-selected" data-cg-action="close">DONE &amp; RETURN TO BOARD</button>
    </div>
    <div class="caregiver-tabs" role="tablist">
      ${tabBtn('touch', 'TOUCH & SCAN')}
      ${tabBtn('display', 'DISPLAY & VOICE')}
      ${tabBtn('phrases', 'MY PHRASES & BACKUP')}
      ${tabBtn('android', 'ANDROID SETUP GUIDE')}
    </div>
    <div class="caregiver-body">
      ${bodyHtml}
    </div>
  `;
}

export function renderPinOverlay(container, enteredPin, errorMsg = '') {
  const dots = '●'.repeat(enteredPin.length).padEnd(4, '○');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLEAR', '0', 'CANCEL'];
  container.innerHTML = `
    <div class="pin-card">
      <h2 style="margin:0;">ENTER CAREGIVER PIN</h2>
      <div class="pin-dots" aria-label="${enteredPin.length} of 4 digits entered">${dots}</div>
      ${errorMsg ? `<div style="color: var(--no-ink); font-weight: 800;">${escapeHtml(errorMsg)}</div>` : ''}
      <div class="pin-pad">
        ${keys.map((k) => `<button type="button" class="pin-key" data-pin-key="${k}">${k}</button>`).join('')}
      </div>
    </div>
  `;
}

function segBtn(field, value, label, current) {
  return `
    <button type="button" class="seg-btn ${current === value ? 'is-selected' : ''}" data-cg-set="${field}" data-value="${escapeHtml(value)}">
      ${escapeHtml(label)}
    </button>
  `;
}

function boolBtn(field, label, current) {
  return `
    <button type="button" class="seg-btn ${current ? 'is-selected' : ''}" data-cg-toggle="${field}">
      ${escapeHtml(label)}: ${current ? 'ON' : 'OFF'}
    </button>
  `;
}

function stepper(field, display, dec, inc) {
  return `
    <div class="stepper-control">
      <button type="button" class="stepper-btn" data-cg-step="${field}" data-delta="${dec}" aria-label="Decrease ${field}">&minus;</button>
      <span class="stepper-value">${escapeHtml(display)}</span>
      <button type="button" class="stepper-btn" data-cg-step="${field}" data-delta="${inc}" aria-label="Increase ${field}">+</button>
    </div>
  `;
}

function miniStepper(field, label, val) {
  return `
    <div class="stepper-control">
      <span style="font-weight:800;font-size:0.9rem;">${label}:</span>
      <button type="button" class="stepper-btn" style="min-width:40px;" data-cg-step="${field}" data-delta="-6">&minus;</button>
      <span class="stepper-value" style="min-width:48px;">${val}px</span>
      <button type="button" class="stepper-btn" style="min-width:40px;" data-cg-step="${field}" data-delta="6">+</button>
    </div>
  `;
}
