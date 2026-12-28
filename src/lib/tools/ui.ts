/**
 * Browser helpers shared by every free tool page: Indian number formatting,
 * slider/chip sync, shareable URL state, results output and WhatsApp hand-off.
 */
import { formatInrPrice } from '@/lib/format';

export type ToolValues = Record<string, number | string | boolean>;

export function parseNumber(raw: string): number {
  const cleaned = raw.replace(/[^\d.]/g, '');
  const n = Number.parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function formatIndian(n: number, maxFraction = 0): string {
  return n.toLocaleString('en-IN', { maximumFractionDigits: maxFraction });
}

export function inr(n: number): string {
  return `₹${formatIndian(Math.round(n))}`;
}

/** ₹1.25 Cr / ₹45 Lakh / ₹45,000 */
export function inrShort(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '₹0';
  return n >= 100000 ? formatInrPrice(n) : inr(n);
}

function fieldInput(root: HTMLElement, name: string): HTMLInputElement | null {
  return root.querySelector<HTMLInputElement>(`[data-field="${name}"] input[name="${name}"]`);
}

export interface ToolController {
  values(): ToolValues;
  set(name: string, value: number | string | boolean): void;
  out(key: string, text: string): void;
  bar(key: string, pct: number): void;
  show(key: string, visible: boolean): void;
  setWhatsApp(summary: string): void;
}

export function initTool(root: HTMLElement, compute: (values: ToolValues, tool: ToolController) => void): ToolController {
  const fields = [...root.querySelectorAll<HTMLElement>('[data-field]')];
  const defaults = new Map<string, string>();
  let frame = 0;
  let urlTimer: ReturnType<typeof setTimeout> | undefined;

  const kindOf = (name: string) => root.querySelector<HTMLElement>(`[data-field="${name}"]`)?.dataset.kind ?? 'number';

  function updateWords(name: string) {
    const words = root.querySelector<HTMLOutputElement>(`[data-words-for="${name}"]`);
    const input = fieldInput(root, name);
    if (words && input) {
      const n = parseNumber(input.value);
      words.textContent = n >= 1000 ? inrShort(n) : '';
    }
  }

  function syncRange(name: string) {
    const range = root.querySelector<HTMLInputElement>(`[data-range-for="${name}"]`);
    const input = fieldInput(root, name);
    if (range && input) {
      const n = parseNumber(input.value);
      range.value = String(Math.min(Number(range.max), Math.max(Number(range.min), n)));
      const pct = ((Number(range.value) - Number(range.min)) / (Number(range.max) - Number(range.min))) * 100;
      range.style.setProperty('--fill', `${pct}%`);
    }
    for (const chip of root.querySelectorAll<HTMLButtonElement>(`[data-chip-for="${name}"]`)) {
      chip.setAttribute('aria-pressed', String(input ? parseNumber(input.value) === Number(chip.dataset.value) : false));
    }
  }

  function formatMoneyInPlace(input: HTMLInputElement) {
    const caret = input.selectionStart ?? input.value.length;
    const digitsBefore = input.value.slice(0, caret).replace(/\D/g, '').length;
    const digits = input.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    const formatted = digits ? formatIndian(Number(digits)) : '';
    input.value = formatted;
    let seen = 0;
    let pos = 0;
    while (pos < formatted.length && seen < digitsBefore) {
      if (/\d/.test(formatted[pos]!)) seen += 1;
      pos += 1;
    }
    if (document.activeElement === input) input.setSelectionRange(pos, pos);
  }

  function values(): ToolValues {
    const out: ToolValues = {};
    for (const field of fields) {
      const name = field.dataset.field!;
      const kind = field.dataset.kind;
      if (kind === 'choice') {
        out[name] = root.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';
      } else if (kind === 'toggle') {
        out[name] = Boolean(root.querySelector<HTMLInputElement>(`input[name="${name}"]`)?.checked);
      } else if (kind === 'date' || kind === 'select') {
        out[name] = root.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`)?.value ?? '';
      } else {
        const input = fieldInput(root, name);
        out[name] = input ? parseNumber(input.value) : 0;
      }
    }
    return out;
  }

  function set(name: string, value: number | string | boolean) {
    const kind = kindOf(name);
    if (kind === 'choice') {
      const radio = root.querySelector<HTMLInputElement>(`input[name="${name}"][value="${String(value)}"]`);
      if (radio) radio.checked = true;
    } else if (kind === 'toggle') {
      const box = root.querySelector<HTMLInputElement>(`input[name="${name}"]`);
      if (box) box.checked = value === true || value === 'true' || value === '1';
    } else if (kind === 'date' || kind === 'select') {
      const el = root.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`);
      if (el) el.value = String(value);
    } else {
      const input = fieldInput(root, name);
      if (input) {
        const n = typeof value === 'number' ? value : parseNumber(String(value));
        input.value = kind === 'money' ? formatIndian(n) : String(n);
        updateWords(name);
        syncRange(name);
      }
    }
  }

  function writeUrl() {
    clearTimeout(urlTimer);
    urlTimer = setTimeout(() => {
      const params = new URLSearchParams();
      const v = values();
      for (const [k, val] of Object.entries(v)) {
        if (String(val) !== defaults.get(k)) params.set(k, String(val));
      }
      const qs = params.toString();
      history.replaceState(null, '', `${location.pathname}${qs ? `?${qs}` : ''}`);
    }, 400);
  }

  const controller: ToolController = {
    values,
    set,
    out(key, text) {
      for (const el of root.querySelectorAll<HTMLElement>(`[data-out="${key}"]`)) {
        if (el.textContent !== text) {
          el.textContent = text;
          el.classList.remove('is-updated');
          void el.offsetWidth;
          el.classList.add('is-updated');
        }
      }
    },
    bar(key, pct) {
      for (const el of root.querySelectorAll<HTMLElement>(`[data-bar="${key}"]`)) {
        el.style.setProperty('--w', `${Math.max(0, Math.min(100, pct))}%`);
      }
    },
    show(key, visible) {
      for (const el of root.querySelectorAll<HTMLElement>(`[data-show="${key}"]`)) el.hidden = !visible;
    },
    setWhatsApp(summary) {
      const digits = root.dataset.waDigits;
      if (!digits) return;
      const href = `https://wa.me/${digits}?text=${encodeURIComponent(`${summary}\n\n${location.href}`)}`;
      for (const link of document.querySelectorAll<HTMLAnchorElement>('[data-tool-wa]')) link.href = href;
    },
  };

  const run = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      compute(values(), controller);
      writeUrl();
    });
  };

  // Remember defaults, then apply any shared values from the URL.
  for (const [k, v] of Object.entries(values())) defaults.set(k, String(v));
  const params = new URLSearchParams(location.search);
  for (const field of fields) {
    const name = field.dataset.field!;
    const fromUrl = params.get(name);
    if (fromUrl !== null) set(name, field.dataset.kind === 'choice' || field.dataset.kind === 'date' || field.dataset.kind === 'select' ? fromUrl : field.dataset.kind === 'toggle' ? fromUrl : parseNumber(fromUrl));
  }

  for (const field of fields) {
    const name = field.dataset.field!;
    const kind = field.dataset.kind;
    const input = fieldInput(root, name);
    if (input && (kind === 'money' || kind === 'percent' || kind === 'years' || kind === 'number')) {
      updateWords(name);
      syncRange(name);
      input.addEventListener('input', () => {
        if (kind === 'money') formatMoneyInPlace(input);
        else input.value = input.value.replace(/[^\d.]/g, '');
        updateWords(name);
        syncRange(name);
        run();
      });
      input.addEventListener('blur', () => {
        const min = Number(field.dataset.min ?? 0);
        const max = field.dataset.max ? Number(field.dataset.max) : Number.POSITIVE_INFINITY;
        const n = Math.min(max, Math.max(min, parseNumber(input.value)));
        set(name, n);
        run();
      });
    }
    field.addEventListener('change', (e) => {
      if ((e.target as HTMLElement).matches('input[type="radio"], input[type="checkbox"], input[type="date"], select')) run();
    });
  }

  root.addEventListener('input', (e) => {
    const range = (e.target as HTMLElement).closest<HTMLInputElement>('[data-range-for]');
    if (!range) return;
    set(range.dataset.rangeFor!, Number(range.value));
    run();
  });

  root.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const chip = target.closest<HTMLButtonElement>('[data-chip-for]');
    if (chip) {
      set(chip.dataset.chipFor!, Number(chip.dataset.value));
      run();
      return;
    }
    if (target.closest('[data-tool-reset]')) {
      for (const [k, v] of defaults) set(k, kindOf(k) === 'money' || kindOf(k) === 'percent' || kindOf(k) === 'years' || kindOf(k) === 'number' ? Number(v) : v);
      run();
      return;
    }
    const share = target.closest<HTMLButtonElement>('[data-tool-share]');
    if (share) {
      const url = location.href;
      const label = share.querySelector('[data-share-label]');
      const done = (text: string) => {
        if (!label) return;
        const original = label.textContent;
        label.textContent = text;
        setTimeout(() => (label.textContent = original), 1800);
      };
      if (navigator.share) {
        navigator.share({ title: document.title, url }).catch(() => undefined);
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => done('Link copied'), () => done('Copy failed'));
      }
    }
  });

  // Mobile: show a compact result bar until the full result card is on screen.
  const card = root.querySelector('[data-result-card]');
  const bar = root.querySelector<HTMLElement>('[data-mobile-result]');
  if (card && bar && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      bar.classList.toggle('is-hidden', Boolean(entry?.isIntersecting));
    }, { threshold: 0.15 }).observe(card);
    bar.querySelector('button')?.addEventListener('click', () => card.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  compute(values(), controller);
  return controller;
}
