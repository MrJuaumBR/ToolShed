/* ============================================================================
   PRELUDE — helpers + all other tools (restored)
   ============================================================================ */

const esc = (v = "") =>
  String(v).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

function mountJSON(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Make JSON readable</h2><p>Validate, format, or minify JSON entirely in your browser.</p></div><div class="tool-grid"><div><label class="field-label">Input</label><textarea class="textarea input" placeholder='{"hello":"world"}'></textarea></div><div class="output-box"><label class="field-label">Output</label><textarea class="textarea output" readonly></textarea><button class="copy-btn copy">Copy</button></div></div><div class="button-row"><button class="btn format">Format</button><button class="btn secondary minify">Minify</button><button class="btn secondary example">Load example</button></div><div class="status"></div>`;
  const input = el.querySelector(".input"),
    out = el.querySelector(".output"),
    status = el.querySelector(".status");
  const saved = sessionStorage.getItem("toolshed:json");
  if (saved) input.value = saved;
  const run = (mode = "format") => {
    sessionStorage.setItem("toolshed:json", input.value);
    if (!input.value.trim()) {
      out.value = "";
      status.textContent = "";
      return;
    }
    try {
      const val = JSON.parse(input.value);
      out.value =
        mode === "minify" ? JSON.stringify(val) : JSON.stringify(val, null, 2);
      status.className = "status good";
      status.textContent = "Valid JSON";
    } catch (e) {
      out.value = "";
      status.className = "status bad";
      status.textContent = "Invalid JSON: " + e.message;
    }
  };
  input.oninput = () => run();
  el.querySelector(".format").onclick = () => run();
  el.querySelector(".minify").onclick = () => run("minify");
  el.querySelector(".example").onclick = () => {
    input.value =
      '{"project":"Toolshed","private":true,"tools":["json","base64","uuid"]}';
    run();
  };
  el.querySelector(".copy").onclick = () => ctx.copy(out.value);
}

function mountBase64(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Encode text safely</h2><p>Unicode-aware Base64 conversion, with no uploads.</p></div><label class="field-label">Input</label><textarea class="textarea input" placeholder="Paste text here..."></textarea><div class="button-row"><button class="btn encode">Encode</button><button class="btn secondary decode">Decode</button><button class="btn secondary copy">Copy output</button></div><label class="field-label">Output</label><textarea class="textarea output" readonly></textarea><div class="status"></div>`;
  const input = el.querySelector(".input"),
    out = el.querySelector(".output"),
    status = el.querySelector(".status");
  const convert = (decode) => {
    try {
      if (decode) {
        const bytes = Uint8Array.from(atob(input.value.trim()), (c) =>
          c.charCodeAt(0),
        );
        out.value = new TextDecoder().decode(bytes);
      } else {
        out.value = btoa(
          String.fromCharCode(...new TextEncoder().encode(input.value)),
        );
      }
      status.className = "status good";
      status.textContent = "Done";
    } catch (e) {
      status.className = "status bad";
      status.textContent = "Invalid Base64 input";
    }
  };
  input.oninput = () => convert(false);
  el.querySelector(".encode").onclick = () => convert(false);
  el.querySelector(".decode").onclick = () => convert(true);
  el.querySelector(".copy").onclick = () => ctx.copy(out.value);
}

function mountUUID(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Generate unique IDs</h2><p>Cryptographically random UUID v4 values.</p></div><div class="button-row"><button class="btn generate">Generate UUID</button><button class="btn secondary copy-all">Copy all</button></div><div class="uuid-list"></div>`;
  const list = el.querySelector(".uuid-list");
  const make = () =>
    crypto.randomUUID
      ? crypto.randomUUID()
      : [1e7] + -1e3 + -4e3 + -8e3 + -1e11;
  const add = () => {
    const value = make();
    const row = document.createElement("div");
    row.className = "uuid-row";
    row.innerHTML = `<code>${value}</code><button class="copy-btn">Copy</button>`;
    row.querySelector("button").onclick = () => ctx.copy(value);
    list.prepend(row);
  };
  el.querySelector(".generate").onclick = add;
  el.querySelector(".copy-all").onclick = () =>
    ctx.copy(
      [...list.querySelectorAll("code")].map((x) => x.textContent).join("\n"),
    );
  add();
}

function secureChar(chars) {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return chars[a[0] % chars.length];
}

function mountPassword(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Create a strong password</h2><p>Generated locally and never stored.</p></div><div class="range-row"><label>Length <strong class="length">24</strong></label><input type="range" min="8" max="64" value="24"></div><div class="check-row"><label><input type="checkbox" checked data-set="lower"> lowercase</label><label><input type="checkbox" checked data-set="upper"> uppercase</label><label><input type="checkbox" checked data-set="digits"> digits</label><label><input type="checkbox" checked data-set="symbols"> symbols</label></div><div class="output-box"><input class="text-input password" readonly><button class="copy-btn copy">Copy</button></div><div class="button-row"><button class="btn generate">Generate</button></div><div class="status strength"></div>`;
  const sets = {
    lower: "abcdefghijklmnopqrstuvwxyz",
    upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    digits: "0123456789",
    symbols: "!@#$%^&*()-_=+",
  };
  const range = el.querySelector("input[type=range]"),
    pwd = el.querySelector(".password"),
    len = el.querySelector(".length"),
    strength = el.querySelector(".strength");
  function gen() {
    len.textContent = range.value;
    let chars = "";
    el.querySelectorAll("[data-set]:checked").forEach(
      (x) => (chars += sets[x.dataset.set]),
    );
    let value = "";
    for (let i = 0; i < +range.value; i++) value += secureChar(chars);
    pwd.value = value;
    strength.textContent = `Estimated strength: ${Math.round(Math.log2(chars.length) * +range.value)} bits`;
    strength.className = "status strength good";
  }
  range.oninput = gen;
  el.querySelectorAll("[data-set]").forEach((x) => (x.onchange = gen));
  el.querySelector(".generate").onclick = gen;
  el.querySelector(".copy").onclick = () => ctx.copy(pwd.value);
  gen();
}

function mountWord(el) {
  el.innerHTML = `<div class="tool-intro"><h2>Count your words</h2><p>Live stats for copy, drafts, and notes.</p></div><textarea class="textarea input" placeholder="Start typing..."></textarea><div class="metric-grid"><div class="metric"><strong class="words">0</strong><span>words</span></div><div class="metric"><strong class="chars">0</strong><span>characters</span></div><div class="metric"><strong class="lines">0</strong><span>lines</span></div><div class="metric"><strong class="reading">0 min</strong><span>reading time</span></div></div>`;
  const i = el.querySelector(".input");
  const update = () => {
    const text = i.value.trim();
    el.querySelector(".words").textContent = text
      ? text.split(/\s+/u).length
      : 0;
    el.querySelector(".chars").textContent = i.value.length;
    el.querySelector(".lines").textContent = i.value
      ? i.value.split("\n").length
      : 0;
    el.querySelector(".reading").textContent =
      Math.max(1, Math.ceil((text ? text.split(/\s+/u).length : 0) / 200)) +
      " min";
  };
  i.oninput = update;
}

function mountHash(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Fingerprint text</h2><p>Compare SHA digests using the Web Crypto API.</p></div><textarea class="textarea input" placeholder="Text to hash..."></textarea><div class="hash-results"></div>`;
  const i = el.querySelector(".input"),
    r = el.querySelector(".hash-results");
  const run = async () => {
    r.innerHTML = "";
    for (const alg of ["SHA-1", "SHA-256", "SHA-384", "SHA-512"]) {
      const buf = await crypto.subtle.digest(
        alg,
        new TextEncoder().encode(i.value),
      );
      const hex = [...new Uint8Array(buf)]
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      const row = document.createElement("div");
      row.className = "hash-row";
      row.innerHTML = `<div class="hash-title"><span>${alg}</span><button class="copy-btn">Copy</button></div><code>${hex}</code>`;
      row.querySelector("button").onclick = () => ctx.copy(hex);
      r.append(row);
    }
  };
  i.oninput = run;
  run();
}

function mountCase(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Shape your text</h2><p>Convert one phrase into common naming conventions.</p></div><textarea class="textarea input" placeholder="my variable name"></textarea><div class="hash-results"></div>`;
  const i = el.querySelector(".input"),
    r = el.querySelector(".hash-results");
  const run = () => {
    const words = i.value
      .trim()
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .split(/[\s_.-]+/)
      .filter(Boolean);
    const lower = words.map((w) => w.toLowerCase());
    const rows = [
      ["UPPERCASE", lower.join(" ").toUpperCase()],
      ["lowercase", lower.join(" ")],
      [
        "Title Case",
        lower.map((w) => w[0]?.toUpperCase() + w.slice(1)).join(" "),
      ],
      [
        "camelCase",
        lower[0] +
          lower
            .slice(1)
            .map((w) => w[0]?.toUpperCase() + w.slice(1))
            .join(""),
      ],
      ["snake_case", lower.join("_")],
      ["kebab-case", lower.join("-")],
    ];
    r.innerHTML = rows
      .map(
        ([n, v]) =>
          `<div class="hash-row"><div class="hash-title"><span>${n}</span><button class="copy-btn" data-v="${esc(v)}">Copy</button></div><code>${esc(v)}</code></div>`,
      )
      .join("");
    r.querySelectorAll("[data-v]").forEach(
      (b) => (b.onclick = () => ctx.copy(b.dataset.v)),
    );
  };
  i.oninput = run;
  run();
}

function mountTimestamp(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Convert time</h2><p>Translate Unix seconds and readable dates.</p></div><div class="button-row"><button class="btn now">Use current time</button></div><input class="text-input input" placeholder="Unix timestamp or ISO date"><div class="output-box"><textarea class="textarea output" readonly></textarea><button class="copy-btn copy">Copy</button></div>`;
  const i = el.querySelector(".input"),
    o = el.querySelector(".output");
  const run = () => {
    const raw = i.value.trim();
    const date = /^\d+$/.test(raw)
      ? new Date(raw.length >= 13 ? +raw : +raw * 1000)
      : new Date(raw);
    o.value = isNaN(date)
      ? "Unable to parse date"
      : `ISO: ${date.toISOString()}\nLocal: ${date.toLocaleString()}\nSeconds: ${Math.floor(date.getTime() / 1000)}\nMilliseconds: ${date.getTime()}`;
  };
  i.oninput = run;
  el.querySelector(".now").onclick = () => {
    i.value = Date.now().toString();
    run();
  };
  el.querySelector(".copy").onclick = () => ctx.copy(o.value);
  i.value = Math.floor(Date.now() / 1000);
  run();
}

function mountColor(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Explore a color</h2><p>HEX, RGB, HSL and HSV with custom output templates.</p></div><input type="color" class="color" value="#f97316" style="width:100%;height:90px;border:0;background:transparent"><input class="text-input source" value="#f97316" placeholder="#f97316, rgb(...), hsl(...) or hsv(...)"/><div class="button-row"><select class="select format"><option value="rgb">RGB</option><option value="hsl">HSL</option><option value="hsv">HSV</option><option value="hex">HEX</option></select><input class="text-input template" value="rgb(RR, GG, BB)" placeholder="rgb(RR, GG, BB)"/><button class="btn copy-format">Copy format</button></div><div class="hash-results values"></div><div class="status"></div>`;
  const c = el.querySelector(".color"),
    src = el.querySelector(".source"),
    template = el.querySelector(".template"),
    format = el.querySelector(".format"),
    values = el.querySelector(".values"),
    status = el.querySelector(".status");
  let color = { r: 249, g: 115, b: 22 };
  const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
  const rgbToHsl = ({ r, g, b }) => {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b),
      min = Math.min(r, g, b),
      d = max - min;
    let h = 0,
      s = 0,
      l = (max + min) / 2;
    if (d) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      h =
        max === r
          ? (g - b) / d + (g < b ? 6 : 0)
          : max === g
            ? (b - r) / d + 2
            : (r - g) / d + 4;
      h /= 6;
    }
    return { h: h * 360, s: s * 100, l: l * 100 };
  };
  const rgbToHsv = ({ r, g, b }) => {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b),
      d = max - Math.min(r, g, b),
      s = max ? d / max : 0;
    let h = 0;
    if (d) {
      h =
        max === r
          ? (g - b) / d + (g < b ? 6 : 0)
          : max === g
            ? (b - r) / d + 2
            : (r - g) / d + 4;
      h *= 60;
    }
    return { h, s: s * 100, v: max * 100 };
  };
  const parse = (raw) => {
    let x = raw.trim().toLowerCase(),
      m = x.match(/^#?([\da-f]{3}|[\da-f]{6})$/i);
    if (m) {
      let n =
        m[1].length === 3
          ? m[1]
              .split("")
              .map((v) => v + v)
              .join("")
          : m[1];
      return {
        r: parseInt(n.slice(0, 2), 16),
        g: parseInt(n.slice(2, 4), 16),
        b: parseInt(n.slice(4), 16),
      };
    }
    m = x.match(/^rgba?\(([^)]+)\)$/);
    if (m) {
      const p = m[1]
        .replace(/\//g, " ")
        .split(/[ ,]+/)
        .filter(Boolean)
        .slice(0, 3)
        .map((v) => (v.endsWith("%") ? +v.slice(0, -1) * 2.55 : +v));
      return {
        r: clamp(p[0], 0, 255),
        g: clamp(p[1], 0, 255),
        b: clamp(p[2], 0, 255),
      };
    }
    m = x.match(/^hsl\(([^)]+)\)$/);
    if (m) {
      const p = m[1].replace(/\//g, " ").split(/[ ,]+/).filter(Boolean),
        h = ((+p[0] % 360) + 360) % 360,
        s = clamp(parseFloat(p[1]), 0, 100) / 100,
        l = clamp(parseFloat(p[2]), 0, 100) / 100,
        C = (1 - Math.abs(2 * l - 1)) * s,
        X = C * (1 - Math.abs(((h / 60) % 2) - 1)),
        M = l - C / 2,
        A =
          h < 60
            ? [C, X, 0]
            : h < 120
              ? [X, C, 0]
              : h < 180
                ? [0, C, X]
                : h < 240
                  ? [0, X, C]
                  : h < 300
                    ? [X, 0, C]
                    : [C, 0, X];
      return { r: (A[0] + M) * 255, g: (A[1] + M) * 255, b: (A[2] + M) * 255 };
    }
    m = x.match(/^hsv\(([^)]+)\)$/);
    if (m) {
      const p = m[1].replace(/\//g, " ").split(/[ ,]+/).filter(Boolean),
        h = ((+p[0] % 360) + 360) % 360,
        s = clamp(parseFloat(p[1]), 0, 100) / 100,
        v = clamp(parseFloat(p[2]), 0, 100) / 100,
        C = v * s,
        X = C * (1 - Math.abs(((h / 60) % 2) - 1)),
        M = v - C,
        A =
          h < 60
            ? [C, X, 0]
            : h < 120
              ? [X, C, 0]
              : h < 180
                ? [0, C, X]
                : h < 240
                  ? [0, X, C]
                  : h < 300
                    ? [X, 0, C]
                    : [C, 0, X];
      return { r: (A[0] + M) * 255, g: (A[1] + M) * 255, b: (A[2] + M) * 255 };
    }
    return null;
  };
  const formats = () => {
    const h = rgbToHsl(color),
      v = rgbToHsv(color),
      hex =
        "#" +
        [color.r, color.g, color.b]
          .map((n) => Math.round(n).toString(16).padStart(2, "0"))
          .join("");
    return {
      hex,
      rgb: `rgb(${Math.round(color.r)}, ${Math.round(color.g)}, ${Math.round(color.b)})`,
      hsl: `hsl(${Math.round(h.h)}°, ${Math.round(h.s)}%, ${Math.round(h.l)}%)`,
      hsv: `hsv(${Math.round(v.h)}°, ${Math.round(v.s)}%, ${Math.round(v.v)}%)`,
    };
  };
  const render = () => {
    const f = formats();
    values.innerHTML = Object.entries(f)
      .map(
        ([k, val]) =>
          `<div class="hash-row"><div class="hash-title"><span>${k.toUpperCase()}</span><button class="copy-btn" data-value="${esc(val)}">Copy</button></div><code>${esc(val)}</code></div>`,
      )
      .join("");
    values
      .querySelectorAll("[data-value]")
      .forEach((b) => (b.onclick = () => ctx.copy(b.dataset.value)));
    const h = rgbToHsl(color);
    const out = template.value
      .replaceAll("RR", String(Math.round(color.r)))
      .replaceAll("GG", String(Math.round(color.g)))
      .replaceAll("BB", String(Math.round(color.b)))
      .replaceAll("R%", Math.round((color.r / 255) * 100) + "%")
      .replaceAll("G%", Math.round((color.g / 255) * 100) + "%")
      .replaceAll("B%", Math.round((color.b / 255) * 100) + "%")
      .replaceAll("HH", String(Math.round(h.h)))
      .replaceAll("SS", Math.round(h.s) + "%")
      .replaceAll("LL", Math.round(h.l) + "%");
    status.textContent = `Custom ${format.value.toUpperCase()}: ${out}`;
  };
  const run = () => {
    const parsed = parse(src.value);
    if (!parsed) {
      status.className = "status bad";
      status.textContent = "Use HEX, rgb(), hsl() or hsv()";
      return;
    }
    color = parsed;
    c.value = formats().hex;
    status.className = "status";
    render();
  };
  c.oninput = () => {
    src.value = c.value;
    run();
  };
  src.oninput = run;
  template.oninput = render;
  format.onchange = render;
  el.querySelector(".copy-format").onclick = () =>
    ctx.copy(status.textContent.replace(/^Custom [^:]+: /, ""));
  run();
}

function downloadText(name, text, type = "text/plain") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function mountCSV(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Move tabular data between formats</h2><p>Convert CSV with quoted commas and newlines into JSON arrays, or turn JSON records back into CSV.</p></div><div class="tool-grid"><div><label class="field-label">Input</label><textarea class="textarea input" placeholder="name,score\nAlex,42\nSam,37"></textarea></div><div class="output-box"><label class="field-label">Output</label><textarea class="textarea output" readonly></textarea><button class="copy-btn copy">Copy</button></div></div><div class="button-row"><button class="btn csv-to-json">CSV → JSON</button><button class="btn secondary json-to-csv">JSON → CSV</button><button class="btn secondary example">Load example</button><button class="btn secondary download">Download</button></div><div class="status"></div>`;
  const input = el.querySelector(".input"),
    output = el.querySelector(".output"),
    status = el.querySelector(".status");
  const parseCSV = (text) => {
    const rows = [];
    let row = [],
      cell = "",
      quoted = false;
    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i],
        next = text[i + 1];
      if (ch === '"' && quoted && next === '"') {
        cell += '"';
        i += 1;
        continue;
      }
      if (ch === '"') {
        quoted = !quoted;
        continue;
      }
      if (ch === "," && !quoted) {
        row.push(cell);
        cell = "";
        continue;
      }
      if ((ch === "\n" || ch === "\r") && !quoted) {
        if (ch === "\r" && next === "\n") i += 1;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
        continue;
      }
      cell += ch;
    }
    if (cell.length || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows.filter((r) => r.some((v) => v.trim() !== ""));
  };
  const csvToJson = () => {
    const rows = parseCSV(input.value);
    if (!rows.length) throw new Error("CSV is empty");
    const headers = rows[0].map((h, i) => h.trim() || `column_${i + 1}`);
    output.value = JSON.stringify(
      rows
        .slice(1)
        .map((row) =>
          Object.fromEntries(headers.map((h, i) => [h, row[i] ?? ""])),
        ),
      null,
      2,
    );
  };
  const jsonToCsv = () => {
    const data = JSON.parse(input.value);
    if (
      !Array.isArray(data) ||
      !data.every(
        (item) => item && typeof item === "object" && !Array.isArray(item),
      )
    )
      throw new Error("JSON must be an array of objects");
    const headers = [...new Set(data.flatMap((item) => Object.keys(item)))];
    const quote = (v) => {
      const s = v == null ? "" : String(v);
      return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    };
    output.value = [
      headers.join(","),
      ...data.map((item) => headers.map((h) => quote(item[h])).join(",")),
    ].join("\n");
  };
  const run = (fn) => {
    try {
      fn();
      status.className = "status good";
      status.textContent = "Conversion complete";
    } catch (e) {
      output.value = "";
      status.className = "status bad";
      status.textContent = e.message;
    }
  };
  el.querySelector(".csv-to-json").onclick = () => run(csvToJson);
  el.querySelector(".json-to-csv").onclick = () => run(jsonToCsv);
  el.querySelector(".example").onclick = () => {
    input.value = "name,score\nAlex,42\nSam,37";
    run(csvToJson);
  };
  el.querySelector(".copy").onclick = () => ctx.copy(output.value);
  el.querySelector(".download").onclick = () =>
    downloadText("converted-data.txt", output.value);
}

function mountYAML(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Convert configuration formats</h2><p>Use the approved js-yaml parser locally in the browser.</p></div><div class="tool-grid"><div><label class="field-label">Input</label><textarea class="textarea input" placeholder="name: Toolshed\nprivate: true"></textarea></div><div class="output-box"><label class="field-label">Output</label><textarea class="textarea output" readonly></textarea><button class="copy-btn copy">Copy</button></div></div><div class="button-row"><button class="btn yaml-to-json">YAML → JSON</button><button class="btn secondary json-to-yaml">JSON → YAML</button><button class="btn secondary example">Load example</button></div><div class="status"></div>`;
  const input = el.querySelector(".input"),
    output = el.querySelector(".output"),
    status = el.querySelector(".status");
  const run = (direction) => {
    try {
      if (!window.jsyaml) throw new Error("YAML parser did not load");
      const value =
        direction === "yaml"
          ? window.jsyaml.load(input.value)
          : JSON.parse(input.value);
      output.value =
        direction === "yaml"
          ? JSON.stringify(value, null, 2)
          : window.jsyaml.dump(value, {
              noRefs: true,
              lineWidth: -1,
              indent: 2,
            });
      status.className = "status good";
      status.textContent = "Conversion complete";
    } catch (e) {
      output.value = "";
      status.className = "status bad";
      status.textContent = e.message;
    }
  };
  el.querySelector(".yaml-to-json").onclick = () => run("yaml");
  el.querySelector(".json-to-yaml").onclick = () => run("json");
  el.querySelector(".example").onclick = () => {
    input.value = "name: Toolshed\nprivate: true\ntools:\n  - json\n  - yaml";
    run("yaml");
  };
  el.querySelector(".copy").onclick = () => ctx.copy(output.value);
}

function mountMOTD(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Build a Minecraft server MOTD</h2><p>Type plain text with legacy color codes, then copy the format your server expects.</p></div><textarea class="textarea input motd-input" placeholder="§6Welcome to §bToolshed!\n§7A private utility server"></textarea><div class="button-row"><button class="btn format-legacy">Legacy §</button><button class="btn secondary format-json">JSON text component</button><button class="btn secondary format-mini">MiniMessage</button><button class="btn secondary copy">Copy output</button></div><textarea class="textarea output motd-output" readonly></textarea><div class="status"></div>`;
  const input = el.querySelector(".input"),
    output = el.querySelector(".output"),
    status = el.querySelector(".status");
  const run = (mode) => {
    if (mode === "legacy") output.value = input.value;
    if (mode === "json")
      output.value = JSON.stringify({
        text: input.value.replaceAll("\n", "\\n"),
      });
    if (mode === "mini")
      output.value = input.value
        .replace(/§([0-9a-fk-or])/gi, "<$1>")
        .replaceAll("\n", "<newline>");
    status.textContent = `${mode} format ready`;
    status.className = "status good";
  };
  el.querySelector(".format-legacy").onclick = () => run("legacy");
  el.querySelector(".format-json").onclick = () => run("json");
  el.querySelector(".format-mini").onclick = () => run("mini");
  el.querySelector(".copy").onclick = () => ctx.copy(output.value);
}

const MC_VERSIONS = [
  { key: "1.12", label: "1.12", era: "legacy" },
  { key: "1.18", label: "1.18", era: "nbt" },
  { key: "1.20", label: "1.20", era: "nbt" },
  { key: "1.21", label: "1.21.0–1.21.6", era: "components" },
  { key: "26.1", label: "26.1", era: "components" },
];

const MC_EFFECTS = [
  ["speed", "Speed", "1.12"],
  ["slowness", "Slowness", "1.12"],
  ["haste", "Haste", "1.12"],
  ["mining_fatigue", "Mining Fatigue", "1.12"],
  ["strength", "Strength", "1.12"],
  ["instant_health", "Instant Health", "1.12"],
  ["instant_damage", "Instant Damage", "1.12"],
  ["jump_boost", "Jump Boost", "1.12"],
  ["nausea", "Nausea", "1.12"],
  ["regeneration", "Regeneration", "1.12"],
  ["resistance", "Resistance", "1.12"],
  ["fire_resistance", "Fire Resistance", "1.12"],
  ["water_breathing", "Water Breathing", "1.12"],
  ["invisibility", "Invisibility", "1.12"],
  ["blindness", "Blindness", "1.12"],
  ["night_vision", "Night Vision", "1.12"],
  ["hunger", "Hunger", "1.12"],
  ["weakness", "Weakness", "1.12"],
  ["poison", "Poison", "1.12"],
  ["wither", "Wither", "1.12"],
  ["health_boost", "Health Boost", "1.12"],
  ["absorption", "Absorption", "1.12"],
  ["saturation", "Saturation", "1.12"],
  ["glowing", "Glowing", "1.12"],
  ["levitation", "Levitation", "1.12"],
  ["luck", "Luck", "1.12"],
  ["bad_omen", "Bad Omen", "1.14"],
  ["hero_of_the_village", "Hero of the Village", "1.14"],
  ["darkness", "Darkness", "1.19"],
  ["wind_charged", "Wind Charged", "1.21"],
  ["weaving", "Weaving", "1.21"],
  ["oozing", "Oozing", "1.21"],
  ["infested", "Infested", "1.21"],
];

const MC_ITEMS = [
  ["stone", "Stone"],
  ["cobblestone", "Cobblestone"],
  ["dirt", "Dirt"],
  ["grass_block", "Grass Block"],
  ["sand", "Sand"],
  ["gravel", "Gravel"],
  ["glass", "Glass"],
  ["oak_planks", "Oak Planks"],
  ["oak_log", "Oak Log"],
  ["crafting_table", "Crafting Table"],
  ["furnace", "Furnace"],
  ["chest", "Chest"],
  ["hopper", "Hopper"],
  ["torch", "Torch"],
  ["lantern", "Lantern"],
  ["water_bucket", "Water Bucket"],
  ["lava_bucket", "Lava Bucket"],
  ["bucket", "Bucket"],
  ["arrow", "Arrow"],
  ["bow", "Bow"],
  ["crossbow", "Crossbow"],
  ["shield", "Shield"],
  ["fishing_rod", "Fishing Rod"],
  ["flint_and_steel", "Flint and Steel"],
  ["diamond", "Diamond"],
  ["emerald", "Emerald"],
  ["gold_ingot", "Gold Ingot"],
  ["iron_ingot", "Iron Ingot"],
  ["netherite_ingot", "Netherite Ingot"],
  ["stick", "Stick"],
  ["paper", "Paper"],
  ["book", "Book"],
  ["enchanted_book", "Enchanted Book"],
  ["experience_bottle", "Bottle o' Enchanting"],
  ["apple", "Apple"],
  ["golden_apple", "Golden Apple"],
  ["bread", "Bread"],
  ["cake", "Cake"],
  ["cooked_beef", "Steak"],
  ["potion", "Potion"],
  ["splash_potion", "Splash Potion"],
  ["lingering_potion", "Lingering Potion"],
  ["tipped_arrow", "Tipped Arrow"],
  ["firework_rocket", "Firework Rocket"],
  ["firework_star", "Firework Star"],
  ["trident", "Trident"],
  ["elytra", "Elytra"],
  ["totem_of_undying", "Totem of Undying"],
  ["carved_pumpkin", "Carved Pumpkin"],
  ["item_frame", "Item Frame"],
  ["glow_item_frame", "Glow Item Frame"],
  ["armor_stand", "Armor Stand"],
  ["diamond_sword", "Diamond Sword"],
  ["diamond_pickaxe", "Diamond Pickaxe"],
  ["diamond_axe", "Diamond Axe"],
  ["diamond_shovel", "Diamond Shovel"],
  ["diamond_hoe", "Diamond Hoe"],
  ["netherite_sword", "Netherite Sword"],
  ["netherite_pickaxe", "Netherite Pickaxe"],
  ["netherite_helmet", "Netherite Helmet"],
  ["netherite_chestplate", "Netherite Chestplate"],
  ["netherite_leggings", "Netherite Leggings"],
  ["netherite_boots", "Netherite Boots"],
  ["diamond_helmet", "Diamond Helmet"],
  ["diamond_chestplate", "Diamond Chestplate"],
  ["diamond_leggings", "Diamond Leggings"],
  ["diamond_boots", "Diamond Boots"],
  ["shulker_box", "Shulker Box"],
  ["beacon", "Beacon"],
  ["command_block", "Command Block"],
  ["structure_block", "Structure Block"],
  ["barrier", "Barrier"],
  ["knowledge_book", "Knowledge Book"],
];

const MC_ENCHANTMENTS = [
  "sharpness",
  "smite",
  "bane_of_arthropods",
  "knockback",
  "fire_aspect",
  "looting",
  "sweeping",
  "efficiency",
  "silk_touch",
  "unbreaking",
  "fortune",
  "power",
  "punch",
  "flame",
  "infinity",
  "luck_of_the_sea",
  "lure",
  "protection",
  "fire_protection",
  "feather_falling",
  "blast_protection",
  "projectile_protection",
  "respiration",
  "aqua_affinity",
  "depth_strider",
  "frost_walker",
  "thorns",
  "mending",
  "binding_curse",
  "vanishing_curse",
  "soul_speed",
  "swift_sneak",
];

const mcOptions = (items) =>
  items
    .map(([value, label]) => `<option value="${value}">${label}</option>`)
    .join("");
const mcVersionOptions = () =>
  MC_VERSIONS.map((v) => `<option value="${v.key}">${v.label}</option>`).join(
    "",
  );
const mcVersion = (key) =>
  MC_VERSIONS.find((v) => v.key === key) || MC_VERSIONS[3];
const mcEsc = (v) =>
  String(v)
    .replaceAll("\\", "\\\\")
    .replaceAll("'", "\\'")
    .replaceAll("\n", "\\n");

function mountMinecraftEffectGenerator(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Generate /effect commands</h2><p>Select a version first. The command syntax and available effects follow that version.</p></div><section class="tool-section version-first"><label class="field-label">1. Minecraft version<select class="select version">${mcVersionOptions()}</select></label><div class="status version-hint"></div></section><section class="tool-section effect-builder"><h3>2. Effect builder</h3><div class="form-grid"><label class="field-label">Target<select class="select target"><option>@p</option><option>@s</option><option>@a</option><option>@r</option><option>Custom player</option></select></label><label class="field-label">Effect<input class="text-input effect-search" list="effect-options" value="speed" placeholder="Search effect by name or ID"><datalist id="effect-options">${MC_EFFECTS.map(([id, name]) => `<option value="${id}">${name}</option>`).join("")}</datalist></label><label class="field-label">Duration<select class="select duration-mode"><option value="seconds">Seconds</option><option value="infinite">Infinite</option></select><input class="text-input seconds" type="number" min="1" value="30"></label><label class="field-label">Amplifier <span class="field-hint">0 = level I</span><input class="text-input amplifier" type="number" min="0" max="255" value="0"></label><label class="field-label">Particles<select class="select particles"><option value="false">Hide particles</option><option value="true">Show particles</option></select></label></div><div class="button-row"><select class="select preset"><option value="">Presets…</option><option value="night">Night Vision forever</option><option value="fire">Fire Resistance forever</option><option value="glowing">Glowing marker</option><option value="blind">Blindness trap</option></select><button class="btn secondary add-effect">Add to queue</button></div><div class="effect-queue"></div></section><section class="tool-section"><h3>3. Output</h3><select class="select output-mode"><option value="single">Single command</option><option value="stack">Command stack</option><option value="function">Download .mcfunction</option></select><div class="output-box"><textarea class="textarea output" readonly></textarea><button class="copy-btn copy">Copy</button></div><button class="btn secondary download-function">Download</button><div class="status"></div></section>`;
  const version = el.querySelector(".version"),
    effect = el.querySelector(".effect-search"),
    durationMode = el.querySelector(".duration-mode"),
    seconds = el.querySelector(".seconds"),
    amplifier = el.querySelector(".amplifier"),
    particles = el.querySelector(".particles"),
    queueEl = el.querySelector(".effect-queue"),
    output = el.querySelector(".output"),
    outputMode = el.querySelector(".output-mode"),
    status = el.querySelector(".status"),
    hint = el.querySelector(".version-hint");
  let queue = [];
  const target = () => {
    const value = el.querySelector(".target").value;
    return value === "Custom player" ? "player" : value;
  };
  const makeCommand = (entry) => {
    const v = mcVersion(version.value),
      id = entry.effect.includes(":")
        ? entry.effect
        : `minecraft:${entry.effect}`,
      oldId = id.replace("minecraft:", "");
    const duration = entry.duration === "infinite" ? "infinite" : entry.seconds;
    const hide = entry.particles === "false" ? " true" : "";
    return v.era === "legacy"
      ? `/effect ${entry.target} ${oldId} ${duration} ${entry.amplifier}${hide}`
      : `/effect give ${entry.target} ${id} ${duration} ${entry.amplifier}${hide}`;
  };
  const render = () => {
    const v = mcVersion(version.value),
      infinite = v.key === "1.20" || v.key === "1.21" || v.key === "26.1";
    durationMode.querySelector('[value="infinite"]').disabled = !infinite;
    if (!infinite && durationMode.value === "infinite")
      durationMode.value = "seconds";
    hint.textContent = infinite
      ? `${v.label}: supports infinite duration and modern /effect give syntax.`
      : `${v.label}: finite duration only; legacy syntax is selected automatically.`;
    queueEl.innerHTML = queue
      .map(
        (entry, i) =>
          `<div class="queue-row"><code>${mcEsc(makeCommand(entry))}</code><button class="copy-btn" data-index="${i}">Copy</button><button class="window-control remove" data-index="${i}">×</button></div>`,
      )
      .join("");
    queueEl.querySelectorAll("[data-index]").forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.index);
        if (b.classList.contains("remove")) queue.splice(i, 1);
        else ctx.copy(makeCommand(queue[i]));
        render();
      };
    });
    const lines = queue.length
      ? queue.map(makeCommand)
      : [
          makeCommand({
            target: target(),
            effect: effect.value || "speed",
            duration:
              durationMode.value === "infinite" ? "infinite" : seconds.value,
            seconds: seconds.value,
            amplifier: amplifier.value,
            particles: particles.value,
          }),
        ];
    output.value =
      outputMode.value === "single"
        ? lines[lines.length - 1]
        : lines.join("\n");
    status.textContent = `${queue.length} queued effect${queue.length === 1 ? "" : "s"}`;
  };
  el.querySelector(".add-effect").onclick = () => {
    queue.push({
      target: target(),
      effect: effect.value || "speed",
      duration: durationMode.value,
      seconds: Math.max(1, Number(seconds.value) || 1),
      amplifier: Math.max(0, Math.min(255, Number(amplifier.value) || 0)),
      particles: particles.value,
    });
    render();
  };
  el.querySelector(".preset").onchange = (e) => {
    const p = e.target.value;
    if (p === "night") {
      effect.value = "night_vision";
      durationMode.value = "infinite";
      amplifier.value = 0;
    }
    if (p === "fire") {
      effect.value = "fire_resistance";
      durationMode.value = "infinite";
      amplifier.value = 0;
    }
    if (p === "glowing") {
      effect.value = "glowing";
      durationMode.value = "seconds";
      seconds.value = 30;
    }
    if (p === "blind") {
      effect.value = "blindness";
      durationMode.value = "seconds";
      seconds.value = 10;
      amplifier.value = 0;
    }
    render();
  };
  el.querySelectorAll("input, select").forEach((node) =>
    node.addEventListener("input", render),
  );
  el.querySelector(".copy").onclick = () => ctx.copy(output.value);
  el.querySelector(".download-function").onclick = () =>
    downloadText(
      "effects.mcfunction",
      output.value
        .split("\n")
        .map((x) => x.replace(/^\//, ""))
        .join("\n"),
    );
  render();
}

/* ============================================================================
   Minecraft Give generator — real item icons + full versioned item list
   Uses minecraft-textures (https://www.npmjs.com/package/minecraft-textures)
   ============================================================================ */

const GIVE_TEX_PKG = "26.3.0";
const GIVE_TEX_CDN = `https://cdn.jsdelivr.net/npm/minecraft-textures@${GIVE_TEX_PKG}/dist/textures`;
const GIVE_MANIFEST_CACHE = new Map();

const GIVE_FA = {
  All: "fa-layer-group",
  Weapons: "fa-crosshairs",
  Tools: "fa-screwdriver-wrench",
  Armor: "fa-shield-halved",
  Potions: "fa-flask",
  Blocks: "fa-cubes",
  Food: "fa-apple-whole",
};

function giveEnsureFontAwesome() {
  if (document.querySelector("link[data-toolshed-fa]")) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href =
    "https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.7.2/css/all.min.css";
  link.crossOrigin = "anonymous";
  link.dataset.toolshedFa = "1";
  document.head.append(link);
}

const giveFa = (name, extra = "") =>
  `<i class="fa-solid ${name} ${extra}" aria-hidden="true"></i>`;

const GIVE_VERSIONS = [
  {
    key: "1.12",
    label: "1.12",
    badge: "Legacy NBT",
    syntax: "Uses legacy NBT syntax and numeric enchantment IDs.",
    era: "legacy",
    max: 64,
    rank: 0,
  },
  {
    key: "1.13",
    label: "1.13",
    badge: "NBT",
    syntax: "Uses namespaced IDs with NBT after the item.",
    era: "nbt",
    max: 64,
    rank: 1,
  },
  {
    key: "1.18",
    label: "1.18",
    badge: "NBT",
    syntax: "Uses namespaced IDs with NBT after the item.",
    era: "nbt",
    max: 64,
    rank: 2,
  },
  {
    key: "1.21",
    label: "1.21",
    badge: "Components",
    syntax: "Uses data components syntax — [unbreakable={}].",
    era: "components",
    max: 99,
    rank: 3,
  },
  {
    key: "1.21.11",
    label: "1.21.11",
    badge: "Components",
    syntax: "Uses data components syntax — [unbreakable={}].",
    era: "components",
    max: 99,
    rank: 4,
  },
];

const GIVE_ENCHANTS = {
  protection: {
    name: "Protection",
    max: 4,
    desc: "Reduces most damage.",
    minRank: 0,
  },
  fire_protection: {
    name: "Fire Protection",
    max: 4,
    desc: "Reduces fire damage.",
    minRank: 0,
  },
  feather_falling: {
    name: "Feather Falling",
    max: 4,
    desc: "Reduces fall damage.",
    minRank: 0,
  },
  blast_protection: {
    name: "Blast Protection",
    max: 4,
    desc: "Reduces explosion damage.",
    minRank: 0,
  },
  projectile_protection: {
    name: "Projectile Protection",
    max: 4,
    desc: "Reduces projectile damage.",
    minRank: 0,
  },
  respiration: {
    name: "Respiration",
    max: 3,
    desc: "Extends underwater breathing.",
    minRank: 0,
  },
  aqua_affinity: {
    name: "Aqua Affinity",
    max: 1,
    desc: "Mines underwater faster.",
    minRank: 0,
  },
  thorns: { name: "Thorns", max: 3, desc: "Damages attackers.", minRank: 0 },
  depth_strider: {
    name: "Depth Strider",
    max: 3,
    desc: "Moves faster underwater.",
    minRank: 0,
  },
  frost_walker: {
    name: "Frost Walker",
    max: 2,
    desc: "Freezes water below you.",
    minRank: 0,
  },
  binding_curse: {
    name: "Curse of Binding",
    max: 1,
    desc: "Cannot remove the item.",
    minRank: 0,
  },
  soul_speed: {
    name: "Soul Speed",
    max: 3,
    desc: "Moves faster on soul blocks.",
    minRank: 2,
  },
  swift_sneak: {
    name: "Swift Sneak",
    max: 3,
    desc: "Sneak faster.",
    minRank: 3,
  },
  sharpness: {
    name: "Sharpness",
    max: 5,
    desc: "Increases melee damage.",
    minRank: 0,
  },
  smite: { name: "Smite", max: 5, desc: "Extra damage to undead.", minRank: 0 },
  bane_of_arthropods: {
    name: "Bane of Arthropods",
    max: 5,
    desc: "Extra damage to arthropods.",
    minRank: 0,
  },
  knockback: {
    name: "Knockback",
    max: 2,
    desc: "Pushes enemies away.",
    minRank: 0,
  },
  fire_aspect: {
    name: "Fire Aspect",
    max: 2,
    desc: "Sets targets on fire.",
    minRank: 0,
  },
  looting: { name: "Looting", max: 3, desc: "Improves mob drops.", minRank: 0 },
  sweeping: {
    name: "Sweeping Edge",
    max: 3,
    desc: "Improves sweep attacks.",
    minRank: 0,
  },
  efficiency: {
    name: "Efficiency",
    max: 5,
    desc: "Mines blocks faster.",
    minRank: 0,
  },
  silk_touch: {
    name: "Silk Touch",
    max: 1,
    desc: "Drops the block itself.",
    minRank: 0,
  },
  unbreaking: {
    name: "Unbreaking",
    max: 3,
    desc: "Improves durability.",
    minRank: 0,
  },
  fortune: {
    name: "Fortune",
    max: 3,
    desc: "Improves block drops.",
    minRank: 0,
  },
  power: { name: "Power", max: 5, desc: "Increases arrow damage.", minRank: 0 },
  punch: { name: "Punch", max: 2, desc: "Knocks targets back.", minRank: 0 },
  flame: { name: "Flame", max: 1, desc: "Sets arrows on fire.", minRank: 0 },
  infinity: {
    name: "Infinity",
    max: 1,
    desc: "Unlimited normal arrows.",
    minRank: 0,
  },
  luck_of_the_sea: {
    name: "Luck of the Sea",
    max: 3,
    desc: "Better fishing loot.",
    minRank: 0,
  },
  lure: { name: "Lure", max: 3, desc: "Catches fish faster.", minRank: 0 },
  loyalty: { name: "Loyalty", max: 3, desc: "Trident returns.", minRank: 1 },
  impaling: {
    name: "Impaling",
    max: 5,
    desc: "Extra trident damage.",
    minRank: 1,
  },
  riptide: {
    name: "Riptide",
    max: 3,
    desc: "Launches the trident.",
    minRank: 1,
  },
  channeling: {
    name: "Channeling",
    max: 1,
    desc: "Summons lightning in storms.",
    minRank: 1,
  },
  mending: {
    name: "Mending",
    max: 1,
    desc: "Repairs with experience.",
    minRank: 0,
  },
  vanishing_curse: {
    name: "Curse of Vanishing",
    max: 1,
    desc: "Disappears on death.",
    minRank: 0,
  },
  quick_charge: {
    name: "Quick Charge",
    max: 3,
    desc: "Loads crossbows faster.",
    minRank: 1,
  },
  multishot: {
    name: "Multishot",
    max: 1,
    desc: "Shoots three projectiles.",
    minRank: 1,
  },
  piercing: {
    name: "Piercing",
    max: 4,
    desc: "Arrows pierce targets.",
    minRank: 1,
  },
  density: { name: "Density", max: 5, desc: "Mace smash damage.", minRank: 3 },
  breach: {
    name: "Breach",
    max: 4,
    desc: "Reduces armor effectiveness.",
    minRank: 3,
  },
  wind_burst: {
    name: "Wind Burst",
    max: 3,
    desc: "Creates a wind burst.",
    minRank: 3,
  },
  lunge: {
    name: "Lunge",
    max: 3,
    desc: "Propels the wielder forward on jab attacks.",
    minRank: 4,
  },
};

const GIVE_LEGACY_ENCHANT_IDS = {
  protection: 0,
  fire_protection: 1,
  feather_falling: 2,
  blast_protection: 3,
  projectile_protection: 4,
  respiration: 5,
  aqua_affinity: 6,
  thorns: 7,
  depth_strider: 8,
  frost_walker: 9,
  binding_curse: 10,
  soul_speed: 11,
  swift_sneak: 12,
  sharpness: 16,
  smite: 17,
  bane_of_arthropods: 18,
  knockback: 19,
  fire_aspect: 20,
  looting: 21,
  sweeping: 22,
  efficiency: 32,
  silk_touch: 33,
  unbreaking: 34,
  fortune: 35,
  power: 48,
  punch: 49,
  flame: 50,
  infinity: 51,
  luck_of_the_sea: 61,
  lure: 62,
  loyalty: 65,
  impaling: 66,
  riptide: 67,
  channeling: 68,
  mending: 70,
  vanishing_curse: 71,
};

const GIVE_CONFLICT_PAIRS = [
  ["sharpness", "smite"],
  ["sharpness", "bane_of_arthropods"],
  ["smite", "bane_of_arthropods"],
  ["density", "breach"],
  ["density", "smite"],
  ["density", "bane_of_arthropods"],
  ["mending", "infinity"],
  ["silk_touch", "fortune"],
  ["riptide", "loyalty"],
  ["riptide", "channeling"],
  ["depth_strider", "frost_walker"],
  ["multishot", "piercing"],
  ["protection", "fire_protection"],
  ["protection", "blast_protection"],
  ["protection", "projectile_protection"],
  ["fire_protection", "blast_protection"],
  ["fire_protection", "projectile_protection"],
  ["blast_protection", "projectile_protection"],
];

const GIVE_KIND_ENCHANTS = {
  sword: [
    "sharpness",
    "smite",
    "bane_of_arthropods",
    "knockback",
    "fire_aspect",
    "looting",
    "sweeping",
    "unbreaking",
    "mending",
    "vanishing_curse",
  ],
  axe: [
    "sharpness",
    "smite",
    "bane_of_arthropods",
    "efficiency",
    "silk_touch",
    "fortune",
    "unbreaking",
    "mending",
    "vanishing_curse",
  ],
  pickaxe: [
    "efficiency",
    "silk_touch",
    "fortune",
    "unbreaking",
    "mending",
    "vanishing_curse",
  ],
  shovel: [
    "efficiency",
    "silk_touch",
    "fortune",
    "unbreaking",
    "mending",
    "vanishing_curse",
  ],
  hoe: [
    "efficiency",
    "silk_touch",
    "fortune",
    "unbreaking",
    "mending",
    "vanishing_curse",
  ],
  bow: [
    "power",
    "punch",
    "flame",
    "infinity",
    "unbreaking",
    "mending",
    "vanishing_curse",
  ],
  crossbow: [
    "quick_charge",
    "multishot",
    "piercing",
    "unbreaking",
    "mending",
    "vanishing_curse",
  ],
  trident: [
    "impaling",
    "loyalty",
    "channeling",
    "riptide",
    "unbreaking",
    "mending",
    "vanishing_curse",
  ],
  mace: [
    "density",
    "breach",
    "wind_burst",
    "smite",
    "bane_of_arthropods",
    "fire_aspect",
    "unbreaking",
    "mending",
    "vanishing_curse",
  ],
  spear: [
    "lunge",
    "sharpness",
    "smite",
    "bane_of_arthropods",
    "knockback",
    "fire_aspect",
    "looting",
    "unbreaking",
    "mending",
    "vanishing_curse",
  ],
  helmet: [
    "protection",
    "fire_protection",
    "blast_protection",
    "projectile_protection",
    "respiration",
    "aqua_affinity",
    "thorns",
    "unbreaking",
    "mending",
    "vanishing_curse",
    "binding_curse",
  ],
  chestplate: [
    "protection",
    "fire_protection",
    "blast_protection",
    "projectile_protection",
    "thorns",
    "unbreaking",
    "mending",
    "vanishing_curse",
    "binding_curse",
  ],
  leggings: [
    "protection",
    "fire_protection",
    "blast_protection",
    "projectile_protection",
    "thorns",
    "swift_sneak",
    "unbreaking",
    "mending",
    "vanishing_curse",
    "binding_curse",
  ],
  boots: [
    "protection",
    "fire_protection",
    "blast_protection",
    "projectile_protection",
    "feather_falling",
    "depth_strider",
    "frost_walker",
    "soul_speed",
    "thorns",
    "unbreaking",
    "mending",
    "vanishing_curse",
    "binding_curse",
  ],
  elytra: ["unbreaking", "mending", "vanishing_curse"],
  shield: ["unbreaking", "mending", "vanishing_curse"],
  fishing_rod: [
    "luck_of_the_sea",
    "lure",
    "unbreaking",
    "mending",
    "vanishing_curse",
  ],
  shears: [
    "efficiency",
    "silk_touch",
    "unbreaking",
    "mending",
    "vanishing_curse",
  ],
  brush: ["unbreaking", "mending", "vanishing_curse"],
  book: Object.keys(GIVE_ENCHANTS),
  misc: [],
};

const GIVE_WEAPON_KINDS = new Set([
  "sword",
  "axe",
  "bow",
  "crossbow",
  "trident",
  "mace",
  "spear",
]);
const GIVE_TOOL_KINDS = new Set([
  "pickaxe",
  "shovel",
  "hoe",
  "shears",
  "fishing_rod",
  "brush",
]);
const GIVE_ARMOR_KINDS = new Set([
  "helmet",
  "chestplate",
  "leggings",
  "boots",
  "elytra",
  "shield",
]);

const GIVE_FOOD = new Set([
  "apple",
  "golden_apple",
  "enchanted_golden_apple",
  "bread",
  "carrot",
  "golden_carrot",
  "potato",
  "baked_potato",
  "poisonous_potato",
  "beetroot",
  "beetroot_soup",
  "mushroom_stew",
  "rabbit_stew",
  "suspicious_stew",
  "pumpkin_pie",
  "cookie",
  "cake",
  "melon_slice",
  "sweet_berries",
  "glow_berries",
  "honey_bottle",
  "dried_kelp",
  "beef",
  "cooked_beef",
  "porkchop",
  "cooked_porkchop",
  "mutton",
  "cooked_mutton",
  "chicken",
  "cooked_chicken",
  "rabbit",
  "cooked_rabbit",
  "cod",
  "cooked_cod",
  "salmon",
  "cooked_salmon",
  "tropical_fish",
  "pufferfish",
  "chorus_fruit",
  "popped_chorus_fruit",
  "rotten_flesh",
  "spider_eye",
]);
const GIVE_FOOD_RE = /(_stew|_soup|_pie|_cookie|_cake)$/;

const GIVE_BLOCK_EXACT = new Set([
  "dirt",
  "stone",
  "sand",
  "gravel",
  "glass",
  "chest",
  "furnace",
  "crafting_table",
  "torch",
  "lantern",
  "bookshelf",
  "tnt",
  "beacon",
  "barrel",
  "smoker",
  "loom",
  "composter",
  "cauldron",
  "anvil",
  "lectern",
  "grindstone",
  "stonecutter",
  "cartography_table",
  "fletching_table",
  "smithing_table",
  "brewing_stand",
  "enchanting_table",
  "end_portal_frame",
  "spawner",
  "hopper",
  "dropper",
  "dispenser",
  "observer",
  "piston",
  "sticky_piston",
  "tripwire_hook",
  "repeater",
  "comparator",
  "daylight_detector",
  "target",
  "slime_block",
  "honey_block",
  "magma_block",
  "glowstone",
  "sea_lantern",
  "shroomlight",
  "froglight",
  "sculk",
  "amethyst_block",
  "copper_block",
  "raw_iron_block",
  "raw_gold_block",
  "raw_copper_block",
]);
const GIVE_BLOCK_SUFFIXES = [
  "block",
  "planks",
  "log",
  "wood",
  "hyphae",
  "stem",
  "ore",
  "stone",
  "dirt",
  "sand",
  "gravel",
  "glass",
  "bricks",
  "wool",
  "concrete",
  "terracotta",
  "carpet",
  "slab",
  "stairs",
  "wall",
  "fence",
  "fence_gate",
  "door",
  "trapdoor",
  "button",
  "pressure_plate",
  "sign",
  "banner",
  "bed",
  "chest",
  "shulker_box",
  "furnace",
  "table",
  "torch",
  "lantern",
  "candle",
  "rail",
  "sapling",
  "leaves",
  "flower",
  "tulip",
  "orchid",
  "daisy",
  "poppy",
  "mushroom",
  "coral",
  "ice",
  "snow",
  "moss",
  "vine",
  "kelp",
  "seagrass",
  "root",
  "wart",
  "lily_pad",
  "sponge",
];

function givePrettyName(id) {
  return String(id)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function giveItemKind(id) {
  if (/_sword$/.test(id) || id === "sword") return "sword";
  if (/_pickaxe$/.test(id)) return "pickaxe";
  if (/_shovel$/.test(id)) return "shovel";
  if (/_hoe$/.test(id)) return "hoe";
  if (/_axe$/.test(id)) return "axe";
  if (id === "bow") return "bow";
  if (id === "crossbow") return "crossbow";
  if (id === "trident") return "trident";
  if (id === "mace") return "mace";
  if (/_spear$/.test(id)) return "spear";
  if (/_helmet$/.test(id)) return "helmet";
  if (/_chestplate$/.test(id)) return "chestplate";
  if (/_leggings$/.test(id)) return "leggings";
  if (/_boots$/.test(id)) return "boots";
  if (id === "elytra") return "elytra";
  if (id === "shield") return "shield";
  if (id === "fishing_rod") return "fishing_rod";
  if (id === "shears") return "shears";
  if (id === "brush") return "brush";
  if (id === "book" || id === "enchanted_book") return "book";
  return "misc";
}

function giveIsBlock(id) {
  if (GIVE_BLOCK_EXACT.has(id)) return true;
  return GIVE_BLOCK_SUFFIXES.some((s) => id.endsWith("_" + s));
}

function giveCategories(item) {
  const cats = new Set();
  const { id, kind } = item;
  if (GIVE_WEAPON_KINDS.has(kind)) cats.add("Weapons");
  if (GIVE_TOOL_KINDS.has(kind)) cats.add("Tools");
  if (GIVE_ARMOR_KINDS.has(kind)) cats.add("Armor");
  if (id.includes("potion")) cats.add("Potions");
  if (GIVE_FOOD.has(id) || GIVE_FOOD_RE.test(id)) cats.add("Food");
  if (!cats.size && giveIsBlock(id)) cats.add("Blocks");
  return [...cats];
}

function giveAvailableEnchants(item, rank) {
  if (!item) return [];
  const list = GIVE_KIND_ENCHANTS[item.kind] || [];
  return list.filter(
    (id) => GIVE_ENCHANTS[id] && rank >= GIVE_ENCHANTS[id].minRank,
  );
}

function giveIsConflict(a, b) {
  return GIVE_CONFLICT_PAIRS.some(
    ([x, y]) => (x === a && y === b) || (x === b && y === a),
  );
}

async function giveLoadManifest(version) {
  if (GIVE_MANIFEST_CACHE.has(version)) return GIVE_MANIFEST_CACHE.get(version);
  const url = `${GIVE_TEX_CDN}/manifest/${encodeURIComponent(version)}.json`;
  const res = await fetch(url, { cache: "force-cache" });
  if (!res.ok)
    throw new Error(
      `Item manifest for ${version} failed to load (HTTP ${res.status})`,
    );
  const data = await res.json();
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items = rawItems
    .map((raw) => {
      const id = String(raw.id || "").replace(/^minecraft:/, "");
      const texture = String(raw.texture || "");
      const item = {
        id,
        name: raw.readable || givePrettyName(id),
        iconUrl: texture ? `${GIVE_TEX_CDN}/assets/${texture}` : "",
      };
      item.kind = giveItemKind(id);
      item.categories = giveCategories(item);
      return item;
    })
    .filter((it) => it.id);
  GIVE_MANIFEST_CACHE.set(version, items);
  return items;
}

/* ============================================================================
   Give Command Generator UI
   ============================================================================ */

function mountMinecraftGiveGenerator(el, ctx) {
  giveEnsureFontAwesome();

  const $ = (s) => el.querySelector(s);
  const $$ = (s) => [...el.querySelectorAll(s)];

  el.innerHTML = `
  <div class="give-app">
    <div class="give-main">
      <div class="give-heading">
        <div><h2>Give Command Generator</h2><div class="breadcrumb">Commands <span>›</span> Give</div></div>
        <div class="give-actions">
          <button class="window-control" data-action="minimize" title="Minimize" type="button">${giveFa("fa-minus")}</button>
          <button class="window-control" data-action="expand" title="Expand" type="button">${giveFa("fa-expand")}</button>
          <button class="window-control" data-action="close" title="Close" type="button">${giveFa("fa-xmark")}</button>
        </div>
      </div>
      <div class="give-columns">
        <div class="give-left">
          <section class="give-card version-card">
            <div class="give-label">Version</div>
            <div class="version-row"><select class="select version"></select><span class="version-badge"></span></div>
            <div class="version-hint"></div>
          </section>
          <label class="give-field"><span>Target</span><input class="text-input target" value="@s" placeholder="@s" autocomplete="off"><small>Player name, @p, @a, @e, or @s.</small><div class="target-suggestions"></div></label>
          <label class="give-field"><span>Count</span><input class="text-input count" type="number" min="1" value="1"></label>
          <section class="item-picker">
            <label class="give-field"><span>Item</span>
              <div class="item-search-wrap">
                <input class="text-input item-search" placeholder="Search items..." value="">
                <button class="grid-toggle" title="Toggle grid" type="button">${giveFa("fa-table-cells")}</button>
                <button class="item-caret" title="Open items" type="button">${giveFa("fa-chevron-down")}</button>
              </div>
            </label>
            <div class="item-browser"><div class="item-chips"></div><div class="item-grid"></div></div>
            <div class="selected-pill"></div>
          </section>
        </div>
        <div class="give-right">
          <section class="give-card accordion enchant-card">
            <button class="accordion-head" data-panel="enchants" type="button"><span>Enchantments <strong class="enchant-count">(0)</strong></span><span>${giveFa("fa-chevron-down")}</span></button>
            <div class="accordion-body">
              <div class="enchant-add"><input class="text-input enchant-search" placeholder="Add enchantment..." list="give-enchant-options"><span>${giveFa("fa-chevron-down")}</span></div>
              <datalist id="give-enchant-options"></datalist>
              <div class="enchant-list"></div>
              <div class="max-hint"></div>
            </div>
          </section>
          <section class="give-card accordion"><button class="accordion-head" data-panel="attributes" type="button"><span>Attributes <strong>(0)</strong></span><span>${giveFa("fa-chevron-down")}</span></button><div class="accordion-body collapsed-content"><p class="field-hint">No attributes added yet.</p><button class="btn secondary" type="button">${giveFa("fa-plus")} Add attribute</button></div></section>
          <section class="give-card accordion"><button class="accordion-head" data-panel="durability" type="button"><span>Durability <i class="setting-dot"></i></span><span>${giveFa("fa-chevron-down")}</span></button><div class="accordion-body collapsed-content"><label class="give-field"><span>Damage</span><input class="text-input durability" type="number" min="0" value="0"></label></div></section>
          <section class="give-card accordion"><button class="accordion-head" data-panel="display" type="button"><span>Display <strong>(0)</strong></span><span>${giveFa("fa-chevron-down")}</span></button><div class="accordion-body collapsed-content"><label class="give-field"><span>Custom name</span><input class="text-input custom-name" placeholder="Optional"></label><label class="give-field"><span>Lore</span><input class="text-input lore" placeholder="Line one | Line two"></label></div></section>
          <section class="give-card accordion"><button class="accordion-head" data-panel="advanced" type="button"><span>Advanced</span><span>${giveFa("fa-chevron-down")}</span></button><div class="accordion-body collapsed-content"><label class="check-label"><span>Unbreakable</span><input class="unbreakable" type="checkbox"></label><label class="give-field"><span>Raw NBT / components</span><textarea class="textarea raw" rows="3" placeholder="Optional"></textarea></label></div></section>
        </div>
      </div>
      <div class="give-preview">
        <div class="length-banner"></div>
        <div class="preview-title"><span>Command preview</span><button class="copy-icon" title="Copy command" type="button">${giveFa("fa-copy")}</button></div>
        <pre class="command-code"></pre>
        <div class="preview-meta"><span class="char-count"></span><span class="validation-status"></span></div>
        <div class="preview-actions"><button class="btn copy-command" type="button">Copy command</button><button class="btn secondary copy-block" type="button">Copy for command block</button><button class="btn secondary import-command" type="button">${giveFa("fa-file-import")} Import</button><input class="import-input" type="text" placeholder="Paste a /give command" hidden></div>
      </div>
    </div>
  </div>`;

  const versionSelect = $(".version");
  const targetInput = $(".target");
  const countInput = $(".count");
  const searchInput = $(".item-search");
  const enchantSearch = $(".enchant-search");
  const enchantList = $(".enchant-list");
  const codeEl = $(".command-code");
  const rawInput = $(".raw");
  const selectedPill = $(".selected-pill");

  versionSelect.innerHTML = GIVE_VERSIONS.map(
    (v) => `<option value="${v.key}">${v.label}</option>`,
  ).join("");
  versionSelect.value = "1.21.11";

  let manifest = [];
  let currentItem = null;
  let enchants = [];
  let category = "All";
  let searchTerm = "";
  let visibleLimit = 120;
  let loading = false;
  let loadError = "";
  let searchTimer = 0;

  const selectedVersion = () =>
    GIVE_VERSIONS.find((v) => v.key === versionSelect.value) ||
    GIVE_VERSIONS[4];
  const currentRank = () => selectedVersion().rank;

  function activeEnchants() {
    if (!currentItem) return [];
    const supported = giveAvailableEnchants(currentItem, currentRank());
    return enchants.filter(
      (e) =>
        supported.includes(e.id) &&
        !enchants.some((x) => x.id !== e.id && giveIsConflict(e.id, x.id)),
    );
  }

  function renderVersionHeader() {
    const v = selectedVersion();
    $(".version-badge").textContent = `${v.label} · ${v.badge}`;
    $(".version-hint").textContent = v.syntax;
    countInput.max = String(v.max);
    if (Number(countInput.value) > v.max) countInput.value = String(v.max);
  }

  function renderItemBrowser() {
    const chips = [
      "All",
      "Weapons",
      "Tools",
      "Armor",
      "Potions",
      "Blocks",
      "Food",
    ];
    $(".item-chips").innerHTML = chips
      .map(
        (c) =>
          `<button class="item-chip ${category === c ? "active" : ""}" data-category="${c}" type="button">${giveFa(GIVE_FA[c])} ${c}</button>`,
      )
      .join("");

    const grid = $(".item-grid");
    if (loading) {
      grid.innerHTML = `<div class="empty-items">${giveFa("fa-spinner", "fa-spin")} Loading ${selectedVersion().label} items…</div>`;
      selectedPill.innerHTML = "";
      return;
    }
    if (loadError) {
      grid.innerHTML = `<div class="empty-items">${giveFa("fa-triangle-exclamation")} ${esc(loadError)} <button class="btn secondary retry-manifest" type="button">Retry</button></div>`;
      selectedPill.innerHTML = "";
      return;
    }

    const q = searchTerm.trim().toLowerCase();
    const filtered = manifest.filter(
      (it) =>
        (category === "All" || it.categories.includes(category)) &&
        (!q || `${it.id} ${it.name}`.toLowerCase().includes(q)),
    );

    const shown = filtered.slice(0, visibleLimit);
    grid.innerHTML =
      shown
        .map(
          (it) => `
      <button class="item-tile ${currentItem && currentItem.id === it.id ? "selected" : ""}" data-item="${it.id}" title="${esc(it.name)}" type="button">
        <span class="item-icon">
          <img src="${esc(it.iconUrl)}" alt="" loading="lazy" decoding="async" width="32" height="32" onerror="this.hidden=true">
          ${giveFa("fa-cube", "item-fallback")}
        </span>
        <b>${esc(it.name)}</b>
      </button>`,
        )
        .join("") ||
      `<div class="empty-items">${giveFa("fa-magnifying-glass")} No items match this search.</div>`;

    if (filtered.length > shown.length) {
      grid.insertAdjacentHTML(
        "beforeend",
        `<button class="btn secondary load-more" data-more="1" type="button">${giveFa("fa-ellipsis")} Show ${Math.min(120, filtered.length - shown.length)} more</button>`,
      );
    }

    selectedPill.innerHTML = currentItem
      ? `<span class="selected-icon"><img src="${esc(currentItem.iconUrl)}" alt="" onerror="this.hidden=true">${giveFa("fa-cube", "item-fallback")}</span><b>${esc(currentItem.name)}</b><span>· minecraft:${esc(currentItem.id)}</span>`
      : `<span class="muted">Select an item</span>`;

    searchInput.placeholder = manifest.length
      ? `Search ${manifest.length.toLocaleString()} items…`
      : "Search items...";
  }

  function renderEnchants() {
    const countEl = $(".enchant-count");
    const hintEl = $(".max-hint");
    const datalist = $("#give-enchant-options");

    countEl.textContent = `(${enchants.length})`;

    if (!currentItem) {
      hintEl.textContent = loading ? "Loading…" : "Select an item first.";
      datalist.innerHTML = "";
      enchantList.innerHTML = "";
      enchantSearch.disabled = true;
      enchantSearch.placeholder = "Select an item first";
      return;
    }

    const supported = giveAvailableEnchants(currentItem, currentRank());
    enchantSearch.disabled = supported.length === 0;
    enchantSearch.placeholder = supported.length
      ? "Add enchantment..."
      : "No enchantments for this item";

    datalist.innerHTML = supported
      .map(
        (id) =>
          `<option value="${esc(GIVE_ENCHANTS[id].name)}">minecraft:${esc(id)}</option>`,
      )
      .join("");

    const maxShown = supported.length
      ? Math.max(...supported.map((id) => GIVE_ENCHANTS[id].max))
      : 1;
    hintEl.textContent = supported.length
      ? `Max level ${maxShown} · ${selectedVersion().label}`
      : `No enchantments for this item in ${selectedVersion().label}`;

    enchantList.innerHTML = enchants
      .map((e, i) => {
        const def = GIVE_ENCHANTS[e.id];
        if (!def) return "";
        const supportedNow = supported.includes(e.id);
        const conflict = enchants.find(
          (x) => x.id !== e.id && giveIsConflict(e.id, x.id),
        );
        const bad = !supportedNow || !!conflict;
        const reason = !supportedNow
          ? "Not supported by this item"
          : conflict
            ? `Incompatible with ${GIVE_ENCHANTS[conflict.id].name}`
            : "";
        return `<div class="enchant-row ${bad ? "locked" : ""}">
        <span class="enchant-name"><b>${esc(def.name)}</b><small>${esc(def.desc)}</small></span>
        <input class="level-input" data-level="${i}" type="number" min="1" max="${def.max}" value="${e.level}" ${bad ? "disabled" : ""}>
        <input class="level-range" data-level="${i}" type="range" min="1" max="${def.max}" value="${e.level}" ${bad ? "disabled" : ""}>
        <button class="remove-enchant" data-remove="${i}" title="Remove" type="button">${giveFa("fa-xmark")}</button>
        ${bad ? `<span class="lock-note">${giveFa("fa-lock")} ${esc(reason)}</span>` : ""}
      </div>`;
      })
      .join("");
  }

  function buildPayload(v, act) {
    const name = $(".custom-name").value.trim();
    const lore = $(".lore")
      .value.split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    const damage = Math.max(0, Number($(".durability").value) || 0);
    const raw = rawInput.value.trim();
    const parts = [];

    const displayParts = [];
    if (name) displayParts.push(`Name:'${JSON.stringify({ text: name })}'`);
    if (lore.length)
      displayParts.push(
        `Lore:[${lore.map((x) => `'${JSON.stringify({ text: x })}'`).join(",")}]`,
      );

    if (v.era === "legacy") {
      if (displayParts.length)
        parts.push(`display:{${displayParts.join(",")}}`);
      if (act.length) {
        const list = act
          .map((e) => {
            const id = GIVE_LEGACY_ENCHANT_IDS[e.id];
            return id === undefined ? "" : `{id:${id}s,lvl:${e.level}s}`;
          })
          .filter(Boolean);
        if (list.length) parts.push(`ench:[${list.join(",")}]`);
      }
      if ($(".unbreakable").checked) parts.push("Unbreakable:1b");
      if (damage > 0) parts.push(`Damage:${damage}`);
      if (raw) parts.push(raw.replace(/^[{[]|[}\]]$/g, ""));
      return parts.length ? `{${parts.join(",")}}` : "";
    }

    if (v.era === "nbt") {
      if (displayParts.length)
        parts.push(`display:{${displayParts.join(",")}}`);
      if (act.length)
        parts.push(
          `Enchantments:[${act.map((e) => `{id:"minecraft:${e.id}",lvl:${e.level}s}`).join(",")}]`,
        );
      if ($(".unbreakable").checked) parts.push("Unbreakable:1b");
      if (damage > 0) parts.push(`Damage:${damage}`);
      if (raw) parts.push(raw.replace(/^[{[]|[}\]]$/g, ""));
      return parts.length ? `{${parts.join(",")}}` : "";
    }

    // 1.20.5+ data components
    if (name) parts.push(`custom_name='${JSON.stringify({ text: name })}'`);
    if (lore.length)
      parts.push(
        `lore=[${lore.map((x) => `'${JSON.stringify({ text: x })}'`).join(",")}]`,
      );
    if (act.length) {
      const map = act.map((e) => `${e.id}:${e.level}`).join(",");
      parts.push(
        v.rank >= 4
          ? `enchantments={levels:{${map}}}`
          : `enchantments={${map}}`,
      );
    }
    if ($(".unbreakable").checked) parts.push("unbreakable={}");
    if (damage > 0) parts.push(`damage=${damage}`);
    if (raw) parts.push(raw.replace(/^\[|\]$/g, ""));
    return parts.length ? `[${parts.join(",")}]` : "";
  }

  function currentCommand() {
    if (!currentItem) return "";
    const v = selectedVersion();
    const t = targetInput.value.trim();
    const count = Math.max(1, Math.min(v.max, Number(countInput.value) || 1));
    const payload = buildPayload(v, activeEnchants());
    const id = `minecraft:${currentItem.id}`;
    if (v.era === "legacy")
      return `/give ${t} ${id} ${count} 0${payload ? " " + payload : ""}`.trim();
    return `/give ${t} ${id}${payload} ${count}`;
  }

  function setCopyDisabled(disabled) {
    [".copy-command", ".copy-block", ".copy-icon"].forEach((sel) => {
      const node = $(sel);
      if (node) node.disabled = disabled;
    });
  }

  function renderCommand() {
    if (loading) {
      codeEl.textContent = "Loading item manifest…";
      $(".char-count").textContent = "";
      $(".validation-status").innerHTML =
        `${giveFa("fa-spinner", "fa-spin")} Loading`;
      $(".length-banner").className = "length-banner";
      $(".length-banner").innerHTML = "";
      setCopyDisabled(true);
      return;
    }
    if (loadError) {
      codeEl.textContent = "";
      $(".char-count").textContent = "";
      $(".validation-status").innerHTML =
        `${giveFa("fa-triangle-exclamation")} ${esc(loadError)}`;
      $(".validation-status").className = "validation-status bad";
      $(".length-banner").className = "length-banner over";
      $(".length-banner").innerHTML =
        `${giveFa("fa-triangle-exclamation")} ${esc(loadError)}`;
      setCopyDisabled(true);
      return;
    }

    const cmd = currentCommand();
    const len = cmd.length;
    const errors = [];
    const targetOK = /^(?:@[pares](?:\[[^\]]+\])?|[A-Za-z0-9_.-]{1,40})$/.test(
      targetInput.value.trim(),
    );
    if (!targetOK) errors.push("missing or invalid target");
    if (!currentItem) errors.push("select an item");
    if (!cmd) errors.push("empty command");

    codeEl.textContent = cmd || "Select an item to generate a command";
    $(".char-count").textContent = `${len.toLocaleString()} / 256`;

    const statusEl = $(".validation-status");
    statusEl.innerHTML = errors.length
      ? `${giveFa("fa-triangle-exclamation")} ${esc(errors.join(" · "))}`
      : `${giveFa("fa-circle-check")} Ready — no conflicts`;
    statusEl.className = `validation-status ${errors.length ? "bad" : "good"}`;

    const banner = $(".length-banner");
    if (len <= 256) {
      banner.className = "length-banner fit";
      banner.innerHTML = `${giveFa("fa-circle-check")} Fits in chat (${len} chars). Well under the 256-character limit.`;
    } else if (len <= 32500) {
      banner.className = "length-banner warn";
      banner.innerHTML = `${giveFa("fa-triangle-exclamation")} Too long for chat (${len.toLocaleString()} chars). Use a command block.`;
    } else {
      banner.className = "length-banner over";
      banner.innerHTML = `${giveFa("fa-triangle-exclamation")} Exceeds the 32,500-character command block limit (${len.toLocaleString()} chars).`;
    }

    setCopyDisabled(errors.length > 0 || len > 32500);
  }

  function renderAll() {
    renderVersionHeader();
    renderItemBrowser();
    renderEnchants();
    renderCommand();
  }

  async function loadVersion(key) {
    loading = true;
    loadError = "";
    manifest = [];
    currentItem = null;
    enchants = [];
    category = "All";
    searchTerm = "";
    searchInput.value = "";
    visibleLimit = 120;

    renderAll();

    try {
      manifest = await giveLoadManifest(key);
      const keep = currentItem && manifest.find((x) => x.id === currentItem.id);
      currentItem =
        keep ||
        manifest.find((x) => x.id === "diamond_sword") ||
        manifest[0] ||
        null;
      enchants = enchants.filter(
        (e) =>
          currentItem &&
          giveAvailableEnchants(currentItem, currentRank()).includes(e.id),
      );
      loading = false;
      renderAll();
    } catch (e) {
      loading = false;
      loadError =
        e && e.message ? e.message : "Could not load items for this version.";
      renderAll();
    }
  }

  function addEnchant() {
    if (!currentItem) return;
    const raw = enchantSearch.value.trim().toLowerCase();
    if (!raw) return;
    const supported = giveAvailableEnchants(currentItem, currentRank());
    const id = supported.find(
      (k) =>
        k === raw ||
        `minecraft:${k}` === raw ||
        GIVE_ENCHANTS[k].name.toLowerCase() === raw,
    );
    if (!id) {
      ctx.toast?.("That enchantment is not available for this item/version");
      return;
    }
    if (enchants.some((e) => e.id === id)) {
      enchantSearch.value = "";
      return;
    }
    enchants.push({ id, level: 1 });
    enchantSearch.value = "";
    renderEnchants();
    renderCommand();
  }

  // ---- events -------------------------------------------------------------

  versionSelect.onchange = () => loadVersion(versionSelect.value);

  targetInput.oninput = () => {
    const q = targetInput.value.toLowerCase();
    $(".target-suggestions").innerHTML =
      q && q.startsWith("@")
        ? ["@s", "@p", "@a", "@e", "@r"]
            .filter((x) => x.includes(q))
            .map(
              (x) => `<button data-target="${x}" type="button">${x}</button>`,
            )
            .join("")
        : "";
    renderCommand();
  };

  countInput.oninput = () => {
    const v = selectedVersion();
    countInput.value = String(
      Math.max(1, Math.min(v.max, Number(countInput.value) || 1)),
    );
    renderCommand();
  };

  searchInput.oninput = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      searchTerm = searchInput.value;
      visibleLimit = 120;
      renderItemBrowser();
    }, 150);
  };

  enchantSearch.onchange = addEnchant;
  enchantSearch.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addEnchant();
    }
  };

  el.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-category]");
    if (chip) {
      category = chip.dataset.category;
      visibleLimit = 120;
      renderItemBrowser();
      return;
    }

    const tile = e.target.closest("[data-item]");
    if (tile) {
      const next = manifest.find((x) => x.id === tile.dataset.item);
      if (next) {
        currentItem = next;
        enchants = enchants.filter((en) =>
          giveAvailableEnchants(currentItem, currentRank()).includes(en.id),
        );
        renderItemBrowser();
        renderEnchants();
        renderCommand();
      }
      return;
    }

    const more = e.target.closest("[data-more]");
    if (more) {
      visibleLimit += 120;
      renderItemBrowser();
      return;
    }

    if (e.target.closest(".retry-manifest")) {
      loadVersion(versionSelect.value);
      return;
    }

    const sug = e.target.closest("[data-target]");
    if (sug) {
      targetInput.value = sug.dataset.target;
      $(".target-suggestions").innerHTML = "";
      renderCommand();
      return;
    }

    const remove = e.target.closest("[data-remove]");
    if (remove) {
      enchants.splice(Number(remove.dataset.remove), 1);
      renderEnchants();
      renderCommand();
      return;
    }

    const head = e.target.closest(".accordion-head");
    if (head) {
      const body = head.nextElementSibling;
      body.classList.toggle("collapsed-content");
      head.classList.toggle("closed");
    }
  });

  el.addEventListener("input", (e) => {
    if (e.target.matches("[data-level]")) {
      const i = Number(e.target.dataset.level);
      const def = GIVE_ENCHANTS[enchants[i]?.id];
      if (!def) return;
      const val = Math.max(1, Math.min(def.max, Number(e.target.value) || 1));
      enchants[i].level = val;
      const row = e.target.closest(".enchant-row");
      row?.querySelectorAll("[data-level]").forEach((n) => {
        if (n !== e.target) n.value = val;
      });
      renderCommand();
      return;
    }
    if (e.target.matches(".durability,.custom-name,.lore,.raw,.unbreakable")) {
      renderCommand();
    }
  });

  $(".copy-command").onclick = () => ctx.copy(currentCommand());
  $(".copy-block").onclick = () =>
    ctx.copy(currentCommand().replace(/^\//, ""));
  $(".copy-icon").onclick = () => ctx.copy(currentCommand());

  $(".import-command").onclick = () => {
    const input = $(".import-input");
    input.hidden = !input.hidden;
    if (input.hidden) return;
    input.focus();
    input.onchange = () => {
      const m = input.value.match(
        /^\/?give\s+(\S+)\s+(?:minecraft:)?([a-z0-9_]+)(?:\[[^\]]*\]|\{[^}]*\})?\s+(\d+)/i,
      );
      if (!m) {
        ctx.toast?.("Could not parse this /give command");
        return;
      }
      targetInput.value = m[1];
      const found = manifest.find((x) => x.id === m[2]);
      if (found) {
        currentItem = found;
        enchants = [];
      }
      countInput.value = m[3];
      ctx.toast?.("Command imported");
      renderAll();
    };
  };

  renderAll();
  loadVersion(versionSelect.value);
}

export {
  mountJSON,
  mountBase64,
  mountHash,
  mountUUID,
  mountPassword,
  mountWord,
  mountCase,
  mountTimestamp,
  mountColor,
  mountCSV,
  mountYAML,
  mountMOTD,
  mountMinecraftEffectGenerator,
  mountMinecraftGiveGenerator,
};
