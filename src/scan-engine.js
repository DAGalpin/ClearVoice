// Row-Column Auto-Scan & 2-Switch Step-Scan Engine for Scanning Keyboard

export class ScanEngine {
  constructor({ getSettings, getRows, onSelectItem, onAuditoryCue, onStateChange }) {
    this.getSettings = getSettings;
    this.getRows = getRows;
    this.onSelectItem = onSelectItem;
    this.onAuditoryCue = onAuditoryCue || (() => {});
    this.onStateChange = onStateChange || (() => {});

    this.running = false;
    this.phase = 'rows'; // 'rows' | 'cells'
    this.rowIndex = 0;
    this.cellIndex = 0;
    this.cellLoops = 0;
    this.timer = null;
  }

  clearHighlights() {
    document.querySelectorAll('.is-scan-row').forEach((el) => el.classList.remove('is-scan-row'));
    document.querySelectorAll('.is-scan-cell').forEach((el) => el.classList.remove('is-scan-cell'));
  }

  clearTimer() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  start() {
    this.stop();
    const rows = this.getRows();
    if (!rows || rows.length === 0) return;

    this.running = true;
    this.phase = 'rows';
    this.rowIndex = 0;
    this.cellIndex = 0;
    this.cellLoops = 0;

    this.applyHighlight(true);
    this.scheduleNext(true);
    this.notifyState();
  }

  stop() {
    this.clearTimer();
    this.clearHighlights();
    this.running = false;
    this.notifyState();
  }

  restartAfterRender() {
    const settings = this.getSettings();
    if (!settings.scanEnabled) {
      this.stop();
      return;
    }
    const rows = this.getRows();
    if (!rows || rows.length === 0) {
      this.stop();
      return;
    }
    this.running = true;
    this.phase = 'rows';
    this.rowIndex = Math.min(this.rowIndex, rows.length - 1);
    this.cellIndex = 0;
    this.cellLoops = 0;
    this.clearTimer();
    this.applyHighlight(false);
    this.scheduleNext(true);
    this.notifyState();
  }

  notifyState() {
    const settings = this.getSettings();
    this.onStateChange({
      running: this.running,
      phase: this.phase,
      mode: settings.scanMode
    });
  }

  scheduleNext(isFirstItemGrace = false) {
    this.clearTimer();
    const settings = this.getSettings();
    if (!this.running || settings.scanMode !== 'auto') return;

    const baseInterval = Math.max(600, Number(settings.scanIntervalMs) || 1600);
    // Give elderly users a small extra recovery pause when entering a new row
    const delay = isFirstItemGrace ? baseInterval + 350 : baseInterval;

    this.timer = setTimeout(() => {
      if (!this.running) return;
      this.advance();
    }, delay);
  }

  applyHighlight(speakCue = true) {
    this.clearHighlights();
    const rows = this.getRows();
    if (!rows || rows.length === 0) return;

    const row = rows[this.rowIndex];
    if (!row) return;

    row.rowEl.classList.add('is-scan-row');
    const settings = this.getSettings();

    if (this.phase === 'rows') {
      if (speakCue && settings.scanAuditoryCue && row.cueLabel) {
        this.onAuditoryCue(row.cueLabel);
      }
      return;
    }

    const item = row.items[this.cellIndex];
    if (item) {
      item.classList.add('is-scan-cell');
      if (speakCue && settings.scanAuditoryCue) {
        const label = item.dataset.scanLabel || item.textContent.trim();
        if (label) this.onAuditoryCue(label);
      }
    }
  }

  // Advances highlight (used automatically in Auto-Scan, or by Switch 1 in 2-Switch Step-Scan)
  advance() {
    if (!this.running) return;
    const rows = this.getRows();
    if (!rows || rows.length === 0) return;

    if (this.phase === 'rows') {
      this.rowIndex = (this.rowIndex + 1) % rows.length;
      this.applyHighlight(true);
      this.scheduleNext(false);
      return;
    }

    const row = rows[this.rowIndex];
    if (!row || row.items.length === 0) {
      this.phase = 'rows';
      this.applyHighlight(true);
      this.scheduleNext(true);
      return;
    }

    const nextCell = this.cellIndex + 1;
    if (nextCell >= row.items.length) {
      this.cellLoops += 1;
      // Exit back to row scanning after 2 passes so user never gets stuck in wrong row
      if (this.cellLoops >= 2) {
        this.phase = 'rows';
        this.cellIndex = 0;
        this.cellLoops = 0;
        this.rowIndex = (this.rowIndex + 1) % rows.length;
        this.applyHighlight(true);
        this.scheduleNext(true);
        this.notifyState();
        return;
      }
      this.cellIndex = 0;
    } else {
      this.cellIndex = nextCell;
    }

    this.applyHighlight(true);
    this.scheduleNext(false);
  }

  // Selects highlighted row or item (Switch 1 in Auto-Scan, Switch 2 in 2-Switch Step-Scan)
  select() {
    if (!this.running) return;
    const rows = this.getRows();
    if (!rows || rows.length === 0) return;

    const row = rows[this.rowIndex];
    if (!row) return;

    if (this.phase === 'rows') {
      if (row.items.length === 0) return;
      this.phase = 'cells';
      this.cellIndex = 0;
      this.cellLoops = 0;
      this.applyHighlight(true);
      this.scheduleNext(true);
      this.notifyState();
      return;
    }

    const item = row.items[this.cellIndex];
    if (item) {
      this.onSelectItem(item);
    }
    if (!this.running) return;

    // Return cleanly to Row 0 (Predictions) after selecting a letter/action
    this.phase = 'rows';
    this.rowIndex = 0;
    this.cellIndex = 0;
    this.cellLoops = 0;
    this.applyHighlight(false);
    this.scheduleNext(true);
    this.notifyState();
  }
}
