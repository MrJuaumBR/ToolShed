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
    const lower = words.map((w) => w.toLowerCase()),
      rows = [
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
        .map((v, i) => (v.endsWith("%") ? +v.slice(0, -1) * 2.55 : +v));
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
    const h = rgbToHsl(color),
      out = template.value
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
  ["speed", "Speed", "1.12"], ["slowness", "Slowness", "1.12"], ["haste", "Haste", "1.12"], ["mining_fatigue", "Mining Fatigue", "1.12"], ["strength", "Strength", "1.12"], ["instant_health", "Instant Health", "1.12"], ["instant_damage", "Instant Damage", "1.12"], ["jump_boost", "Jump Boost", "1.12"], ["nausea", "Nausea", "1.12"], ["regeneration", "Regeneration", "1.12"], ["resistance", "Resistance", "1.12"], ["fire_resistance", "Fire Resistance", "1.12"], ["water_breathing", "Water Breathing", "1.12"], ["invisibility", "Invisibility", "1.12"], ["blindness", "Blindness", "1.12"], ["night_vision", "Night Vision", "1.12"], ["hunger", "Hunger", "1.12"], ["weakness", "Weakness", "1.12"], ["poison", "Poison", "1.12"], ["wither", "Wither", "1.12"], ["health_boost", "Health Boost", "1.12"], ["absorption", "Absorption", "1.12"], ["saturation", "Saturation", "1.12"], ["glowing", "Glowing", "1.12"], ["levitation", "Levitation", "1.12"], ["luck", "Luck", "1.12"], ["bad_omen", "Bad Omen", "1.14"], ["hero_of_the_village", "Hero of the Village", "1.14"], ["darkness", "Darkness", "1.19"], ["wind_charged", "Wind Charged", "1.21"], ["weaving", "Weaving", "1.21"], ["oozing", "Oozing", "1.21"], ["infested", "Infested", "1.21"]
];
const MC_ITEMS = [
  ["stone", "Stone"], ["cobblestone", "Cobblestone"], ["dirt", "Dirt"], ["grass_block", "Grass Block"], ["sand", "Sand"], ["gravel", "Gravel"], ["glass", "Glass"], ["oak_planks", "Oak Planks"], ["oak_log", "Oak Log"], ["crafting_table", "Crafting Table"], ["furnace", "Furnace"], ["chest", "Chest"], ["hopper", "Hopper"], ["torch", "Torch"], ["lantern", "Lantern"], ["water_bucket", "Water Bucket"], ["lava_bucket", "Lava Bucket"], ["bucket", "Bucket"], ["arrow", "Arrow"], ["bow", "Bow"], ["crossbow", "Crossbow"], ["shield", "Shield"], ["fishing_rod", "Fishing Rod"], ["flint_and_steel", "Flint and Steel"], ["diamond", "Diamond"], ["emerald", "Emerald"], ["gold_ingot", "Gold Ingot"], ["iron_ingot", "Iron Ingot"], ["netherite_ingot", "Netherite Ingot"], ["stick", "Stick"], ["paper", "Paper"], ["book", "Book"], ["enchanted_book", "Enchanted Book"], ["experience_bottle", "Bottle o' Enchanting"], ["apple", "Apple"], ["golden_apple", "Golden Apple"], ["bread", "Bread"], ["cake", "Cake"], ["cooked_beef", "Steak"], ["potion", "Potion"], ["splash_potion", "Splash Potion"], ["lingering_potion", "Lingering Potion"], ["tipped_arrow", "Tipped Arrow"], ["firework_rocket", "Firework Rocket"], ["firework_star", "Firework Star"], ["trident", "Trident"], ["elytra", "Elytra"], ["totem_of_undying", "Totem of Undying"], ["carved_pumpkin", "Carved Pumpkin"], ["item_frame", "Item Frame"], ["glow_item_frame", "Glow Item Frame"], ["armor_stand", "Armor Stand"], ["diamond_sword", "Diamond Sword"], ["diamond_pickaxe", "Diamond Pickaxe"], ["diamond_axe", "Diamond Axe"], ["diamond_shovel", "Diamond Shovel"], ["diamond_hoe", "Diamond Hoe"], ["netherite_sword", "Netherite Sword"], ["netherite_pickaxe", "Netherite Pickaxe"], ["netherite_helmet", "Netherite Helmet"], ["netherite_chestplate", "Netherite Chestplate"], ["netherite_leggings", "Netherite Leggings"], ["netherite_boots", "Netherite Boots"], ["diamond_helmet", "Diamond Helmet"], ["diamond_chestplate", "Diamond Chestplate"], ["diamond_leggings", "Diamond Leggings"], ["diamond_boots", "Diamond Boots"], ["shulker_box", "Shulker Box"], ["beacon", "Beacon"], ["command_block", "Command Block"], ["structure_block", "Structure Block"], ["barrier", "Barrier"], ["knowledge_book", "Knowledge Book"]
];
const MC_ENCHANTMENTS = ["sharpness", "smite", "bane_of_arthropods", "knockback", "fire_aspect", "looting", "sweeping", "efficiency", "silk_touch", "unbreaking", "fortune", "power", "punch", "flame", "infinity", "luck_of_the_sea", "lure", "protection", "fire_protection", "feather_falling", "blast_protection", "projectile_protection", "respiration", "aqua_affinity", "depth_strider", "frost_walker", "thorns", "mending", "binding_curse", "vanishing_curse", "soul_speed", "swift_sneak"];
const mcOptions = (items) => items.map(([value, label]) => `<option value="${value}">${label}</option>`).join("");
const mcVersionOptions = () => MC_VERSIONS.map((v) => `<option value="${v.key}">${v.label}</option>`).join("");
const mcVersion = (key) => MC_VERSIONS.find((v) => v.key === key) || MC_VERSIONS[3];
const mcEsc = (v) => String(v).replaceAll("\\", "\\\\").replaceAll("'", "\\'").replaceAll("\n", "\\n");

function mountMinecraftEffectGenerator(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Generate /effect commands</h2><p>Select a version first. The command syntax and available effects follow that version.</p></div><section class="tool-section version-first"><label class="field-label">1. Minecraft version<select class="select version">${mcVersionOptions()}</select></label><div class="status version-hint"></div></section><section class="tool-section effect-builder"><h3>2. Effect builder</h3><div class="form-grid"><label class="field-label">Target<select class="select target"><option>@p</option><option>@s</option><option>@a</option><option>@r</option><option>Custom player</option></select></label><label class="field-label">Effect<input class="text-input effect-search" list="effect-options" value="speed" placeholder="Search effect by name or ID"><datalist id="effect-options">${MC_EFFECTS.map(([id, name]) => `<option value="${id}">${name}</option>`).join("")}</datalist></label><label class="field-label">Duration<select class="select duration-mode"><option value="seconds">Seconds</option><option value="infinite">Infinite</option></select><input class="text-input seconds" type="number" min="1" value="30"></label><label class="field-label">Amplifier <span class="field-hint">0 = level I</span><input class="text-input amplifier" type="number" min="0" max="255" value="0"></label><label class="field-label">Particles<select class="select particles"><option value="false">Hide particles</option><option value="true">Show particles</option></select></label></div><div class="button-row"><select class="select preset"><option value="">Presets…</option><option value="night">Night Vision forever</option><option value="fire">Fire Resistance forever</option><option value="glowing">Glowing marker</option><option value="blind">Blindness trap</option></select><button class="btn secondary add-effect">Add to queue</button></div><div class="effect-queue"></div></section><section class="tool-section"><h3>3. Output</h3><select class="select output-mode"><option value="single">Single command</option><option value="stack">Command stack</option><option value="function">Download .mcfunction</option></select><div class="output-box"><textarea class="textarea output" readonly></textarea><button class="copy-btn copy">Copy</button></div><button class="btn secondary download-function">Download</button><div class="status"></div></section>`;
  const version = el.querySelector(".version"), effect = el.querySelector(".effect-search"), durationMode = el.querySelector(".duration-mode"), seconds = el.querySelector(".seconds"), amplifier = el.querySelector(".amplifier"), particles = el.querySelector(".particles"), queueEl = el.querySelector(".effect-queue"), output = el.querySelector(".output"), outputMode = el.querySelector(".output-mode"), status = el.querySelector(".status"), hint = el.querySelector(".version-hint");
  let queue = [];
  const target = () => { const value = el.querySelector(".target").value; return value === "Custom player" ? "player" : value; };
  const makeCommand = (entry) => { const v = mcVersion(version.value), id = entry.effect.includes(":") ? entry.effect : `minecraft:${entry.effect}`, oldId = id.replace("minecraft:", ""); const duration = entry.duration === "infinite" ? "infinite" : entry.seconds; const hide = entry.particles === "false" ? " true" : ""; return v.era === "legacy" ? `/effect ${entry.target} ${oldId} ${duration} ${entry.amplifier}${hide}` : `/effect give ${entry.target} ${id} ${duration} ${entry.amplifier}${hide}`; };
  const render = () => { const v = mcVersion(version.value), infinite = v.key === "1.20" || v.key === "1.21" || v.key === "26.1"; durationMode.querySelector('[value="infinite"]').disabled = !infinite; if (!infinite && durationMode.value === "infinite") durationMode.value = "seconds"; hint.textContent = infinite ? `${v.label}: supports infinite duration and modern /effect give syntax.` : `${v.label}: finite duration only; legacy syntax is selected automatically.`; queueEl.innerHTML = queue.map((entry, i) => `<div class="queue-row"><code>${mcEsc(makeCommand(entry))}</code><button class="copy-btn" data-index="${i}">Copy</button><button class="window-control remove" data-index="${i}">×</button></div>`).join(""); queueEl.querySelectorAll("[data-index]").forEach((b) => { b.onclick = () => { const i = Number(b.dataset.index); if (b.classList.contains("remove")) queue.splice(i, 1); else ctx.copy(makeCommand(queue[i])); render(); }; }); const lines = queue.length ? queue.map(makeCommand) : [makeCommand({ target: target(), effect: effect.value || "speed", duration: durationMode.value === "infinite" ? "infinite" : seconds.value, seconds: seconds.value, amplifier: amplifier.value, particles: particles.value })]; output.value = outputMode.value === "single" ? lines[lines.length - 1] : lines.join("\n"); status.textContent = `${queue.length} queued effect${queue.length === 1 ? "" : "s"}`; };
  el.querySelector(".add-effect").onclick = () => { queue.push({ target: target(), effect: effect.value || "speed", duration: durationMode.value, seconds: Math.max(1, Number(seconds.value) || 1), amplifier: Math.max(0, Math.min(255, Number(amplifier.value) || 0)), particles: particles.value }); render(); };
  el.querySelector(".preset").onchange = (e) => { const p = e.target.value; if (p === "night") { effect.value = "night_vision"; durationMode.value = "infinite"; amplifier.value = 0; } if (p === "fire") { effect.value = "fire_resistance"; durationMode.value = "infinite"; amplifier.value = 0; } if (p === "glowing") { effect.value = "glowing"; durationMode.value = "seconds"; seconds.value = 30; } if (p === "blind") { effect.value = "blindness"; durationMode.value = "seconds"; seconds.value = 10; amplifier.value = 0; } render(); };
  el.querySelectorAll("input, select").forEach((node) => node.addEventListener("input", render)); el.querySelector(".copy").onclick = () => ctx.copy(output.value); el.querySelector(".download-function").onclick = () => downloadText("effects.mcfunction", output.value.split("\n").map((x) => x.replace(/^\//, "")).join("\n")); render();
}

function mountMinecraftGiveGenerator(el, ctx) {
  el.innerHTML = `<div class="tool-intro"><h2>Build a /give command</h2><p>Select a version first. Item syntax, components and NBT shape are generated for that era.</p></div><section class="tool-section version-first"><label class="field-label">1. Minecraft version<select class="select version">${mcVersionOptions()}</select></label><div class="status version-hint"></div></section><section class="tool-section give-builder"><h3>2. Item and target</h3><div class="form-grid"><label class="field-label">Target<select class="select target"><option>@p</option><option>@s</option><option>@a</option><option>@r</option><option>Custom player</option></select></label><label class="field-label">Item search<input class="text-input item-search" list="item-options" value="diamond_sword" placeholder="Search by item name or ID"><datalist id="item-options">${MC_ITEMS.map(([id, name]) => `<option value="${id}">${name}</option>`).join("")}</datalist></label><label class="field-label">Count<input class="text-input count" type="number" min="1" max="99" value="1"></label><label class="field-label">Custom name<input class="text-input custom-name" placeholder="Optional"></label><label class="field-label">Lore<input class="text-input lore" placeholder="Line one | Line two"></label><label class="field-label">Custom model data<input class="text-input model-data" type="number" min="0" placeholder="Optional"></label></div></section><section class="tool-section"><h3>3. Enchantments and flags</h3><div class="form-grid"><label class="field-label">Enchantment set<select class="select enchant-preset"><option value="">Choose a set…</option><option value="sharp">Sharp weapon</option><option value="tool">Mining tool</option><option value="armor">Full protection</option><option value="god">Unbreaking + Mending</option></select></label><label class="field-label">Add enchantment<select class="select enchant-name">${MC_ENCHANTMENTS.map((x) => `<option value="${x}">${x}</option>`).join("")}</select></label><label class="field-label">Level<input class="text-input enchant-level" type="number" min="1" max="255" value="1"></label><label class="field-label check-label"><span>Unbreakable</span><input class="unbreakable" type="checkbox"></label></div><div class="button-row"><button class="btn secondary add-enchant">Add enchantment</button><button class="btn secondary clear-enchants">Clear enchantments</button></div><div class="enchant-list"></div></section><section class="tool-section"><h3>4. Advanced</h3><label class="field-label">Raw NBT / components <textarea class="textarea raw" placeholder="Appended verbatim after the structured payload"></textarea></label></section><section class="tool-section"><h3>5. Output</h3><div class="output-box"><textarea class="textarea output" readonly></textarea><button class="copy-btn copy">Copy</button></div><button class="btn secondary copy-name-json">Copy name component</button><div class="status"></div></section>`;
  const version = el.querySelector(".version"), item = el.querySelector(".item-search"), targetSelect = el.querySelector(".target"), count = el.querySelector(".count"), name = el.querySelector(".custom-name"), lore = el.querySelector(".lore"), model = el.querySelector(".model-data"), raw = el.querySelector(".raw"), output = el.querySelector(".output"), status = el.querySelector(".status"), list = el.querySelector(".enchant-list"); let enchants = [];
  const target = () => targetSelect.value === "Custom player" ? "player" : targetSelect.value;
  const nameJson = () => name.value.trim() ? `{"text":"${name.value.trim().replaceAll('"', '\\"')}","italic":false}` : "";
  const render = () => { const v = mcVersion(version.value), n = Math.max(1, Math.min(v.key === "1.12" ? 64 : 99, Number(count.value) || 1)), itemId = item.value.includes(":") ? item.value : `minecraft:${item.value || "stone"}`; const entries = enchants.map((x) => `${x.id}:${x.level}`).join(","); const loreLines = lore.value.split("|").map((x) => x.trim()).filter(Boolean); let payload = ""; if (v.era === "legacy") { const parts = []; if (nameJson()) parts.push(`Name:'${nameJson()}'`); if (loreLines.length) parts.push(`Lore:[${loreLines.map((x) => `'${JSON.stringify({text:x})}'`).join(",")}]`); if (enchants.length) parts.push(`Enchantments:[${enchants.map((x) => `{id:\"minecraft:${x.id}\",lvl:${x.level}s}`).join(",")}]`); if (el.querySelector(".unbreakable").checked) parts.push("Unbreakable:1b"); if (model.value) parts.push(`CustomModelData:${Number(model.value) || 0}`); payload = parts.length ? `{display:{${parts.filter((x) => /^(Name|Lore):/.test(x)).join(",")}}${parts.filter((x) => !/^(Name|Lore):/.test(x)).length ? "," + parts.filter((x) => !/^(Name|Lore):/.test(x)).join(",") : ""}}` : ""; output.value = `/give ${target()} ${itemId} ${n} 0 ${payload}${raw.value.trim() ? raw.value.trim() : ""}`; } else if (v.era === "nbt") { const parts = []; if (nameJson()) parts.push(`display:{Name:'${nameJson()}'}`); if (loreLines.length) parts.push(`display:{Lore:[${loreLines.map((x) => `'${JSON.stringify({text:x})}'`).join(",")}]}`); if (enchants.length) parts.push(`Enchantments:[${enchants.map((x) => `{id:\"minecraft:${x.id}\",lvl:${x.level}s}`).join(",")}]`); if (el.querySelector(".unbreakable").checked) parts.push("Unbreakable:1b"); if (model.value) parts.push(`CustomModelData:${Number(model.value) || 0}`); payload = parts.length ? `{${parts.join(",")}}` : ""; output.value = `/give ${target()} ${itemId} ${n}${payload}${raw.value.trim() ? raw.value.trim() : ""}`; } else { const parts = []; if (nameJson()) parts.push(`custom_name='${nameJson()}'`); if (loreLines.length) parts.push(`lore=[${loreLines.map((x) => `{text:\"${x.replaceAll('"', '\\"')}\"}`).join(",")}]`); if (enchants.length) parts.push(`enchantments={${entries}}`); if (el.querySelector(".unbreakable").checked) parts.push("unbreakable={}"); if (model.value) parts.push(`custom_model_data={floats:[${Number(model.value) || 0}f]}`); payload = parts.length ? `[${parts.join(",")}]` : ""; output.value = `/give ${target()} ${itemId}${payload}${raw.value.trim() ? raw.value.trim() : ""} ${n}`; } list.innerHTML = enchants.map((x, i) => `<span class="tag">${x.id} ${x.level}<button class="tag-remove" data-index="${i}">×</button></span>`).join(""); list.querySelectorAll(".tag-remove").forEach((b) => b.onclick = () => { enchants.splice(Number(b.dataset.index), 1); render(); }); status.textContent = `${v.label}: ${itemId} · ${enchants.length} enchantment${enchants.length === 1 ? "" : "s"}`; };
  el.querySelector(".enchant-preset").onchange = (e) => { const sets = { sharp: [["sharpness",5],["unbreaking",3]], tool: [["efficiency",5],["unbreaking",3],["fortune",3]], armor: [["protection",4],["unbreaking",3],["mending",1]], god: [["unbreaking",3],["mending",1]] }; if (sets[e.target.value]) enchants = sets[e.target.value].map(([id, level]) => ({id, level})); render(); };
  el.querySelector(".add-enchant").onclick = () => { const id = el.querySelector(".enchant-name").value; enchants = [...enchants.filter((x) => x.id !== id), { id, level: Math.max(1, Math.min(255, Number(el.querySelector(".enchant-level").value) || 1)) }]; render(); }; el.querySelector(".clear-enchants").onclick = () => { enchants = []; render(); }; el.querySelector(".copy").onclick = () => ctx.copy(output.value); el.querySelector(".copy-name-json").onclick = () => ctx.copy(nameJson() || '{"text":""}'); el.querySelectorAll("input, select, textarea").forEach((node) => node.addEventListener("input", render)); render();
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
