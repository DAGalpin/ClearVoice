// Direct-Touch Accommodation Engine for Elderly Motor Impairments
// Supports: Release-to-Select (WCAG 2.5.2), Slide-to-Select (Explore & Lift),
// Hold-to-Confirm (Dwell with Dry-Skin Grace), and Global Tremor Debounce.

export class TouchEngine {
  constructor({ root, getSettings, onActivate, onPreview, onUnlockAudio }) {
    this.root = root;
    this.getSettings = getSettings;
    this.onActivate = onActivate;
    this.onPreview = onPreview || (() => {});
    this.onUnlockAudio = onUnlockAudio || (() => {});

    this.activePointerId = null;
    this.currentTile = null;
    this.dwellRaf = null;
    this.dwellStartTs = 0;
    this.dwellElapsedBeforeDrop = 0;
    this.drySkinTile = null;
    this.drySkinDropTs = 0;
    this.lastActivatedTs = 0;
    this.debounceTimer = null;
    this.suppressNextClickUntil = 0;

    this.bindEvents();
  }

  findTile(node) {
    if (!node || !(node instanceof Element)) return null;
    const tile = node.closest('[data-touch-tile="true"]');
    if (!tile || tile.disabled || tile.getAttribute('aria-disabled') === 'true') return null;
    return tile;
  }

  tileAtPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    return this.findTile(el);
  }

  isDebounced() {
    const { debounceMs } = this.getSettings();
    if (!debounceMs || debounceMs <= 0) return false;
    return performance.now() - this.lastActivatedTs < debounceMs;
  }

  markDebounceWindow() {
    const { debounceMs } = this.getSettings();
    this.lastActivatedTs = performance.now();
    if (!debounceMs || debounceMs <= 0) return;

    document.body.classList.add('is-global-debounced');
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      document.body.classList.remove('is-global-debounced');
      this.debounceTimer = null;
    }, debounceMs);
  }

  clearTileVisuals(tile) {
    if (!tile) return;
    tile.classList.remove('is-touch-active', 'is-slide-target', 'is-dwelling');
    tile.style.removeProperty('--dwell-progress');
  }

  cancelDwell(saveForDrySkin = false) {
    if (this.dwellRaf) {
      cancelAnimationFrame(this.dwellRaf);
      this.dwellRaf = null;
    }
    if (saveForDrySkin && this.currentTile) {
      this.drySkinTile = this.currentTile;
      this.drySkinDropTs = performance.now();
      this.dwellElapsedBeforeDrop = performance.now() - this.dwellStartTs;
    } else {
      this.drySkinTile = null;
      this.dwellElapsedBeforeDrop = 0;
    }
  }

  resetPointerState(saveDrySkin = false) {
    this.cancelDwell(saveDrySkin);
    if (this.currentTile) {
      this.clearTileVisuals(this.currentTile);
    }
    this.activePointerId = null;
    this.currentTile = null;
  }

  fireActivation(tile) {
    if (!tile || this.isDebounced()) return;
    this.cancelDwell(false);
    this.clearTileVisuals(tile);
    this.activePointerId = null;
    this.currentTile = null;

    this.suppressNextClickUntil = performance.now() + 450;
    this.markDebounceWindow();

    tile.classList.add('is-activated');
    setTimeout(() => tile.classList.remove('is-activated'), 240);
    this.onActivate(tile);
  }

  startDwell(tile, resumeElapsedMs = 0) {
    const settings = this.getSettings();
    const duration = Math.max(180, Number(settings.dwellMs) || 650);

    this.cancelDwell(false);
    this.currentTile = tile;
    tile.classList.add('is-touch-active', 'is-dwelling');
    this.dwellStartTs = performance.now() - resumeElapsedMs;

    const tick = (now) => {
      if (this.currentTile !== tile) return;
      const elapsed = now - this.dwellStartTs;
      const progress = Math.min(1, elapsed / duration);
      tile.style.setProperty('--dwell-progress', progress.toFixed(3));

      if (progress >= 1) {
        this.fireActivation(tile);
        return;
      }
      this.dwellRaf = requestAnimationFrame(tick);
    };

    this.dwellRaf = requestAnimationFrame(tick);
  }

  bindEvents() {
    this.root.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target instanceof Element && e.target.closest('#caregiver-overlay, #pin-overlay, #switch-capture-overlay, #btn-settings, #btn-exit-low-energy, [data-scan-control]')) {
        return;
      }
      this.onUnlockAudio();

      const settings = this.getSettings();
      const tile = this.findTile(e.target);

      // In Slide-to-Select mode, allow starting touch anywhere inside a board container
      if (!tile && settings.touchMode !== 'slide') return;
      if (this.isDebounced()) return;

      // Ignore multi-touch secondary fingers (prevents palm/knuckle interference)
      if (this.activePointerId !== null && this.activePointerId !== e.pointerId) return;

      this.activePointerId = e.pointerId;

      if (settings.touchMode === 'dwell') {
        if (!tile) {
          this.activePointerId = null;
          return;
        }
        // Check dry-skin grace resumption if contact dropped briefly on the same elderly fingertip
        const graceMs = Number(settings.drySkinGraceMs) || 120;
        const canResume =
          this.drySkinTile === tile &&
          performance.now() - this.drySkinDropTs <= graceMs;
        const resumeMs = canResume ? this.dwellElapsedBeforeDrop : 0;
        this.startDwell(tile, resumeMs);
        return;
      }

      if (settings.touchMode === 'slide') {
        if (tile) {
          this.currentTile = tile;
          tile.classList.add('is-slide-target');
          if (settings.slideAudioPreview) {
            this.onPreview(tile);
          }
        }
        return;
      }

      // Default: Release-to-Select (WCAG 2.5.2 Pointer Cancellation)
      if (tile) {
        this.currentTile = tile;
        tile.classList.add('is-touch-active');
      }
    });

    this.root.addEventListener('pointermove', (e) => {
      if (this.activePointerId !== e.pointerId) return;
      const settings = this.getSettings();
      const hoveredTile = this.tileAtPoint(e.clientX, e.clientY);

      if (settings.touchMode === 'slide') {
        if (hoveredTile !== this.currentTile) {
          if (this.currentTile) this.clearTileVisuals(this.currentTile);
          this.currentTile = hoveredTile;
          if (hoveredTile) {
            hoveredTile.classList.add('is-slide-target');
            if (settings.slideAudioPreview) {
              this.onPreview(hoveredTile);
            }
          }
        }
        return;
      }

      if (settings.touchMode === 'dwell') {
        if (hoveredTile !== this.currentTile) {
          if (this.currentTile) this.clearTileVisuals(this.currentTile);
          this.cancelDwell(false);
          if (hoveredTile) {
            this.startDwell(hoveredTile, 0);
          } else {
            this.currentTile = null;
          }
        }
        return;
      }

      // Release-to-Select: moving off cancels safely
      if (hoveredTile !== this.currentTile) {
        if (this.currentTile) {
          this.currentTile.classList.remove('is-touch-active');
        }
        this.currentTile = null;
      }
    });

    const handleRelease = (e) => {
      if (this.activePointerId !== e.pointerId) return;
      const settings = this.getSettings();

      if (settings.touchMode === 'dwell') {
        // Save brief dry-skin contact drop state in case finger reconnects immediately
        this.resetPointerState(true);
        return;
      }

      const targetTile =
        settings.touchMode === 'slide'
          ? this.tileAtPoint(e.clientX, e.clientY) || this.currentTile
          : this.currentTile;

      if (targetTile && (settings.touchMode === 'slide' || this.tileAtPoint(e.clientX, e.clientY) === targetTile)) {
        this.fireActivation(targetTile);
      } else {
        this.resetPointerState(false);
      }
    };

    window.addEventListener('pointerup', handleRelease);
    window.addEventListener('pointercancel', () => this.resetPointerState(false));

    // Preserve native keyboard / Android Switch Access / external accessibility click support
    this.root.addEventListener('click', (e) => {
      const tile = this.findTile(e.target);
      if (!tile) return;
      if (performance.now() < this.suppressNextClickUntil) {
        e.preventDefault();
        return;
      }
      // Keyboard activation (detail === 0) or OS assistive click
      if (e.detail === 0 || e.pointerType === '') {
        this.onUnlockAudio();
        this.fireActivation(tile);
      }
    });
  }
}

// Deliberate Hold-to-Activate helper (used for Caregiver Settings & Exit Simple Mode)
export function attachHoldButton(buttonEl, getDurationMs, onComplete) {
  if (!buttonEl) return () => {};
  let rafId = null;
  let startTs = 0;
  let activePointer = null;

  const stop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (activePointer !== null) {
      try {
        if (buttonEl.hasPointerCapture && buttonEl.hasPointerCapture(activePointer)) {
          buttonEl.releasePointerCapture(activePointer);
        }
      } catch {
        // Ignore pointer capture release errors
      }
    }
    activePointer = null;
    buttonEl.classList.remove('is-dwelling', 'is-touch-active');
    buttonEl.style.removeProperty('--dwell-progress');
  };

  const onContextMenu = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    activePointer = e.pointerId;
    try {
      buttonEl.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }

    startTs = performance.now();
    const duration = Math.max(400, Number(getDurationMs()) || 2000);
    buttonEl.classList.add('is-dwelling', 'is-touch-active');

    const step = (now) => {
      if (activePointer === null) return;
      const progress = Math.min(1, (now - startTs) / duration);
      buttonEl.style.setProperty('--dwell-progress', progress.toFixed(3));
      if (progress >= 1) {
        stop();
        onComplete();
        return;
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
  };

  const onMove = (e) => {
    if (activePointer === null || e.pointerId !== activePointer) return;
    const rect = buttonEl.getBoundingClientRect();
    const margin = 20; // Generous tremor tolerance halo while holding
    const inside =
      e.clientX >= rect.left - margin &&
      e.clientX <= rect.right + margin &&
      e.clientY >= rect.top - margin &&
      e.clientY <= rect.bottom + margin;
    if (!inside) {
      stop();
    }
  };

  const onUpOrCancel = (e) => {
    if (activePointer !== null && e.pointerId === activePointer) {
      stop();
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onComplete();
    }
  };

  buttonEl.addEventListener('contextmenu', onContextMenu);
  buttonEl.addEventListener('pointerdown', onDown);
  buttonEl.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUpOrCancel);
  window.addEventListener('pointercancel', onUpOrCancel);
  buttonEl.addEventListener('keydown', onKeyDown);

  return () => {
    stop();
    buttonEl.removeEventListener('contextmenu', onContextMenu);
    buttonEl.removeEventListener('pointerdown', onDown);
    buttonEl.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUpOrCancel);
    window.removeEventListener('pointercancel', onUpOrCancel);
    buttonEl.removeEventListener('keydown', onKeyDown);
  };
}
