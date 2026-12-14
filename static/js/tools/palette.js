const STORAGE_KEY = "toolshed:palette";
const HARMONIES = {
  analogous: { label: "Analogous", offsets: [0, -30, 30] },
  complementary: { label: "Complementary", offsets: [0, 180] },
  split: { label: "Split-Complementary", offsets: [0, 150, 210] },
  triadic: { label: "Triadic", offsets: [0, 120, 240] },
  tetradic: { label: "Tetradic", offsets: [0, 90, 180, 270] },
  monochromatic: { label: "Monochromatic", offsets: [0] },
};
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const wrapHue = (hue) => ((hue % 360) + 360) % 360;
const esc = (value) =>
  String(value).replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
      char
    ],
  );

function secureInteger(maxExclusive) {
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error("Secure random generation is unavailable in this browser.");
  }
  const range = 0x100000000;
  const limit = range - (range % maxExclusive);
  const words = new Uint32Array(1);
  let value;
  do {
    globalThis.crypto.getRandomValues(words);
    value = words[0];
  } while (value >= limit);
  return value % maxExclusive;
}

const secureBetween = (min, max) => min + secureInteger(max - min + 1);

function hslToRgb({ h, s, l }) {
  h = wrapHue(h) / 360;
  s = clamp(s, 0, 100) / 100;
  l = clamp(l, 0, 100) / 100;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const section = h * 6;
  const x = chroma * (1 - Math.abs((section % 2) - 1));
  const m = l - chroma / 2;
  let rgb;
  if (section < 1) rgb = [chroma, x, 0];
  else if (section < 2) rgb = [x, chroma, 0];
  else if (section < 3) rgb = [0, chroma, x];
  else if (section < 4) rgb = [0, x, chroma];
  else if (section < 5) rgb = [x, 0, chroma];
  else rgb = [chroma, 0, x];
  return rgb.map((channel) => Math.round((channel + m) * 255));
}

function rgbToHsl([red, green, blue]) {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h *= 60;
  }
  return { h: wrapHue(h), s: clamp(s * 100, 0, 100), l: clamp(l * 100, 0, 100) };
}

function rgbToHex(rgb) {
  return `#${rgb.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function parseHex(value) {
  const match = String(value ?? "").trim().match(/^#?([\da-f]{3}|[\da-f]{6})$/i);
  if (!match) return null;
  let digits = match[1];
  if (digits.length === 3) digits = [...digits].map((digit) => digit + digit).join("");
  const rgb = [0, 2, 4].map((offset) => Number.parseInt(digits.slice(offset, offset + 2), 16));
  return { rgb, hex: rgbToHex(rgb), hsl: rgbToHsl(rgb) };
}

function colorFromHsl(hsl) {
  const rgb = hslToRgb({ h: wrapHue(hsl.h), s: clamp(hsl.s, 0, 100), l: clamp(hsl.l, 0, 100) });
  return { hex: rgbToHex(rgb), rgb, hsl: rgbToHsl(rgb) };
}

function relativeLuminance(rgb) {
  const linear = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(rgb, against) {
  const first = relativeLuminance(rgb);
  const second = relativeLuminance(against);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function safeFilename(name) {
  const safe = String(name || "palette")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return safe || "palette";
}

function readSaved() {
  try {
    const value = globalThis.sessionStorage?.getItem(STORAGE_KEY);
    if (!value) return null;
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeSaved(state) {
  try {
    globalThis.sessionStorage?.setItem(
      STORAGE_KEY,
      JSON.stringify({
        name: state.name,
        count: state.count,
        base: state.baseText,
        harmony: state.harmony,
        format: state.format,
        colors: state.colors.map(({ hex, locked }) => ({ hex, locked: Boolean(locked) })),
      }),
    );
  } catch {
    // Storage may be unavailable in privacy-restricted browser contexts.
  }
}

function downloadCss(filename, content, root) {
  const blob = new Blob([content], { type: "text/css;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  (root || document.body).append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function mountPalette(el, ctx) {
  if (!el || typeof el.querySelector !== "function") return;

  const pending = mountPalette.pendingTimers.get(el);
  if (pending) {
    clearTimeout(pending.id);
    writeSaved(pending.snapshot);
  }
  mountPalette.pendingTimers.delete(el);

  const saved = readSaved();
  const savedCount = Number(saved?.count);
  const state = {
    name: typeof saved?.name === "string" ? saved.name.slice(0, 64) : "My palette",
    count: Number.isInteger(savedCount) ? clamp(savedCount, 3, 12) : 5,
    baseText: typeof saved?.base === "string" ? saved.base.slice(0, 24) : "",
    harmony: Object.hasOwn(HARMONIES, saved?.harmony) ? saved.harmony : "analogous",
    format: ["css", "hex", "scss"].includes(saved?.format) ? saved.format : "css",
    colors: [],
  };
  const base = parseHex(state.baseText);
  const savedColors = Array.isArray(saved?.colors)
    ? saved.colors.slice(0, state.count).map((entry) => {
        const parsed = parseHex(entry?.hex);
        return parsed ? { ...parsed, locked: Boolean(entry?.locked) } : null;
      })
    : [];
  state.colors = savedColors.filter(Boolean);
  while (state.colors.length < state.count) state.colors.push({ hex: "#FFFFFF", rgb: [255, 255, 255], hsl: { h: 0, s: 0, l: 100 }, locked: false });
  if (base) state.colors[0] = { ...base, locked: Boolean(state.colors[0]?.locked) };

  el.innerHTML = `
    <style class="palette-styles">
      .palette-tool { min-width: 0; }
      .palette-controls { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 12px; }
      .palette-controls .field-label { display: flex; flex-direction: column; align-items: stretch; gap: 5px; margin: 0; }
      .palette-controls .field-label > span { display: flex; justify-content: space-between; gap: 6px; }
      .palette-controls .select, .palette-controls .text-input { min-width: 0; }
      .palette-toolbar { align-items: center; }
      .palette-toolbar .select { width: auto; min-width: 150px; }
      .palette-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 12px 0; }
      .palette-card { position: relative; min-width: 0; overflow: visible; border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--raised); }
      .palette-chip { display: block; width: 100%; height: 76px; border: 0; border-radius: calc(var(--radius-md) - 1px) calc(var(--radius-md) - 1px) 0 0; cursor: copy; }
      .palette-card-body { display: flex; align-items: center; justify-content: space-between; gap: 5px; padding: 7px; }
      .palette-hex { overflow: hidden; color: var(--ink); font: 600 12px ui-monospace, SFMono-Regular, Menlo, monospace; text-overflow: ellipsis; white-space: nowrap; }
      .palette-lock { flex: none; padding: 3px 6px; font-size: 11px; }
      .palette-detail { position: absolute; z-index: 2; right: 5px; bottom: 44px; left: 5px; display: none; padding: 7px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--raised); color: var(--ink); box-shadow: var(--shadow); font: 10px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; overflow-wrap: anywhere; }
      .palette-card:hover .palette-detail, .palette-chip:focus-visible ~ .palette-detail, .palette-card:focus-within .palette-detail { display: block; }
      .palette-contrast { padding: 0 7px 7px; color: var(--muted); font-size: 10px; line-height: 1.5; }
      .palette-contrast strong { color: var(--ink); }
      .palette-hint { margin: 5px 0 9px; color: var(--muted); font-size: 12px; line-height: 1.45; }
      .palette-output { min-height: 150px; height: 190px; resize: vertical; }
      .palette-status { min-height: 18px; }
      .palette-output-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 14px; }
      .palette-output-heading .field-label { margin: 0; }
      .palette-fixed { color: var(--muted); font-size: 10px; }
      @media (min-width: 481px) { .palette-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
      @media (min-width: 641px) { .palette-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
      @media (max-width: 380px) { .palette-controls { grid-template-columns: 1fr; } }
    </style>
    <div class="palette-tool">
      <div class="tool-intro"><h2>Build a color palette</h2><p>Generate secure random colors or explore a harmony from a base HEX color.</p></div>
      <div class="palette-controls">
        <label class="field-label"><span>Palette name</span><input class="text-input palette-name" type="text" maxlength="64" autocomplete="off" aria-label="Palette name"></label>
        <label class="field-label"><span>Color count</span><select class="select palette-count" aria-label="Color count">${Array.from({ length: 10 }, (_, index) => `<option value="${index + 3}">${index + 3} colors</option>`).join("")}</select></label>
        <label class="field-label"><span>Base HEX <small>(optional)</small></span><input class="text-input palette-base" type="text" maxlength="24" placeholder="#7C3AED" spellcheck="false" autocomplete="off" aria-label="Optional base HEX color"></label>
        <label class="field-label"><span>Harmony</span><select class="select palette-harmony" aria-label="Color harmony">${Object.entries(HARMONIES).map(([key, value]) => `<option value="${key}">${value.label}</option>`).join("")}</select></label>
      </div>
      <div class="button-row palette-toolbar">
        <button class="btn palette-randomize" type="button">Randomize unlocked</button>
        <button class="btn secondary palette-lock-all" type="button">Lock all</button>
        <button class="btn secondary palette-unlock-all" type="button">Unlock all</button>
      </div>
      <div class="status palette-status" role="status" aria-live="polite"></div>
      <div class="palette-hint" aria-live="polite"></div>
      <div class="palette-grid" aria-label="Palette color swatches"></div>
      <div class="palette-output-heading"><label class="field-label" for="palette-export-output">Export</label><select class="select palette-format" aria-label="Export format"><option value="css">CSS custom properties</option><option value="hex">Plain HEX list</option><option value="scss">SCSS variables</option></select></div>
      <textarea class="textarea palette-output" id="palette-export-output" readonly aria-label="Generated palette output" spellcheck="false"></textarea>
      <div class="button-row"><button class="btn secondary palette-copy" type="button">Copy output</button><button class="btn secondary palette-download" type="button">Download .css</button></div>
    </div>`;

  const nameInput = el.querySelector(".palette-name");
  const countInput = el.querySelector(".palette-count");
  const baseInput = el.querySelector(".palette-base");
  const harmonyInput = el.querySelector(".palette-harmony");
  const formatInput = el.querySelector(".palette-format");
  const grid = el.querySelector(".palette-grid");
  const output = el.querySelector(".palette-output");
  const status = el.querySelector(".palette-status");
  const hint = el.querySelector(".palette-hint");
  nameInput.value = state.name;
  countInput.value = String(state.count);
  baseInput.value = state.baseText;
  harmonyInput.value = state.harmony;
  formatInput.value = state.format;

  const baseColor = () => parseHex(baseInput.value);
  const baseIsFixed = (index) => index === 0 && Boolean(baseColor());
  const usedColors = (skipIndex = -1) => new Set(state.colors.flatMap((color, index) => index === skipIndex ? [] : [color.hex]));

  function uniqueColor(factory, used) {
    let candidate;
    for (let attempt = 0; attempt < 32; attempt += 1) {
      candidate = factory();
      if (!used.has(candidate.hex)) return candidate;
    }
    const origin = candidate?.hsl ?? { h: 0, s: 70, l: 50 };
    for (let step = 1; step <= 360; step += 1) {
      const alternative = colorFromHsl({ ...origin, h: origin.h + step });
      if (!used.has(alternative.hex)) return alternative;
    }
    for (let step = 1; step <= 360; step += 1) {
      const alternative = colorFromHsl({ h: origin.h, s: clamp(origin.s + (step % 2 ? step : -step), 0, 100), l: clamp(origin.l + step / 10, 0, 100) });
      if (!used.has(alternative.hex)) return alternative;
    }
    return candidate;
  }

  function randomColor() {
    return colorFromHsl({ h: secureBetween(0, 359), s: secureBetween(48, 90), l: secureBetween(34, 72) });
  }

  function harmonyColor(index, baseParsed, harmonyKey) {
    const definition = HARMONIES[harmonyKey] || HARMONIES.analogous;
    const seed = definition.offsets;
    if (index < seed.length) {
      const hue = baseParsed.hsl.h + seed[index];
      return colorFromHsl({
        h: hue + secureBetween(-5, 5),
        s: clamp(baseParsed.hsl.s + secureBetween(-9, 9), 0, 100),
        l: clamp(baseParsed.hsl.l + secureBetween(-10, 10), 0, 100),
      });
    }
    const extraIndex = index - seed.length;
    const spread = Math.max(1, state.count - seed.length);
    const direction = extraIndex % 2 === 0 ? 1 : -1;
    const step = Math.ceil((extraIndex + 1) / 2);
    const targetL = clamp(baseParsed.hsl.l + direction * step * (52 / (spread + 1)), 8, 94);
    return colorFromHsl({
      h: baseParsed.hsl.h + secureBetween(-3, 3),
      s: clamp(baseParsed.hsl.s + secureBetween(-6, 6), 0, 100),
      l: clamp(targetL + secureBetween(-4, 4), 5, 96),
    });
  }

  function generateEntry(index, used, parsedBase = baseColor()) {
    const factory = parsedBase
      ? () => harmonyColor(index, parsedBase, harmonyInput.value)
      : randomColor;
    return { ...uniqueColor(factory, used), locked: false };
  }

  function regenerateUnlocked({ includeFirst = true } = {}) {
    const parsedBase = baseColor();
    const used = new Set();
    state.colors = state.colors.slice(0, state.count);
    while (state.colors.length < state.count) {
      state.colors.push({ hex: "#FFFFFF", rgb: [255, 255, 255], hsl: { h: 0, s: 0, l: 100 }, locked: false });
    }
    if (parsedBase) {
      state.colors[0] = { ...parsedBase, locked: Boolean(state.colors[0]?.locked) };
      used.add(parsedBase.hex);
    }
    for (let index = 0; index < state.count; index += 1) {
      const current = state.colors[index];
      if (baseIsFixed(index) || current.locked || (!includeFirst && index === 0)) {
        used.add(current.hex);
        continue;
      }
      state.colors[index] = generateEntry(index, used, parsedBase);
      used.add(state.colors[index].hex);
    }
  }

  function initialFill() {
    const parsedBase = baseColor();
    if (parsedBase) state.colors[0] = { ...parsedBase, locked: false };
    const used = new Set(state.colors.slice(0, parsedBase ? 1 : 0).map((color) => color.hex));
    for (let index = parsedBase ? 1 : 0; index < state.count; index += 1) {
      if (savedColors[index]) {
        const savedColor = savedColors[index];
        if (!used.has(savedColor.hex)) {
          state.colors[index] = savedColor;
          used.add(savedColor.hex);
          continue;
        }
      }
      state.colors[index] = generateEntry(index, used, parsedBase);
      used.add(state.colors[index].hex);
    }
  }

  function setStatus(message, kind = "") {
    status.textContent = message;
    status.className = `status palette-status${kind ? ` ${kind}` : ""}`;
  }

  function exportText() {
    const colors = state.colors.slice(0, state.count);
    const name = state.name.trim() || "My palette";
    const commentName = name.replace(/[\r\n\u0000-\u001f]/g, " ").replaceAll("*/", "* /");
    const harmony = baseColor() ? HARMONIES[harmonyInput.value]?.label ?? "Analogous" : "None";
    const baseLabel = baseColor()?.hex ?? "None";
    if (formatInput.value === "hex") return colors.map((color) => color.hex).join("\n");
    if (formatInput.value === "scss") {
      const header = `// ${commentName} | Base: ${baseLabel} | Harmony: ${harmony} | Count: ${colors.length}`;
      const slug = safeFilename(name).replace(/-/g, "_");
      return [header, ...colors.map((color, index) => `$${slug}-color-${index + 1}: ${color.hex};`)].join("\n");
    }
    const header = `/* Palette: ${commentName} | Base: ${baseLabel} | Harmony: ${harmony} | Count: ${colors.length} */`;
    const slug = safeFilename(name);
    return [header, ":root {", ...colors.map((color, index) => `  --${slug}-color-${index + 1}: ${color.hex};`), "}"].join("\n");
  }

  function render() {
    const parsedBase = baseColor();
    harmonyInput.disabled = !parsedBase;
    if (!parsedBase) harmonyInput.title = "Enter a valid HEX base color to enable harmony";
    else harmonyInput.removeAttribute("title");

    const harmony = HARMONIES[harmonyInput.value] || HARMONIES.analogous;
    const extras = parsedBase ? Math.max(0, state.count - harmony.offsets.length) : 0;
    hint.textContent = parsedBase
      ? extras > 0
        ? `${extras} extra color${extras === 1 ? " is" : "s are"} added as tints and shades beyond the ${harmony.label.toLowerCase()} harmony.`
        : `Using ${harmony.label.toLowerCase()} harmony from ${parsedBase.hex}.`
      : "Enter a base HEX color to enable harmony; otherwise, each unlocked swatch is generated randomly.";

    grid.innerHTML = state.colors.slice(0, state.count).map((color, index) => {
      const rgbText = `RGB(${color.rgb.join(", ")})`;
      const hslText = `HSL(${Math.round(color.hsl.h)}°, ${Math.round(color.hsl.s)}%, ${Math.round(color.hsl.l)}%)`;
      const whiteRatio = contrastRatio(color.rgb, [255, 255, 255]);
      const blackRatio = contrastRatio(color.rgb, [0, 0, 0]);
      const level = (ratio) => ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : "—";
      const fixed = baseIsFixed(index);
      const lockLabel = fixed ? "Base" : color.locked ? "Unlock" : "Lock";
      const lockTitle = fixed ? "Base swatch is fixed" : color.locked ? "Unlock this swatch" : "Lock this swatch";
      return `<article class="palette-card" aria-label="Color ${index + 1}: ${color.hex}">
        <button class="palette-chip" type="button" data-copy-index="${index}" style="background-color:${color.hex}" aria-label="Copy ${color.hex}"></button>
        <div class="palette-detail" aria-hidden="true">${esc(rgbText)}<br>${esc(hslText)}</div>
        <div class="palette-card-body"><code class="palette-hex">${color.hex}</code><button class="copy-btn palette-lock" type="button" data-lock-index="${index}" ${fixed ? "disabled aria-disabled=\"true\"" : "aria-pressed=\"" + String(color.locked) + "\""} title="${lockTitle}" aria-label="${lockTitle}">${lockLabel}</button></div>
        <div class="palette-contrast"><strong>Contrast</strong> · white ${whiteRatio.toFixed(2)}:1 (${level(whiteRatio)})<br>black ${blackRatio.toFixed(2)}:1 (${level(blackRatio)})</div>
      </article>`;
    }).join("");

    output.value = exportText();
    el.querySelector(".palette-lock-all").disabled = state.colors.every((color, index) => color.locked || baseIsFixed(index));
    el.querySelector(".palette-unlock-all").disabled = state.colors.every((color, index) => !color.locked || baseIsFixed(index));
  }

  function persistSoon() {
    const previous = mountPalette.pendingTimers.get(el);
    if (previous) clearTimeout(previous.id);
    const snapshot = { ...state, baseText: baseInput.value, harmony: harmonyInput.value, format: formatInput.value };
    const timer = setTimeout(() => {
      writeSaved(snapshot);
      mountPalette.pendingTimers.delete(el);
    }, 500);
    mountPalette.pendingTimers.set(el, { id: timer, snapshot });
  }

  function updateAndPersist() {
    render();
    persistSoon();
  }

  initialFill();
  render();

  nameInput.addEventListener("input", () => {
    state.name = nameInput.value.slice(0, 64);
    render();
    persistSoon();
  });

  countInput.addEventListener("change", () => {
    state.count = clamp(Number.parseInt(countInput.value, 10) || 5, 3, 12);
    countInput.value = String(state.count);
    try {
      regenerateUnlocked();
      setStatus("");
    } catch (error) {
      setStatus(error.message, "bad");
    }
    updateAndPersist();
  });

  baseInput.addEventListener("input", () => {
    const parsed = baseColor();
    if (baseInput.value.trim() && !parsed) {
      harmonyInput.disabled = true;
      setStatus("Enter a 3- or 6-digit HEX color, such as #7C3AED.", "bad");
      render();
      persistSoon();
      return;
    }
    try {
      if (parsed) {
        state.colors[0] = { ...parsed, locked: Boolean(state.colors[0]?.locked) };
        regenerateUnlocked();
      } else {
        regenerateUnlocked();
      }
      setStatus("");
    } catch (error) {
      setStatus(error.message, "bad");
    }
    updateAndPersist();
  });

  harmonyInput.addEventListener("change", () => {
    if (!baseColor()) return;
    try {
      regenerateUnlocked();
      setStatus("");
    } catch (error) {
      setStatus(error.message, "bad");
    }
    updateAndPersist();
  });

  formatInput.addEventListener("change", () => {
    state.format = formatInput.value;
    updateAndPersist();
  });

  el.querySelector(".palette-randomize").addEventListener("click", () => {
    try {
      regenerateUnlocked();
      setStatus("Unlocked colors randomized securely.", "good");
      updateAndPersist();
    } catch (error) {
      setStatus(error.message, "bad");
    }
  });

  el.querySelector(".palette-lock-all").addEventListener("click", () => {
    state.colors.forEach((color) => { color.locked = true; });
    render();
    persistSoon();
  });

  el.querySelector(".palette-unlock-all").addEventListener("click", () => {
    state.colors.forEach((color) => { color.locked = false; });
    render();
    persistSoon();
  });

  grid.addEventListener("click", (event) => {
    const copyButton = event.target.closest("[data-copy-index]");
    if (copyButton && grid.contains(copyButton)) {
      const color = state.colors[Number(copyButton.dataset.copyIndex)];
      if (color) ctx.copy(color.hex);
      return;
    }
    const lockButton = event.target.closest("[data-lock-index]");
    if (lockButton && grid.contains(lockButton)) {
      const index = Number(lockButton.dataset.lockIndex);
      if (!Number.isInteger(index) || !state.colors[index] || baseIsFixed(index)) return;
      state.colors[index].locked = !state.colors[index].locked;
      render();
      persistSoon();
    }
  });

  el.querySelector(".palette-copy").addEventListener("click", () => ctx.copy(output.value));
  el.querySelector(".palette-download").addEventListener("click", () => {
    downloadCss(`${safeFilename(nameInput.value)}.css`, output.value, el);
    if (typeof ctx.toast === "function") ctx.toast("Palette downloaded.");
  });

  if (state.colors.length !== savedColors.filter(Boolean).length || !saved) persistSoon();
}

mountPalette.pendingTimers = new WeakMap();
