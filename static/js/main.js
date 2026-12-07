import { tools } from "./tools/registry.js";

const $ = (s) => document.querySelector(s);
const storeKey = "toolshed:workspace";
let panes = [];
let focused = 0;
let theme = sessionStorage.getItem("toolshed:theme") || "system";
const byId = (id) => tools.find((t) => t.id === id);
function esc(v = "") {
  return String(v).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function toast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  $("#toasts").append(el);
  setTimeout(() => el.remove(), 2500);
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied to clipboard");
  } catch {
    toast("Copy unavailable — select the text manually");
  }
}
function persist() {
  sessionStorage.setItem(storeKey, JSON.stringify(panes));
  const hash = panes.map((p, i) => p + (i === focused ? "!" : "")).join("+");
  history.replaceState(null, "", hash ? "#/" + hash : "#/");
}
function openTool(id, index = null) {
  if (!byId(id)) return;
  if (index === null) {
    if (panes.length < 3) index = panes.length;
    else index = focused;
  }
  if (panes[index] === id) {
    focused = index;
    render();
    return;
  }
  panes[index] = id;
  focused = index;
  persist();
  render();
}
function closePane(i) {
  panes.splice(i, 1);
  focused = Math.max(0, Math.min(focused, panes.length - 1));
  persist();
  render();
}
function renderList(filter = "") {
  $("#tool-list").innerHTML = "";
  const q = filter.trim().toLowerCase();
  for (const cat of ["Text", "Code", "Time", "Color", "Minecraft"]) {
    const matches = tools.filter(
      (t) =>
        t.category === cat &&
        (!q || (t.name + " " + t.keywords).toLowerCase().includes(q)),
    );
    if (!matches.length) continue;
    const h = document.createElement("div");
    h.className = "category";
    h.textContent = cat;
    $("#tool-list").append(h);
    for (const t of matches) {
      const b = document.createElement("button");
      b.className = "tool-item" + (panes[focused] === t.id ? " active" : "");
      b.innerHTML = `<span class="tool-symbol"><i class="${t.icon}"></i></span>${t.name}`;
      b.onclick = () => {
        openTool(t.id);
        $("#sidebar").classList.remove("open");
      };
      $("#tool-list").append(b);
    }
  }
}
function windowGeometry(i) {
  const key = "toolshed:geometry";
  let saved = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(key) || "{}");
  } catch {}
  const g = saved[i] || { left: 24 + i * 38, top: 24 + i * 32 };
  return {
    left: Math.max(8, Math.min(g.left, Math.max(8, window.innerWidth - 260))),
    top: Math.max(8, Math.min(g.top, Math.max(8, window.innerHeight - 150))),
  };
}
function saveGeometry(i, left, top) {
  let saved = {};
  try {
    saved = JSON.parse(sessionStorage.getItem("toolshed:geometry") || "{}");
  } catch {}
  saved[i] = { left, top };
  sessionStorage.setItem("toolshed:geometry", JSON.stringify(saved));
}
function makeDraggable(windowEl, handle, index) {
  let start = null;
  handle.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    start = {
      x: e.clientX,
      y: e.clientY,
      left: windowEl.offsetLeft,
      top: windowEl.offsetTop,
    };
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener("pointermove", (e) => {
    if (!start) return;
    const left = Math.max(
      8,
      Math.min(
        window.innerWidth - windowEl.offsetWidth - 8,
        start.left + e.clientX - start.x,
      ),
    );
    const top = Math.max(
      8,
      Math.min(
        window.innerHeight - windowEl.offsetHeight - 8,
        start.top + e.clientY - start.y,
      ),
    );
    windowEl.style.left = left + "px";
    windowEl.style.top = top + "px";
  });
  handle.addEventListener("pointerup", (e) => {
    if (!start) return;
    saveGeometry(index, windowEl.offsetLeft, windowEl.offsetTop);
    start = null;
    try {
      handle.releasePointerCapture(e.pointerId);
    } catch {}
  });
}
function focusPane(i) {
  focused = i;
  document.querySelectorAll(".pane").forEach((p, n) => {
    p.classList.toggle("focused", n === i);
    p.style.zIndex = n === i ? 30 : 10 + n;
  });
  renderList($("#search").value);
}
function render() {
  renderList($("#search").value);
  const w = $("#workspace");
  w.innerHTML = "";
  w.classList.toggle("has-windows", panes.length > 0);
  if (!panes.length) {
    w.innerHTML = `<section class="empty-state"><div class="empty-mark"><img src="./favicon-light.svg" class="toolsheed-icon" alt="Toolshed"></div><h1>No tools open</h1><p>Pick a tool from the sidebar, or press Ctrl+K to search.</p><div class="suggestions">${["json", "base64", "word"].map((id) => `<button class="suggestion" data-open="${id}">${byId(id).name}</button>`).join("")}</div></section>`;
    w.querySelectorAll("[data-open]").forEach(
      (b) => (b.onclick = () => openTool(b.dataset.open)),
    );
    return;
  }
  panes.forEach((id, i) => {
    const t = byId(id);
    const pane = document.createElement("section");
    pane.className = "pane" + (i === focused ? " focused" : "");
    pane.tabIndex = 0;
    const g = windowGeometry(i);
    pane.style.left = g.left + "px";
    pane.style.top = g.top + "px";
    pane.style.zIndex = 10 + i;
    pane.innerHTML = `<header class="pane-header"><span><i class="${t.icon}"></i> &nbsp;${t.name}</span><div class="pane-head-actions"><button class="window-control pane-minimize" title="Minimize pane">−</button><button class="window-control pane-focus" title="Focus pane">◎</button><button class="window-control pane-close" title="Close pane">×</button></div></header><div class="pane-body"></div>`;
    pane.addEventListener("pointerdown", () => {
      if (focused !== i) focusPane(i);
    });
    pane.querySelector(".pane-focus").onclick = (e) => {
      e.stopPropagation();
      focusPane(i);
    };
    pane.querySelector(".pane-close").onclick = (e) => {
      e.stopPropagation();
      closePane(i);
    };
    pane.querySelector(".pane-minimize").onclick = (e) => {
      e.stopPropagation();
      pane.classList.toggle("minimized");
    };
    w.append(pane);
    makeDraggable(pane, pane.querySelector(".pane-header"), i);
    t.mount(pane.querySelector(".pane-body"), {
      copy,
      toast,
      focus: () => focusPane(i),
      close: () => closePane(i),
    });
  });
}

const ecosystemTheme = { skin: "default", mode: "light", palette: "a" };
const skinNames = {
  default: "Toolshed",
  cyberpunk: "Cyberpunk",
  discord: "Discord",
  "solo-leveling": "Solo Leveling",
  "xbox-360": "Xbox 360",
  "windows-xp": "Windows XP",
  "piece-ocean": "One Piece Ocean",
  "kaiju-war": "Kaiju War",
};
const validSkins = Object.keys(skinNames);
const paletteNames = {
  a: ["Orange", "f97316"],
  b: ["Rose", "d94675"],
  c: ["Graphite", "64748b"],
  d: ["Lagoon", "0892b2"],
};
function loadEcosystemTheme() {
  try {
    const v = JSON.parse(
      localStorage.getItem("toolshed:ecosystem-theme") || "{}",
    );
    if (validSkins.includes(v.skin)) ecosystemTheme.skin = v.skin;
    if (["light", "dark"].includes(v.mode)) ecosystemTheme.mode = v.mode;
    if (["a", "b", "c", "d"].includes(v.palette))
      ecosystemTheme.palette = v.palette;
  } catch {}
}
function applyEcosystemTheme() {
  const isDark = ecosystemTheme.mode === "dark";

  // 1. Update all the things
  document.querySelectorAll(".toolsheed-icon").forEach((e, i) => {
    e.src = isDark ? "./favicon-dark.svg" : "./favicon-light.svg";
  });

  // 2. Update the Browser Tab Favicon
  const faviconLink = document.querySelector("link[rel='icon']");
  if (faviconLink) {
    faviconLink.href = isDark ? "./favicon-dark.svg" : "./favicon-light.svg";
  }

  // 3. Rest of your theme logic (classes, body, etc.)
  document.body.classList.remove(
    ...validSkins.map((v) => `skin-${v}`),
    "theme-light",
    "theme-dark",
    "palette-a",
    "palette-b",
    "palette-c",
    "palette-d",
  );
  document.body.classList.add(
    `skin-${ecosystemTheme.skin}`,
    `theme-${ecosystemTheme.mode}`,
    `palette-${ecosystemTheme.palette}`,
  );
  localStorage.setItem(
    "toolshed:ecosystem-theme",
    JSON.stringify(ecosystemTheme),
  );
}

function renderAppearance() {
  let old = $(".appearance-window");
  if (old) old.remove();
  const win = document.createElement("section");
  win.className = "appearance-window";
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", "Skins and palettes");
  win.innerHTML = `<header class="appearance-titlebar"><span>Appearance</span><button class="window-control appearance-close" aria-label="Close appearance">×</button></header><div class="appearance-body"><div class="appearance-group"><h3>Skin</h3><div class="choice-row">${Object.entries(
    skinNames,
  )
    .map(
      ([k, n]) =>
        `<button class="choice ${ecosystemTheme.skin === k ? "selected" : ""}" data-skin="${k}">${n}</button>`,
    )
    .join(
      "",
    )}</div></div><div class="appearance-group"><h3>Mode</h3><div class="choice-row"><button class="choice ${ecosystemTheme.mode === "light" ? "selected" : ""}" data-mode="light">Light</button><button class="choice ${ecosystemTheme.mode === "dark" ? "selected" : ""}" data-mode="dark">Dark</button></div></div><div class="appearance-group"><h3>Palette</h3><div class="choice-row">${Object.entries(
    paletteNames,
  )
    .map(
      ([k, [n, c]]) =>
        `<button class="choice ${ecosystemTheme.palette === k ? "selected" : ""}" data-palette="${k}"><span class="palette-swatch" style="--swatch:#${c}"></span>${n}</button>`,
    )
    .join("")}</div><div class="palette-preview"></div></div></div>`;
  document.body.append(win);
  win.querySelector(".appearance-close").onclick = () => win.remove();
  win.querySelectorAll("[data-skin]").forEach(
    (b) =>
      (b.onclick = () => {
        ecosystemTheme.skin = b.dataset.skin;
        applyEcosystemTheme();
        renderAppearance();
      }),
  );
  win.querySelectorAll("[data-mode]").forEach(
    (b) =>
      (b.onclick = () => {
        ecosystemTheme.mode = b.dataset.mode;
        applyEcosystemTheme();
        renderAppearance();
      }),
  );
  win.querySelectorAll("[data-palette]").forEach(
    (b) =>
      (b.onclick = () => {
        ecosystemTheme.palette = b.dataset.palette;
        applyEcosystemTheme();
        renderAppearance();
      }),
  );
  makeDraggable(win, win.querySelector(".appearance-titlebar"), -1);
}
function loadState() {
  const hash = location.hash.slice(2);
  if (hash) {
    panes = hash
      .split("+")
      .map((x) => x.replace("!", ""))
      .filter((x) => byId(x));
    const i = hash.split("+").findIndex((x) => x.endsWith("!"));
    focused = i >= 0 ? i : panes.length - 1;
  } else {
    try {
      panes = JSON.parse(sessionStorage.getItem(storeKey) || "[]").filter(
        (id) => byId(id),
      );
    } catch {
      panes = [];
    }
  }
}
$("#search").oninput = (e) => renderList(e.target.value);
$("#theme-toggle").onclick = () => {
  ecosystemTheme.mode = ecosystemTheme.mode === "light" ? "dark" : "light";
  applyEcosystemTheme();
};
$("#appearance-toggle").onclick = renderAppearance;
const applyTheme = () => {};
$("#clear-workspace").onclick = () => {
  if (confirm("Clear workspace and tool inputs?")) {
    Object.keys(sessionStorage)
      .filter((k) => k.startsWith("toolshed:"))
      .forEach((k) => sessionStorage.removeItem(k));
    panes = [];
    focused = 0;
    render();
    toast("Workspace cleared");
  }
};
$("#mobile-menu").onclick = () => $("#sidebar").classList.toggle("open");
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    $("#search").focus();
  }
  if (e.key === "Escape") {
    $("#search").value = "";
    renderList("");
    $("#search").blur();
    const a = $(".appearance-window");
    if (a) a.remove();
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "x" && panes.length)
    closePane(focused);
});
loadEcosystemTheme();
loadState();
render();
applyEcosystemTheme();
