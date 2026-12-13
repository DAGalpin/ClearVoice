// Hardened Android Chrome Web Speech API + Warm Web Audio Bell & Tactile Click

export class SpeechEngine {
  constructor(getSettings, onStatusChange) {
    this.getSettings = getSettings;
    this.onStatusChange = onStatusChange || (() => {});
    this.voices = [];
    this.audioCtx = null;
    this.watchdogTimer = null;
    this.isSpeaking = false;
    this.supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

    if (this.supported) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        this.refreshVoices();
      });
      // Android Chrome sometimes loads voices asynchronously after initial mount
      let attempts = 0;
      const poll = setInterval(() => {
        attempts += 1;
        this.refreshVoices();
        if (this.voices.length > 0 || attempts >= 8) {
          clearInterval(poll);
        }
      }, 350);
    }
  }

  normalizeLang(lang) {
    return String(lang || '').replace(/_/g, '-').toLowerCase();
  }

  refreshVoices() {
    if (!this.supported) return [];
    const list = window.speechSynthesis.getVoices() || [];
    // Filter to English voices first, keeping fallback list if none labeled en
    const english = list.filter((v) => this.normalizeLang(v.lang).startsWith('en'));
    this.voices = english.length > 0 ? english : list;
    return this.voices;
  }

  getEnglishVoices() {
    if (this.voices.length === 0) this.refreshVoices();
    return this.voices;
  }

  pickVoice() {
    const settings = this.getSettings();
    const list = this.getEnglishVoices();
    if (list.length === 0) return null;

    if (settings.voiceURI) {
      const exact = list.find((v) => v.voiceURI === settings.voiceURI);
      if (exact) return exact;
    }

    // Prefer local offline-capable en-US or en-GB voice on Android Chrome
    const preferred =
      list.find((v) => v.localService && this.normalizeLang(v.lang) === 'en-us') ||
      list.find((v) => v.localService && this.normalizeLang(v.lang).startsWith('en-')) ||
      list.find((v) => this.normalizeLang(v.lang) === 'en-us') ||
      list[0];
    return preferred || null;
  }

  ensureAudioContext() {
    if (!this.audioCtx && typeof window !== 'undefined') {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        this.audioCtx = new Ctx();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  unlock() {
    this.ensureAudioContext();
  }

  triggerHaptic(durationMs = 24) {
    const settings = this.getSettings();
    if (!settings.hapticFeedback) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(durationMs);
      } catch {
        // Ignored on platforms without vibration permission
      }
    }
  }

  // Gentle mid-frequency tactile click so elderly users get immediate confirmation
  playTapClick() {
    const settings = this.getSettings();
    if (!settings.tactileSound) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.028);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    } catch {
      // Ignore Web Audio errors
    }
  }

  // Warm two-tone attention bell (660Hz -> 880Hz, mid-range for aging ears / presbycusis)
  playBell() {
    const ctx = this.ensureAudioContext();
    this.triggerHaptic([40, 40, 60]);
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const notes = [
        { freq: 659.25, start: 0, dur: 0.65 },
        { freq: 880.0, start: 0.22, dur: 0.95 }
      ];
      notes.forEach(({ freq, start, dur }) => {
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        const overGain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + start);
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(freq * 2, now + start);

        gain.gain.setValueAtTime(0.001, now + start);
        gain.gain.linearRampToValueAtTime(0.32, now + start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + start + dur);

        overGain.gain.setValueAtTime(0.001, now + start);
        overGain.gain.linearRampToValueAtTime(0.07, now + start + 0.015);
        overGain.gain.exponentialRampToValueAtTime(0.0005, now + start + dur * 0.6);

        osc.connect(gain);
        overtone.connect(overGain);
        overGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + start);
        overtone.start(now + start);
        osc.stop(now + start + dur + 0.02);
        overtone.stop(now + start + dur + 0.02);
      });
    } catch {
      // Graceful fallback
    }
  }

  chunkText(text, maxLen = 200) {
    const clean = String(text || '').trim();
    if (clean.length <= maxLen) return [clean];
    const parts = clean.split(/(?<=[.!?])\s+/);
    const chunks = [];
    let buf = '';
    for (const part of parts) {
      if ((buf + ' ' + part).trim().length <= maxLen) {
        buf = (buf + ' ' + part).trim();
      } else {
        if (buf) chunks.push(buf);
        buf = part;
      }
    }
    if (buf) chunks.push(buf);
    return chunks;
  }

  clearWatchdog() {
    if (this.watchdogTimer) {
      clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  stop() {
    this.clearWatchdog();
    if (this.supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    if (this.isSpeaking) {
      this.isSpeaking = false;
      this.onStatusChange({ speaking: false, error: null });
    }
  }

  speak(text) {
    const clean = String(text || '').trim();
    if (!clean) return;
    this.unlock();

    if (!this.supported) {
      this.onStatusChange({ speaking: false, error: 'Speech unavailable — use SHOW BIG' });
      return;
    }

    const settings = this.getSettings();
    const voice = this.pickVoice();
    const chunks = this.chunkText(clean);

    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors
    }
    this.clearWatchdog();

    this.isSpeaking = true;
    this.onStatusChange({ speaking: true, error: null });

    let completed = 0;
    chunks.forEach((chunk, index) => {
      const utter = new SpeechSynthesisUtterance(chunk);
      if (voice) utter.voice = voice;
      utter.lang = voice ? voice.lang.replace(/_/g, '-') : 'en-US';
      utter.rate = Number(settings.speechRate) || 0.88;
      utter.pitch = Number(settings.speechPitch) || 1.0;
      utter.volume = 1.0;

      utter.onend = () => {
        completed += 1;
        if (completed >= chunks.length) {
          this.clearWatchdog();
          this.isSpeaking = false;
          this.onStatusChange({ speaking: false, error: null });
        }
      };

      utter.onerror = (ev) => {
        if (ev && (ev.error === 'interrupted' || ev.error === 'canceled')) return;
        this.clearWatchdog();
        this.isSpeaking = false;
        this.onStatusChange({ speaking: false, error: 'Check tablet volume' });
      };

      window.speechSynthesis.speak(utter);
    });

    // Safety watchdog in case Android Chrome fails to dispatch onend
    const estMs = Math.max(4500, clean.length * 140);
    this.watchdogTimer = setTimeout(() => {
      this.isSpeaking = false;
      this.onStatusChange({ speaking: false, error: null });
    }, estMs);
  }

  // Soft spoken preview for Slide-to-Select exploration and Auditory Scanning cues
  speakCue(text) {
    const clean = String(text || '').trim();
    if (!clean || !this.supported) return;
    if (this.isSpeaking) return; // Never interrupt an active full communication utterance

    const voice = this.pickVoice();
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      if (voice) utter.voice = voice;
      utter.lang = voice ? voice.lang.replace(/_/g, '-') : 'en-US';
      utter.rate = 1.05;
      utter.pitch = 1.0;
      utter.volume = 0.58;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore preview errors
    }
  }
}
