import { categories, tools } from "./tools/registry.js";

const $ = (selector) => document.querySelector(selector);
const storeKey = "toolshed:workspace";
const geometryKey = "toolshed:geometry";
let panes = [];
let focused = 0;
let cleanups = [];
let geometry = readGeometry();
const byId = (id) => tools.find((tool) => tool.id === id);

function esc(value = "") {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}
function toast(message) {
  const item = document.createElement("div");
  item.className = "toast";
  item.textContent = message;
  $("#toasts").append(item);
  window.setTimeout(() => item.remove(), 2500);
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(String(text));
    toast("Copied to clipboard");
  } catch {
    toast("Copy unavailable — select the text manually");
  }
}
function readGeometry() {
  try {
    const value = JSON.parse(sessionStorage.getItem(geometryKey) || "{}");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}
function saveGeometry(index, rect) {
  geometry[index] = {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
  };
  sessionStorage.setItem(geometryKey, JSON.stringify(geometry));
}
function workspaceSize() {
  const workspace = $("#workspace");
  return {
    width: Math.max(320, workspace.clientWidth),
    height: Math.max(300, workspace.clientHeight),
  };
}
function clampRect(rect) {
  const bounds = workspaceSize();
  const left = Math.max(
    8,
    Math.min(Number(rect.left) || 8, Math.max(8, bounds.width - 280)),
  );
  const top = Math.max(
    8,
    Math.min(Number(rect.top) || 8, Math.max(8, bounds.height - 220)),
  );
  const maxWidth = Math.max(280, bounds.width - left - 8);
  const maxHeight = Math.max(220, bounds.height - top - 8);
  return {
    left,
    top,
    width: Math.max(
      280,
      Math.min(Number(rect.width) || Math.min(620, maxWidth), maxWidth),
    ),
    height: Math.max(
      220,
      Math.min(Number(rect.height) || Math.min(680, maxHeight), maxHeight),
    ),
  };
}
function windowGeometry(index) {
  const bounds = workspaceSize();
  const fallback = {
    left: 24 + index * 38,
    top: 24 + index * 32,
    width: Math.min(620, Math.max(280, bounds.width - 48)),
    height: Math.min(680, Math.max(220, bounds.height - 48)),
  };
  return clampRect({ ...fallback, ...(geometry[index] || {}) });
}
function applyGeometry(pane, rect) {
  pane.style.left = `${rect.left}px`;
  pane.style.top = `${rect.top}px`;
  pane.style.width = `${rect.width}px`;
  pane.style.height = `${rect.height}px`;
  const east = pane.querySelector(".pane-resize-e");
  const south = pane.querySelector(".pane-resize-s");
  const corner = pane.querySelector(".pane-resize-se");
  if (east) {
    east.setAttribute("role", "separator");
    east.setAttribute("aria-orientation", "vertical");
    east.setAttribute("aria-valuemin", "280");
    east.setAttribute("aria-valuenow", String(Math.round(rect.width)));
    east.setAttribute(
      "aria-valuemax",
      String(Math.max(280, workspaceSize().width - rect.left - 8)),
    );
  }
  if (south) {
    south.setAttribute("role", "separator");
    south.setAttribute("aria-orientation", "horizontal");
    south.setAttribute("aria-valuemin", "220");
    south.setAttribute("aria-valuenow", String(Math.round(rect.height)));
    south.setAttribute(
      "aria-valuemax",
      String(Math.max(220, workspaceSize().height - rect.top - 8)),
    );
  }
  if (corner)
    corner.setAttribute(
      "aria-label",
      `Resize window, ${Math.round(rect.width)} by ${Math.round(rect.height)} pixels`,
    );
}
function persist() {
  sessionStorage.setItem(storeKey, JSON.stringify(panes));
  const hash = panes
    .map((id, index) => id + (index === focused ? "!" : ""))
    .join("+");
  history.replaceState(null, "", hash ? `#/${hash}` : "#/");
}
function openTool(id, index = null) {
  if (!byId(id)) return;
  if (index === null) index = panes.length < 3 ? panes.length : focused;
  if (panes[index] === id) {
    focused = index;
    updateFocus();
    return;
  }
  panes[index] = id;
  focused = index;
  persist();
  render();
}
function closePane(index) {
  panes.splice(index, 1);
  const nextGeometry = {};
  Object.keys(geometry).forEach((key) => {
    const oldIndex = Number(key);
    if (oldIndex < index) nextGeometry[oldIndex] = geometry[key];
    else if (oldIndex > index) nextGeometry[oldIndex - 1] = geometry[key];
  });
  geometry = nextGeometry;
  sessionStorage.setItem(geometryKey, JSON.stringify(geometry));
  focused = panes.length
    ? Math.max(
        0,
        Math.min(focused > index ? focused - 1 : focused, panes.length - 1),
      )
    : 0;
  persist();
  render();
}
function focusPane(index) {
  if (index < 0 || index >= panes.length) return;
  focused = index;
  persist();
  updateFocus();
}
function updateFocus() {
  document.querySelectorAll(".pane").forEach((pane, index) => {
    pane.classList.toggle("focused", index === focused);
    pane.style.zIndex = String(index === focused ? 30 : 10 + index);
  });
  renderList($("#search").value);
}
function renderList(filter = "") {
  const list = $("#tool-list");
  list.innerHTML = "";
  const query = filter.trim().toLowerCase();
  for (const category of categories) {
    const matches = tools.filter(
      (tool) =>
        tool.category === category &&
        (!query ||
          (tool.name + " " + tool.keywords).toLowerCase().includes(query)),
    );
    if (!matches.length) continue;
    const heading = document.createElement("div");
    heading.className = "category";
    heading.textContent = category;
    list.append(heading);
    for (const tool of matches) {
      const button = document.createElement("button");
      button.className =
        "tool-item" + (panes[focused] === tool.id ? " active" : "");
      button.type = "button";
      button.id = `tool-option-${tool.id}`;
      button.setAttribute("role", "option");
      button.setAttribute(
        "aria-selected",
        panes[focused] === tool.id ? "true" : "false",
      );
      button.draggable = true;
      button.innerHTML = `<span class="tool-symbol"><i class="${esc(tool.icon)}" aria-hidden="true"></i></span><span>${esc(tool.name)}</span>`;
      button.addEventListener("click", () => {
        openTool(tool.id);
        $("#sidebar").classList.remove("open");
      });
      button.addEventListener("dragstart", (event) => {
        event.dataTransfer.setData("text/toolshed-tool", tool.id);
        event.dataTransfer.effectAllowed = "copy";
      });
      list.append(button);
    }
  }
  list.setAttribute(
    "aria-activedescendant",
    list.querySelector(`#tool-option-${CSS.escape(panes[focused] || "")}`)
      ?.id ||
      list.querySelector(".tool-item")?.id ||
      "",
  );
}
function windowGeometryFromPane(pane) {
  return clampRect({
    left: pane.offsetLeft,
    top: pane.offsetTop,
    width: pane.offsetWidth,
    height: pane.offsetHeight,
  });
}
function bindWindowDrag(pane, handle, index) {
  let start = null;
  handle.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    start = { x: event.clientX, y: event.clientY, rect: windowGeometry(index) };
    handle.setPointerCapture(event.pointerId);
    focusPane(index);
  });
  handle.addEventListener("pointermove", (event) => {
    if (!start) return;
    const rect = clampRect({
      ...start.rect,
      left: start.rect.left + event.clientX - start.x,
      top: start.rect.top + event.clientY - start.y,
    });
    applyGeometry(pane, rect);
  });
  const finish = (event) => {
    if (!start) return;
    saveGeometry(index, windowGeometryFromPane(pane));
    start = null;
    try {
      handle.releasePointerCapture(event.pointerId);
    } catch {}
  };
  handle.addEventListener("pointerup", finish);
  handle.addEventListener("pointercancel", finish);
}
function bindResize(pane, handle, index, axes) {
  let start = null;
  const persistCurrent = () =>
    saveGeometry(index, windowGeometryFromPane(pane));
  handle.addEventListener("pointerdown", (event) => {
    if (window.matchMedia("(max-width: 720px)").matches) return;
    event.preventDefault();
    event.stopPropagation();
    start = {
      x: event.clientX,
      y: event.clientY,
      rect: windowGeometryFromPane(pane),
    };
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener("pointermove", (event) => {
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const rect = { ...start.rect };
    if (axes.includes("x")) rect.width += dx;
    if (axes.includes("y")) rect.height += dy;
    applyGeometry(pane, clampRect(rect));
  });
  const finish = (event) => {
    if (!start) return;
    persistCurrent();
    start = null;
    try {
      handle.releasePointerCapture(event.pointerId);
    } catch {}
  };
  handle.addEventListener("pointerup", finish);
  handle.addEventListener("pointercancel", finish);
  handle.addEventListener("keydown", (event) => {
    const step = event.shiftKey ? 40 : 12;
    const rect = windowGeometryFromPane(pane);
    let handled = true;
    if (event.key === "ArrowLeft" && axes.includes("x")) rect.width -= step;
    else if (event.key === "ArrowRight" && axes.includes("x"))
      rect.width += step;
    else if (event.key === "ArrowUp" && axes.includes("y")) rect.height -= step;
    else if (event.key === "ArrowDown" && axes.includes("y"))
      rect.height += step;
    else if (event.key === "Home") {
      if (axes.includes("x")) rect.width = 280;
      if (axes.includes("y")) rect.height = 220;
    } else if (event.key === "End") {
      if (axes.includes("x"))
        rect.width = workspaceSize().width - rect.left - 8;
      if (axes.includes("y"))
        rect.height = workspaceSize().height - rect.top - 8;
    } else handled = false;
    if (handled) {
      event.preventDefault();
      applyGeometry(pane, clampRect(rect));
      persistCurrent();
    }
  });
}
function render() {
  cleanups.forEach((cleanup) => {
    try {
      cleanup();
    } catch {}
  });
  cleanups = [];
  renderList($("#search").value);
  const workspace = $("#workspace");
  workspace.innerHTML = "";
  workspace.classList.toggle("has-windows", panes.length > 0);
  if (!panes.length) {
    workspace.innerHTML = `<section class="empty-state"><div class="empty-mark"><img src="./favicon-light.svg" class="toolsheed-icon" alt="Toolshed"></div><h1>No tools open</h1><p>Pick a tool from the sidebar, or press Ctrl+K (Cmd+K) to search.</p><div class="suggestions">${["json", "base64", "word"].map((id) => `<button class="suggestion" data-open="${id}" type="button">${esc(byId(id)?.name || id)}</button>`).join("")}</div></section>`;
    workspace
      .querySelectorAll("[data-open]")
      .forEach((button) =>
        button.addEventListener("click", () => openTool(button.dataset.open)),
      );
    return;
  }
  panes.forEach((id, index) => {
    const tool = byId(id);
    if (!tool) return;
    const pane = document.createElement("section");
    pane.className = "pane" + (index === focused ? " focused" : "");
    pane.tabIndex = 0;
    pane.dataset.index = String(index);
    pane.setAttribute("aria-label", `${tool.name} window`);
    pane.style.zIndex = String(index === focused ? 30 : 10 + index);
    const rect = windowGeometry(index);
    pane.innerHTML = `<header class="pane-header" role="toolbar" aria-label="${esc(tool.name)} actions"><span class="pane-title"><i class="${esc(tool.icon)}" aria-hidden="true"></i><span>${esc(tool.name)}</span></span><div class="pane-head-actions"><button class="window-control pane-minimize" type="button" title="Minimize window" aria-label="Minimize ${esc(tool.name)}">−</button><button class="window-control pane-focus" type="button" title="Focus window" aria-label="Focus ${esc(tool.name)}">◎</button><button class="window-control pane-close" type="button" title="Close window" aria-label="Close ${esc(tool.name)}">×</button></div></header><div class="pane-body"></div><button class="pane-resize-handle pane-resize-e" type="button" data-axis="x" aria-label="Resize window width" title="Drag or use arrow keys to resize width"></button><button class="pane-resize-handle pane-resize-s" type="button" data-axis="y" aria-label="Resize window height" title="Drag or use arrow keys to resize height"></button><button class="pane-resize-handle pane-resize-se" type="button" data-axis="xy" aria-label="Resize window" title="Drag or use arrow keys to resize"></button>`;
    applyGeometry(pane, rect);
    pane.addEventListener("pointerdown", () => {
      if (focused !== index) focusPane(index);
    });
    pane.addEventListener("focusin", (event) => {
      if (!event.target.closest(".pane-resize-handle") && focused !== index)
        focusPane(index);
    });
    pane.querySelector(".pane-focus").addEventListener("click", (event) => {
      event.stopPropagation();
      focusPane(index);
    });
    pane.querySelector(".pane-close").addEventListener("click", (event) => {
      event.stopPropagation();
      closePane(index);
    });
    pane.querySelector(".pane-minimize").addEventListener("click", (event) => {
      event.stopPropagation();
      pane.classList.toggle("minimized");
    });
    pane.addEventListener("dragover", (event) => {
      event.preventDefault();
      pane.classList.add("drop-target");
    });
    pane.addEventListener("dragleave", () =>
      pane.classList.remove("drop-target"),
    );
    pane.addEventListener("drop", (event) => {
      event.preventDefault();
      pane.classList.remove("drop-target");
      const toolId = event.dataTransfer.getData("text/toolshed-tool");
      if (toolId) openTool(toolId, index);
    });
    workspace.append(pane);
    bindWindowDrag(pane, pane.querySelector(".pane-header"), index);
    pane
      .querySelectorAll(".pane-resize-handle")
      .forEach((handle) =>
        bindResize(pane, handle, index, handle.dataset.axis),
      );
    const cleanup = tool.mount(pane.querySelector(".pane-body"), {
      copy,
      toast,
      focus: () => focusPane(index),
      close: () => closePane(index),
      error: (message, hint = "Check the input and try again.") =>
        toast(`${message} — ${hint}`),
    });
    if (typeof cleanup === "function") cleanups.push(cleanup);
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
  d: ["Lagoon", "0891b2"],
};
function loadEcosystemTheme() {
  try {
    const value = JSON.parse(
      localStorage.getItem("toolshed:ecosystem-theme") || "{}",
    );
    if (validSkins.includes(value.skin)) ecosystemTheme.skin = value.skin;
    if (["light", "dark"].includes(value.mode))
      ecosystemTheme.mode = value.mode;
    if (["a", "b", "c", "d"].includes(value.palette))
      ecosystemTheme.palette = value.palette;
  } catch {}
}
function applyEcosystemTheme() {
  const dark = ecosystemTheme.mode === "dark";
  document.querySelectorAll(".toolsheed-icon").forEach((icon) => {
    icon.src = dark ? "./favicon-dark.svg" : "./favicon-light.svg";
  });
  const favicon = document.querySelector("link[rel='icon']");
  if (favicon)
    favicon.href = dark ? "./favicon-dark.svg" : "./favicon-light.svg";
  document.body.classList.remove(
    ...validSkins.map((skin) => `skin-${skin}`),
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
function makeAppearanceDraggable(windowEl, handle) {
  let start = null;
  handle.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    start = {
      x: event.clientX,
      y: event.clientY,
      left: windowEl.offsetLeft,
      top: windowEl.offsetTop,
    };
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener("pointermove", (event) => {
    if (!start) return;
    windowEl.style.left = `${Math.max(8, start.left + event.clientX - start.x)}px`;
    windowEl.style.top = `${Math.max(8, start.top + event.clientY - start.y)}px`;
  });
  handle.addEventListener("pointerup", () => {
    start = null;
  });
}
function renderAppearance() {
  document.querySelector(".appearance-window")?.remove();
  const win = document.createElement("section");
  win.className = "appearance-window";
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", "Skins and palettes");
  win.innerHTML = `<header class="appearance-titlebar"><span>Appearance</span><button class="window-control appearance-close" type="button" aria-label="Close appearance">×</button></header><div class="appearance-body"><div class="appearance-group"><h3>Skin</h3><div class="choice-row">${Object.entries(
    skinNames,
  )
    .map(
      ([key, name]) =>
        `<button class="choice ${ecosystemTheme.skin === key ? "selected" : ""}" data-skin="${key}" type="button">${name}</button>`,
    )
    .join(
      "",
    )}</div></div><div class="appearance-group"><h3>Mode</h3><div class="choice-row"><button class="choice ${ecosystemTheme.mode === "light" ? "selected" : ""}" data-mode="light" type="button">Light</button><button class="choice ${ecosystemTheme.mode === "dark" ? "selected" : ""}" data-mode="dark" type="button">Dark</button></div></div><div class="appearance-group"><h3>Palette</h3><div class="choice-row">${Object.entries(
    paletteNames,
  )
    .map(
      ([key, [name, color]]) =>
        `<button class="choice ${ecosystemTheme.palette === key ? "selected" : ""}" data-palette="${key}" type="button"><span class="palette-swatch" style="--swatch:#${color}"></span>${name}</button>`,
    )
    .join("")}</div><div class="palette-preview"></div></div></div>`;
  document.body.append(win);
  win
    .querySelector(".appearance-close")
    .addEventListener("click", () => win.remove());
  win.querySelectorAll("[data-skin]").forEach((button) =>
    button.addEventListener("click", () => {
      ecosystemTheme.skin = button.dataset.skin;
      applyEcosystemTheme();
      renderAppearance();
    }),
  );
  win.querySelectorAll("[data-mode]").forEach((button) =>
    button.addEventListener("click", () => {
      ecosystemTheme.mode = button.dataset.mode;
      applyEcosystemTheme();
      renderAppearance();
    }),
  );
  win.querySelectorAll("[data-palette]").forEach((button) =>
    button.addEventListener("click", () => {
      ecosystemTheme.palette = button.dataset.palette;
      applyEcosystemTheme();
      renderAppearance();
    }),
  );
  makeAppearanceDraggable(win, win.querySelector(".appearance-titlebar"));
}
function loadState() {
  const hash = location.hash.startsWith("#/") ? location.hash.slice(2) : "";
  if (hash) {
    const parts = hash.split("+").slice(0, 3);
    panes = parts
      .map((part) => part.replace(/!$/, ""))
      .filter((id) => byId(id));
    const active = parts.findIndex((part) => part.endsWith("!"));
    focused = panes.length
      ? active >= 0
        ? Math.min(active, panes.length - 1)
        : panes.length - 1
      : 0;
  } else {
    try {
      panes = JSON.parse(sessionStorage.getItem(storeKey) || "[]")
        .filter((id) => byId(id))
        .slice(0, 3);
    } catch {
      panes = [];
    }
    focused = panes.length ? panes.length - 1 : 0;
  }
}

$("#search").addEventListener("input", (event) =>
  renderList(event.target.value),
);
$("#tool-list").addEventListener("keydown", (event) => {
  if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
  const buttons = [...$("#tool-list").querySelectorAll(".tool-item")];
  const current = buttons.indexOf(document.activeElement);
  const next =
    event.key === "ArrowDown"
      ? Math.min(buttons.length - 1, current + 1)
      : Math.max(0, current - 1);
  if (buttons[next]) {
    event.preventDefault();
    buttons[next].focus();
  }
});
$("#theme-toggle").addEventListener("click", () => {
  ecosystemTheme.mode = ecosystemTheme.mode === "light" ? "dark" : "light";
  applyEcosystemTheme();
});
$("#appearance-toggle").addEventListener("click", renderAppearance);
$("#clear-workspace").addEventListener("click", () => {
  if (!window.confirm("Clear workspace and tool inputs?")) return;
  Object.keys(sessionStorage)
    .filter((key) => key.startsWith("toolshed:"))
    .forEach((key) => sessionStorage.removeItem(key));
  panes = [];
  geometry = {};
  focused = 0;
  render();
  toast("Workspace cleared");
});
$("#mobile-menu").addEventListener("click", () =>
  $("#sidebar").classList.toggle("open"),
);
document.addEventListener("keydown", (event) => {
  const command = event.ctrlKey || event.metaKey;
  if (command && event.key.toLowerCase() === "k") {
    event.preventDefault();
    $("#search").focus();
  }
  if (command && event.key === "/") {
    event.preventDefault();
    $("#sidebar").classList.toggle("collapsed");
  }
  if (command && event.shiftKey && event.key.toLowerCase() === "l") {
    event.preventDefault();
    ecosystemTheme.mode = ecosystemTheme.mode === "light" ? "dark" : "light";
    applyEcosystemTheme();
  }
  if (
    command &&
    event.shiftKey &&
    event.key.toLowerCase() === "x" &&
    panes.length
  ) {
    event.preventDefault();
    closePane(focused);
  }
  if (command && /^[1-3]$/.test(event.key)) {
    event.preventDefault();
    focusPane(Number(event.key) - 1);
  }
  if (event.key === "Escape") {
    const appearance = $(".appearance-window");
    if (appearance) appearance.remove();
    else if ($("#search").value) {
      $("#search").value = "";
      renderList("");
      $("#search").blur();
    } else if (panes.length)
      document.querySelector(`.pane[data-index="${focused}"]`)?.focus();
  }
});
window.addEventListener("resize", () => {
  if (window.matchMedia("(max-width: 720px)").matches) return;
  document
    .querySelectorAll(".pane")
    .forEach((pane, index) =>
      applyGeometry(pane, clampRect(windowGeometry(index))),
    );
});

loadEcosystemTheme();
loadState();
render();
applyEcosystemTheme();
