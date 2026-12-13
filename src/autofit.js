// Dynamic Per-Box Auto-Fit Typography Engine
// Maximizes English label font size inside every button independently so short
// words ("YES", "NO", "WATER") grow huge while longer phrases fit cleanly on
// natural word boundaries with maximum legibility for elderly vision.

const FILL_FACTORS = {
  standard: 0.84,
  large: 0.91,
  xlarge: 0.96
};

let scheduledRaf = null;
let resizeTimer = null;

function isVisibleBox(el) {
  return Boolean(el && el.clientWidth >= 18 && el.clientHeight >= 16);
}

export function fitLabelToBox(labelEl, fontScale = 'large') {
  const box = labelEl.closest('button, .listener-stage');
  if (!isVisibleBox(box)) return;

  const cs = getComputedStyle(box);
  const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
  const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
  const isRow = cs.flexDirection === 'row' || cs.flexDirection === 'row-reverse';
  const rowGap = parseFloat(cs.rowGap || cs.gap) || 0;
  const colGap = parseFloat(cs.columnGap || cs.gap) || 0;

  let sibW = 0;
  let sibH = 0;
  for (const child of box.children) {
    if (child === labelEl) continue;
    const childCs = getComputedStyle(child);
    if (childCs.display === 'none' || childCs.position === 'absolute' || childCs.position === 'fixed') {
      continue;
    }
    if (isRow) {
      sibW += child.offsetWidth + colGap;
    } else {
      sibH += child.offsetHeight + rowGap;
    }
  }

  const fill = FILL_FACTORS[fontScale] || FILL_FACTORS.large;
  const rawW = Math.max(20, box.clientWidth - padX - sibW);
  const rawH = Math.max(16, box.clientHeight - padY - sibH);
  const maxW = Math.floor(rawW * fill);
  const maxH = Math.floor(rawH * fill);

  const minPx = Number(labelEl.dataset.fitMin) || 12;
  const capPx = Number(labelEl.dataset.fitMax) || 180;
  const maxPx = Math.max(minPx, Math.min(capPx, Math.floor(maxH * 1.02)));

  // Normalize layout properties so wrapping happens cleanly at word spaces only
  labelEl.style.display = 'block';
  labelEl.style.flexShrink = '0';
  labelEl.style.width = 'auto';
  labelEl.style.maxWidth = `${maxW}px`;
  labelEl.style.wordBreak = 'normal';
  labelEl.style.overflowWrap = 'normal';
  labelEl.style.whiteSpace = labelEl.dataset.fitNowrap === 'true' ? 'nowrap' : 'normal';
  labelEl.style.lineHeight = '1.06';

  let lo = minPx;
  let hi = maxPx;
  let best = minPx;

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    labelEl.style.fontSize = `${mid}px`;

    const rect = labelEl.getBoundingClientRect();
    const w = Math.max(labelEl.scrollWidth, rect.width);
    const h = Math.max(labelEl.scrollHeight, rect.height);

    if (w <= maxW + 1 && h <= maxH + 1) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  labelEl.style.fontSize = `${best}px`;

  // Safety fallback if a single unbreakable custom word still exceeds width at minPx
  if (labelEl.scrollWidth > maxW + 1) {
    labelEl.style.overflowWrap = 'anywhere';
  }
}

export function autoFitContainer(root = document, fontScale = 'large') {
  if (!root) return;
  const labels = root.querySelectorAll('[data-autofit="true"]');
  for (const label of labels) {
    fitLabelToBox(label, fontScale);
  }
}

export function scheduleAutoFit(getFontScale) {
  if (scheduledRaf) cancelAnimationFrame(scheduledRaf);
  scheduledRaf = requestAnimationFrame(() => {
    scheduledRaf = null;
    autoFitContainer(document, getFontScale());
  });
}

export function initAutoFitListeners(getFontScale) {
  const trigger = () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resizeTimer = null;
      scheduleAutoFit(getFontScale);
    }, 80);
  };

  window.addEventListener('resize', trigger);
  window.addEventListener('orientationchange', trigger);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => scheduleAutoFit(getFontScale)).catch(() => {});
  }
}
