const STORAGE_KEY = "toolshed:markdown";
const EXAMPLE = `# Welcome to Markdown\n\nWrite **bold**, *italic*, ~~strikethrough~~, and \`inline code\`.\n\n## Lists\n\n- Draft ideas\n- Share notes\n\n> Markdown stays in your browser.\n\n| Feature | Status |\n| --- | --- |\n| Live preview | Ready |\n| Safe rendering | Ready |\n\n[Learn Markdown](https://www.markdownguide.org/)`;

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
      char
    ],
  );

/** Mount the Markdown editor and live preview inside `el`. */
export function mountMarkdown(el, ctx = {}) {
  if (!el) return () => {};

  el.innerHTML = `
    <section class="md-root" data-view="editor">
      <div class="tool-intro"><h2>Markdown Editor &amp; Preview</h2><p>Write Markdown with a live, sanitized preview. Your draft stays in this browser tab.</p></div>
      <div class="md-toolbar" role="toolbar" aria-label="Markdown formatting">
        <button class="md-tool" type="button" data-format="bold" title="Bold (Ctrl/Cmd+B)" aria-label="Bold"><strong>B</strong></button>
        <button class="md-tool" type="button" data-format="italic" title="Italic (Ctrl/Cmd+I)" aria-label="Italic"><em>I</em></button>
        <button class="md-tool" type="button" data-format="strike" title="Strikethrough" aria-label="Strikethrough"><s>S</s></button>
        <button class="md-tool" type="button" data-format="heading" title="Heading" aria-label="Heading">H</button>
        <button class="md-tool" type="button" data-format="link" title="Link (Ctrl/Cmd+K)" aria-label="Link">Link</button>
        <button class="md-tool" type="button" data-format="image" title="Image" aria-label="Image">Image</button>
        <button class="md-tool" type="button" data-format="inline-code" title="Inline code" aria-label="Inline code">&lt;/&gt;</button>
        <button class="md-tool" type="button" data-format="code-block" title="Code block" aria-label="Code block">Code block</button>
        <button class="md-tool" type="button" data-format="quote" title="Blockquote" aria-label="Blockquote">Quote</button>
        <button class="md-tool" type="button" data-format="ul" title="Unordered list (Ctrl/Cmd+Shift+8)" aria-label="Unordered list">• List</button>
        <button class="md-tool" type="button" data-format="ol" title="Ordered list (Ctrl/Cmd+Shift+9)" aria-label="Ordered list">1. List</button>
        <button class="md-tool" type="button" data-format="hr" title="Horizontal rule" aria-label="Horizontal rule">Rule</button>
        <button class="md-tool" type="button" data-format="table" title="Table" aria-label="Table">Table</button>
      </div>
      <div class="md-view-switch" role="group" aria-label="Choose Markdown view">
        <button class="btn md-view-btn" type="button" data-view-button="editor" aria-pressed="true">Editor</button>
        <button class="btn secondary md-view-btn" type="button" data-view-button="preview" aria-pressed="false">Preview</button>
      </div>
      <div class="md-options">
        <label><input class="md-allow-html" type="checkbox"> Allow HTML in preview</label>
        <span class="md-note">Preview updates after a short pause while typing.</span>
      </div>
      <div class="md-editors">
        <section class="md-pane" data-pane="editor" aria-label="Markdown editor">
          <div class="md-pane-head"><span>Editor</span><span class="md-note">Markdown source</span></div>
          <textarea class="textarea md-editor" spellcheck="false" aria-label="Markdown source" placeholder="Type Markdown here…"></textarea>
        </section>
        <section class="md-pane" data-pane="preview" aria-label="Rendered preview">
          <div class="md-pane-head"><span>Preview</span><button class="copy-btn md-copy-html" type="button">Copy HTML</button></div>
          <div class="md-preview" aria-live="polite"></div>
        </section>
      </div>
      <div class="md-counts"><span class="md-stats">0 words · 0 characters · 0 min read</span><span class="md-status status" role="status" aria-live="polite"></span></div>
      <div class="md-actions">
        <div class="md-actions-group">
          <button class="btn md-copy-markdown" type="button">Copy Markdown</button>
          <button class="btn secondary md-load-example" type="button">Load example</button>
        </div>
        <div class="md-actions-group">
          <button class="btn secondary md-download-md" type="button">Download .md</button>
          <button class="btn secondary md-download-html" type="button">Download .html</button>
        </div>
      </div>
      <details class="md-shortcuts">
        <summary>Keyboard shortcuts</summary>
        <div class="md-shortcuts-content"><table><thead><tr><th>Action</th><th>Shortcut</th></tr></thead><tbody>
          <tr><td>Bold / italic / link</td><td>Ctrl/Cmd+B / I / K</td></tr>
          <tr><td>Code block</td><td>Ctrl/Cmd+Shift+C</td></tr>
          <tr><td>Unordered / ordered list</td><td>Ctrl/Cmd+Shift+8 / 9</td></tr>
        </tbody></table></div>
      </details>
    </section>`;

  const root = el.querySelector(".md-root");
  const editor = el.querySelector(".md-editor");
  const preview = el.querySelector(".md-preview");
  const status = el.querySelector(".md-status");
  const allowHtml = el.querySelector(".md-allow-html");
  const stats = el.querySelector(".md-stats");
  const listeners = [];
  let renderTimer = null;
  let persistTimer = null;
  let scrollResumeTimer = null;
  let programmaticScrollTimer = null;
  let objectUrlTimer = null;
  let renderedHtml = "";
  let destroyed = false;
  let pendingScrollSync = null;
  let programmaticScrollTarget = null;

  const listen = (node, type, handler, options) => {
    node.addEventListener(type, handler, options);
    listeners.push(() => node.removeEventListener(type, handler, options));
  };
  const setStatus = (message = "", kind = "") => {
    status.className = `md-status status${kind ? ` ${kind}` : ""}`;
    status.textContent = message;
  };
  const schedulePersist = () => {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      try {
        window.sessionStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ source: editor.value, allowHtml: allowHtml.checked }),
        );
      } catch {
        // Storage can be unavailable in private or restricted browsing contexts.
      }
    }, 500);
  };
  const updateStats = () => {
    const text = editor.value.trim();
    const words = text ? text.split(/\s+/u).length : 0;
    const minutes = words ? Math.ceil(words / 200) : 0;
    stats.textContent = `${words.toLocaleString()} ${words === 1 ? "word" : "words"} · ${editor.value.length.toLocaleString()} characters · ${minutes} min read`;
  };

  const getLibraries = () => {
    const markedLib = window.marked;
    const purifier = window.DOMPurify;
    const markedApi = markedLib && (typeof markedLib.parse === "function" ? markedLib : markedLib.marked);
    if (!markedApi || typeof markedApi.parse !== "function" || !purifier || typeof purifier.sanitize !== "function") {
      return null;
    }
    return { markedApi, purifier };
  };

  const renderNow = () => {
    if (destroyed) return;
    const libraries = getLibraries();
    if (!libraries) {
      renderedHtml = "";
      preview.replaceChildren();
      const message = document.createElement("div");
      message.className = "md-lib-warning";
      message.textContent = "Markdown preview is unavailable because the required marked and DOMPurify libraries did not load. Your source is safe and remains editable; no unsanitized preview fallback is used.";
      preview.append(message);
      setStatus("Preview libraries unavailable", "bad");
      return;
    }

    try {
      const { markedApi, purifier } = libraries;
      const renderer = new markedApi.Renderer();
      if (!allowHtml.checked) {
        renderer.html = (token) => {
          const raw = typeof token === "string" ? token : token?.text ?? "";
          return escapeHtml(raw);
        };
      }
      const parsed = markedApi.parse(editor.value, {
        gfm: true,
        breaks: false,
        pedantic: false,
        renderer,
      });
      const sanitized = purifier.sanitize(parsed, {
        USE_PROFILES: { html: true },
        ADD_ATTR: ["target", "rel"],
      });
      // Parse sanitized output while inert, and prevent preview images from
      // issuing implicit requests to remote or same-origin URLs.
      const inert = document.createElement("template");
      inert.innerHTML = sanitized;
      for (const image of inert.content.querySelectorAll("img[src]")) {
        const src = image.getAttribute("src") || "";
        if (!/^data:image\/(?:png|gif|jpe?g|webp);base64,/i.test(src)) {
          image.removeAttribute("src");
        }
      }
      preview.replaceChildren(inert.content.cloneNode(true));
      for (const link of preview.querySelectorAll("a[href]")) {
        const href = link.getAttribute("href") || "";
        const safeProtocol = /^(https?:|mailto:|tel:)/i.test(href) || /^(\/|\.\/|\.\.\/|#|\?)/.test(href);
        if (!safeProtocol) {
          link.removeAttribute("href");
          link.removeAttribute("target");
          link.removeAttribute("rel");
          continue;
        }
        link.setAttribute("target", "_blank");
        link.setAttribute("rel", "noopener noreferrer");
      }
      renderedHtml = preview.innerHTML;
      setStatus("Preview updated", "good");
    } catch (error) {
      renderedHtml = "";
      preview.replaceChildren();
      const message = document.createElement("div");
      message.className = "md-lib-warning";
      message.textContent = "The Markdown preview could not be rendered. Check the source and try again.";
      preview.append(message);
      setStatus("Could not render Markdown", "bad");
      if (typeof ctx.error === "function") {
        try {
          ctx.error("Could not render Markdown", error?.message || "Please check the Markdown source.");
        } catch {
          // Error reporting must not break the editor.
        }
      }
    }
  };
  const scheduleRender = () => {
    clearTimeout(renderTimer);
    setStatus("Preview updating…");
    renderTimer = setTimeout(renderNow, editor.value.length > 200 * 1024 ? 500 : 150);
  };
  const scheduleAll = () => {
    updateStats();
    schedulePersist();
    scheduleRender();
  };

  const replaceSelection = (text, selectionStart, selectionEnd) => {
    const start = editor.selectionStart;
    editor.setRangeText(text, start, editor.selectionEnd, "select");
    const base = editor.selectionStart;
    if (Number.isFinite(selectionStart) && Number.isFinite(selectionEnd)) {
      editor.setSelectionRange(base + selectionStart, base + selectionEnd);
    }
    editor.focus();
    scheduleAll();
  };
  const wrapSelection = (before, after, placeholder = "text") => {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selected = editor.value.slice(start, end);
    const content = selected || placeholder;
    const insertion = `${before}${content}${after}`;
    replaceSelection(insertion, before.length, before.length + content.length);
  };
  const transformLines = (prefix, fallback = "List item") => {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selected = editor.value.slice(start, end);
    const content = selected || fallback;
    const lines = content.split("\n");
    const formatted = lines.map((line) => `${prefix}${line}`).join("\n");
    replaceSelection(formatted, 0, formatted.length);
  };
  const applyFormat = (format) => {
    const selection = editor.value.slice(editor.selectionStart, editor.selectionEnd);
    switch (format) {
      case "bold": wrapSelection("**", "**"); break;
      case "italic": wrapSelection("*", "*"); break;
      case "strike": wrapSelection("~~", "~~"); break;
      case "heading": transformLines("## ", "Heading"); break;
      case "link": {
        const hadSelection = editor.selectionStart !== editor.selectionEnd;
        const selected = selection || "text";
        const insertion = `[${selected}](url)`;
        replaceSelection(insertion, hadSelection ? selected.length + 3 : 1, hadSelection ? selected.length + 6 : 1 + selected.length);
        break;
      }
      case "image": {
        const start = editor.selectionStart;
        const alt = selection || "alt text";
        const insertion = `![${alt}](image-url)`;
        replaceSelection(insertion, alt.length + 4, alt.length + 13);
        break;
      }
      case "inline-code": wrapSelection("`", "`", "code"); break;
      case "code-block": {
        const start = editor.selectionStart;
        const selected = selection || "code";
        const fence = selected.includes("```") ? "````" : "```";
        const insertion = `${fence}\n${selected}\n${fence}`;
        replaceSelection(insertion, fence.length + 1, fence.length + 1 + selected.length);
        break;
      }
      case "quote": transformLines("> ", "Quote"); break;
      case "ul": transformLines("- "); break;
      case "ol": {
        const start = editor.selectionStart;
        const end = editor.selectionEnd;
        const selected = editor.value.slice(start, end) || "List item";
        const formatted = selected.split("\n").map((line, index) => `${index + 1}. ${line}`).join("\n");
        replaceSelection(formatted, 0, formatted.length);
        break;
      }
      case "hr": {
        const pad = editor.value && editor.selectionStart > 0 && editor.value[editor.selectionStart - 1] !== "\n" ? "\n\n" : "";
        replaceSelection(`${pad}---\n`, pad.length, pad.length + 3);
        break;
      }
      case "table": {
        const table = "| Column 1 | Column 2 |\n| --- | --- |\n| Value | Value |";
        replaceSelection(table, 2, 10);
        break;
      }
      default: return;
    }
  };

  const setMobileView = (view) => {
    root.dataset.view = view;
    for (const button of root.querySelectorAll("[data-view-button]")) {
      const active = button.dataset.viewButton === view;
      button.setAttribute("aria-pressed", String(active));
      button.classList.toggle("secondary", !active);
    }
  };
  const doCopy = (value, label) => {
    if (typeof ctx.copy !== "function") {
      if (typeof ctx.toast === "function") ctx.toast("Copy is unavailable");
      return;
    }
    try {
      const result = ctx.copy(value);
      if (result && typeof result.then === "function") {
        result.then(() => ctx.toast?.(`${label} copied`)).catch(() => ctx.toast?.("Copy failed"));
      } else {
        ctx.toast?.(`${label} copied`);
      }
    } catch {
      ctx.toast?.("Copy failed");
    }
  };
  const download = (filename, contents, mime) => {
    try {
      const blob = new Blob([contents], { type: mime });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.hidden = true;
      root.append(anchor);
      anchor.click();
      anchor.remove();
      clearTimeout(objectUrlTimer);
      objectUrlTimer = setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      ctx.toast?.("Download could not be created");
    }
  };
  const syncScroll = (source, target) => {
    if (destroyed) return;
    if (programmaticScrollTarget === source) {
      programmaticScrollTarget = null;
      clearTimeout(programmaticScrollTimer);
      return;
    }
    pendingScrollSync = { source, target };
    clearTimeout(scrollResumeTimer);
    scrollResumeTimer = setTimeout(() => {
      const pending = pendingScrollSync;
      pendingScrollSync = null;
      if (!pending || destroyed) return;
      const sourceRange = pending.source.scrollHeight - pending.source.clientHeight;
      const targetRange = pending.target.scrollHeight - pending.target.clientHeight;
      if (sourceRange <= 0 || targetRange <= 0) return;
      const ratio = pending.source.scrollTop / sourceRange;
      programmaticScrollTarget = pending.target;
      pending.target.scrollTop = ratio * targetRange;
      clearTimeout(programmaticScrollTimer);
      programmaticScrollTimer = setTimeout(() => {
        if (programmaticScrollTarget === pending.target) programmaticScrollTarget = null;
      }, 100);
    }, 500);
  };

  listen(editor, "input", scheduleAll);
  listen(allowHtml, "change", () => {
    schedulePersist();
    scheduleRender();
  });
  listen(root, "click", (event) => {
    const button = event.target.closest("button");
    if (!button || !root.contains(button)) return;
    if (button.dataset.format) {
      applyFormat(button.dataset.format);
      return;
    }
    if (button.dataset.viewButton) {
      setMobileView(button.dataset.viewButton);
      return;
    }
    if (button.classList.contains("md-copy-markdown")) doCopy(editor.value, "Markdown");
    else if (button.classList.contains("md-copy-html")) {
      if (renderTimer) {
        clearTimeout(renderTimer);
        renderTimer = null;
        renderNow();
      }
      if (renderedHtml) doCopy(renderedHtml, "HTML");
      else if (!getLibraries()) ctx.toast?.("HTML copy requires the preview libraries");
    } else if (button.classList.contains("md-load-example")) {
      editor.value = EXAMPLE;
      scheduleAll();
      editor.focus();
    } else if (button.classList.contains("md-download-md")) {
      download("markdown.md", editor.value, "text/markdown;charset=utf-8");
    } else if (button.classList.contains("md-download-html")) {
      if (renderTimer) {
        clearTimeout(renderTimer);
        renderTimer = null;
        renderNow();
      }
      if (!getLibraries()) {
        ctx.toast?.("HTML download requires the preview libraries");
        return;
      }
      if (renderedHtml) {
        const page = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Markdown export</title></head><body>\n${renderedHtml}\n</body></html>`;
        download("markdown.html", page, "text/html;charset=utf-8");
      }
    }
  });
  listen(editor, "keydown", (event) => {
    const mod = event.ctrlKey || event.metaKey;
    if (!mod) return;
    let format = null;
    if (event.shiftKey && event.key.toLowerCase() === "c") format = "code-block";
    else if (event.shiftKey && ["7", "&"].includes(event.key)) format = "ol";
    else if (event.shiftKey && ["8", "*"].includes(event.key)) format = "ul";
    else if (!event.shiftKey && event.key.toLowerCase() === "b") format = "bold";
    else if (!event.shiftKey && event.key.toLowerCase() === "i") format = "italic";
    else if (!event.shiftKey && event.key.toLowerCase() === "k") format = "link";
    if (format) {
      event.preventDefault();
      applyFormat(format);
    }
  });
  listen(editor, "scroll", () => syncScroll(editor, preview), { passive: true });
  listen(preview, "scroll", () => syncScroll(preview, editor), { passive: true });

  try {
    const saved = window.sessionStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          editor.value = typeof parsed.source === "string" ? parsed.source : "";
          allowHtml.checked = parsed.allowHtml === true;
        } else {
          editor.value = saved;
        }
      } catch {
        editor.value = saved;
      }
    }
  } catch {
    // Continue with a blank editor if session storage is unavailable.
  }
  updateStats();
  renderNow();

  return () => {
    if (destroyed) return;
    destroyed = true;
    for (const removeListener of listeners) removeListener();
    clearTimeout(renderTimer);
    clearTimeout(persistTimer);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ source: editor.value, allowHtml: allowHtml.checked }));
    } catch {
      // Storage can be unavailable in private or restricted browsing contexts.
    }
    clearTimeout(scrollResumeTimer);
    clearTimeout(programmaticScrollTimer);
    clearTimeout(objectUrlTimer);
  };
}
