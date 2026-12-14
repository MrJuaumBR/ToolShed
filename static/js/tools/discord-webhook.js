const STORAGE_KEY = "toolshed:discord-webhook";
const CREDENTIAL_KEY = "toolshed:discord-webhook:credential";
const MAX_IMPORT_BYTES = 256 * 1024;
const SECRET_KEY = /^(?:webhook(?:_?url|_?token)?|url|token)$/i;
const SECRET_STRING = /https:\/\/(?:discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[^\s"'<>]+/gi;
const KNOWN_PAYLOAD = new Set(["content", "embeds", "tts", "username", "avatar_url"]);
const MESSAGE_METADATA = new Set([
  "id", "channel_id", "guild_id", "author", "timestamp", "edited_timestamp", "type",
  "flags", "mention_everyone", "mentions", "mention_roles", "mention_channels", "attachments",
  "reactions", "pinned", "webhook_id", "application_id", "activity", "message_reference",
  "referenced_message", "interaction", "thread", "position", "components_version",
]);

const esc = (value = "") => String(value).replace(/[&<>"']/g, (ch) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[ch]);
const clone = (value) => JSON.parse(JSON.stringify(value));
const safeStorageGet = (key) => { try { return sessionStorage.getItem(key); } catch { return null; } };
const safeStorageSet = (key, value) => { try { sessionStorage.setItem(key, value); } catch {} };
const safeStorageRemove = (key) => { try { sessionStorage.removeItem(key); } catch {} };

function validWebhookURL(value) {
  const match = String(value || "").trim().match(/^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\/(\d+)\/([A-Za-z0-9._~-]+)$/i);
  if (!match) return null;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.port || parsed.search || parsed.hash || parsed.pathname.split("/").length !== 5) return null;
    return { url: value.trim(), host: match[1], id: match[2], token: match[3] };
  } catch { return null; }
}
function parseMessageId(value) {
  const input = String(value || "").trim();
  if (/^\d{1,22}$/.test(input)) return input;
  const match = input.match(/^https:\/\/(?:www\.)?discord(?:app)?\.com\/channels\/(?:@me|\d+)\/(\d+)\/(\d+)\/?$/i);
  return match ? match[2] : null;
}
function secureObject(value) {
  if (typeof value === "string") return value.replace(SECRET_STRING, "[webhook URL omitted]");
  if (Array.isArray(value)) return value.map(secureObject);
  if (value && typeof value === "object") {
    const result = {};
    for (const [key, item] of Object.entries(value)) {
      if (SECRET_KEY.test(key) || /webhook.*(?:url|token)|(?:url|token).*webhook/i.test(key)) continue;
      result[key] = secureObject(item);
    }
    return result;
  }
  return value;
}
function defaultState() {
  return { content: "", username: "", avatar_url: "", tts: false, embeds: [], passthrough: {} };
}
function cleanText(value) { return typeof value === "string" ? value : ""; }
function safeEmbed(input = {}) {
  const embed = {
    title: cleanText(input.title), description: cleanText(input.description), url: cleanText(input.url),
    color: input.color == null ? "" : (typeof input.color === "number" ? `#${input.color.toString(16).padStart(6, "0")}` : cleanText(input.color)),
    author: {
      name: cleanText(input.author?.name), url: cleanText(input.author?.url), icon_url: cleanText(input.author?.icon_url),
    },
    footer: { text: cleanText(input.footer?.text), icon_url: cleanText(input.footer?.icon_url) },
    image: { url: cleanText(input.image?.url) }, thumbnail: { url: cleanText(input.thumbnail?.url) },
    fields: Array.isArray(input.fields) ? input.fields.slice(0, 25).map((field) => ({
      name: cleanText(field?.name), value: cleanText(field?.value), inline: Boolean(field?.inline),
    })) : [],
  };
  return embed;
}
function embedHasContent(embed) {
  return Boolean(embed.title || embed.description || embed.url || embed.color || embed.author.name || embed.footer.text || embed.image.url || embed.thumbnail.url || embed.fields.some((f) => f.name || f.value));
}
function safeURL(value) {
  if (!value) return true;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; }
}

export function mountDiscordWebhook(el, ctx) {
  const aborter = new AbortController();
  const signal = aborter.signal;
  let saveTimer = null;
  let cooldownTimer = null;
  let cooldownUntil = 0;
  let inFlight = false;
  let pendingDelete = false;
  let undoState = null;
  let state = defaultState();

  el.innerHTML = `<style>
    .dw-root{--dw-border:var(--border-color,#d8dee8);--dw-muted:var(--text-muted,#687386);--dw-panel:var(--surface-secondary,#f5f7fa);color:var(--text-color,inherit)}
    .dw-root *{box-sizing:border-box}.dw-root{display:grid;gap:1rem;min-width:0}.dw-intro h2{margin:0 0 .35rem;font-size:1.35rem}.dw-intro p,.dw-note{color:var(--dw-muted);font-size:.9rem;margin:.25rem 0}.dw-privacy{border-left:3px solid var(--accent-color,#5865f2);padding:.55rem .75rem;background:var(--dw-panel);border-radius:0 .35rem .35rem 0}
    .dw-card{border:1px solid var(--dw-border);border-radius:.65rem;padding:1rem;min-width:0}.dw-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,.9fr);gap:1rem;align-items:start}.dw-field{display:grid;gap:.3rem;margin:.6rem 0;min-width:0}.dw-field label,.dw-label{font-size:.82rem;font-weight:600}.dw-field input,.dw-field textarea,.dw-field select{font:inherit;color:inherit;background:var(--input-bg,var(--surface-color,#fff));border:1px solid var(--dw-border);border-radius:.4rem;padding:.55rem .65rem;width:100%;min-width:0}.dw-field textarea{resize:vertical;min-height:5rem}.dw-field textarea.dw-content{min-height:7rem}.dw-row{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}.dw-row>.dw-field{flex:1 1 150px}.dw-buttons{display:flex;gap:.5rem;flex-wrap:wrap;margin:.75rem 0}.dw-root button{font:inherit;cursor:pointer}.dw-root .btn,.dw-action{border:1px solid var(--dw-border);border-radius:.4rem;padding:.48rem .75rem;background:var(--accent-color,#5865f2);color:#fff}.dw-root .secondary,.dw-action.secondary{background:transparent;color:inherit}.dw-root button:disabled{opacity:.5;cursor:not-allowed}.dw-mini{padding:.25rem .5rem!important;font-size:.82rem!important}.dw-section-title{display:flex;align-items:center;justify-content:space-between;gap:.5rem}.dw-section-title h3{font-size:1rem;margin:.15rem 0}.dw-embed{border:1px solid var(--dw-border);border-radius:.55rem;padding:.75rem;margin:.65rem 0}.dw-embed h4{margin:0;font-size:.95rem}.dw-subtitle{font-size:.82rem;color:var(--dw-muted);margin:.7rem 0 .2rem}.dw-fields-list{display:grid;gap:.45rem}.dw-field-row{border:1px dashed var(--dw-border);padding:.55rem;border-radius:.4rem}.dw-field-row .dw-field{margin:.25rem 0}.dw-checkbox{display:flex;align-items:center;gap:.35rem;font-size:.85rem}.dw-validation{color:#a33434;background:rgba(190,35,35,.07);border-radius:.4rem;padding:.5rem .7rem;margin:.5rem 0;font-size:.88rem}.dw-validation:empty{display:none}.dw-status{min-height:1.2em;font-size:.88rem;color:var(--dw-muted);white-space:pre-wrap;overflow-wrap:anywhere}.dw-status.dw-good{color:#23804b}.dw-status.dw-bad{color:#a33434}.dw-note{line-height:1.45}.dw-preview{background:#36393f;border-radius:.6rem;padding:1rem;color:#dcddde;min-height:9rem;overflow-wrap:anywhere}.dw-preview-empty{color:#aaa;font-size:.9rem}.dw-message{border-left:4px solid #4f545c;padding:.1rem 0 .1rem .8rem}.dw-author{font-weight:600;color:#fff;margin-bottom:.35rem}.dw-author small{font-weight:400;color:#aaa}.dw-message-content{white-space:pre-wrap;margin:.35rem 0}.dw-embed-preview{border-left:4px solid #5865f2;background:#2f3136;padding:.7rem .8rem;margin:.55rem 0;border-radius:0 .3rem .3rem 0;max-width:38rem}.dw-embed-preview strong{display:block;color:#fff;margin-bottom:.35rem}.dw-embed-preview p{margin:.25rem 0;white-space:pre-wrap}.dw-embed-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem;margin-top:.55rem}.dw-embed-field{min-width:0;overflow-wrap:anywhere}.dw-inline{white-space:pre-wrap}.dw-image-placeholder{font-size:.8rem;color:#aaa;border:1px dashed #777;padding:.4rem;margin-top:.4rem}.dw-payload{width:100%;min-height:8rem;font:12px/1.45 ui-monospace,SFMono-Regular,Consolas,monospace}.dw-drop{transition:background .15s,border-color .15s}.dw-drop.dw-over{border-color:var(--accent-color,#5865f2);background:rgba(88,101,242,.08)}.dw-danger{background:#b23b3b!important}.dw-inline-confirm{padding:.55rem;border:1px solid #c76a6a;border-radius:.4rem;margin:.4rem 0}.dw-count{font-size:.8rem;color:var(--dw-muted);text-align:right}.dw-cooldown{color:#a33434;font-weight:600}.dw-preview-label{font-size:.78rem;color:#aaa;margin-bottom:.4rem}
    @media(max-width:720px){.dw-grid{grid-template-columns:1fr}}@media(max-width:480px){.dw-grid{grid-template-columns:1fr}.dw-card{padding:.7rem}.dw-embed-fields{grid-template-columns:1fr}.dw-row>.dw-field{flex-basis:100%}.dw-buttons>*{flex:1 1 auto}}
  </style>
  <div class="dw-root">
    <header class="dw-intro"><h2>Discord Webhook</h2><p>Compose, preview, and manage webhook messages from this tab.</p><p class="dw-privacy">Privacy: only explicit Discord actions make requests. Your webhook credential stays in this tab and is excluded from saved state and exports.</p></header>
    <div class="dw-field"><label for="dw-url">Webhook URL</label><input id="dw-url" class="dw-url" type="password" autocomplete="off" spellcheck="false" placeholder="https://discord.com/api/webhooks/…" aria-describedby="dw-url-hint"><small id="dw-url-hint" class="dw-note">Only standard discord.com or discordapp.com webhook URLs are accepted.</small></div>
    <div class="dw-grid">
      <section class="dw-card dw-composer">
        <div class="dw-field"><label for="dw-content">Message content <span class="dw-count dw-content-count">0 / 2000</span></label><textarea id="dw-content" class="dw-content" maxlength="2000" placeholder="Write a message…"></textarea></div>
        <div class="dw-row"><div class="dw-field"><label for="dw-username">Username override</label><input id="dw-username" class="dw-username" maxlength="80" placeholder="Optional"></div><div class="dw-field"><label for="dw-avatar">Avatar URL override</label><input id="dw-avatar" class="dw-avatar" type="url" placeholder="https://…"></div></div>
        <label class="dw-checkbox"><input class="dw-tts" type="checkbox"> Text-to-speech (TTS)</label>
        <div class="dw-section-title"><h3>Embeds <span class="dw-embed-count">0 / 10</span></h3><button type="button" class="btn secondary dw-add-embed dw-mini">Add embed</button></div>
        <div class="dw-embeds"></div>
        <div class="dw-validation dw-errors" role="status" aria-live="polite"></div>
        <div class="dw-buttons"><button type="button" class="btn dw-send">Send</button><button type="button" class="btn secondary dw-export">Export JSON</button><button type="button" class="btn secondary dw-copy">Copy JSON</button><button type="button" class="btn secondary dw-import">Import JSON</button><button type="button" class="btn secondary dw-undo" disabled>Undo import</button><input class="dw-file" type="file" accept="application/json,.json" hidden></div>
        <div class="dw-drop dw-card"><strong>Import a JSON file</strong><div class="dw-note">Choose a file or drop it here (maximum 256 KB).</div></div>
      </section>
      <section class="dw-card">
        <div class="dw-section-title"><h3>Live preview</h3><span class="dw-count dw-preview-content-count"></span></div>
        <div class="dw-preview" aria-live="polite"></div>
        <details class="dw-payload-details" style="margin-top:.8rem"><summary>Execute payload JSON</summary><textarea class="dw-payload" readonly spellcheck="false"></textarea></details>
        <div class="dw-section-title" style="margin-top:1rem"><h3>Webhook actions</h3></div>
        <div class="dw-field"><label for="dw-message-id">Message ID or channel-message URL</label><input id="dw-message-id" class="dw-message-id" placeholder="Snowflake or https://discord.com/channels/…"></div>
        <div class="dw-buttons"><button type="button" class="btn secondary dw-info">Fetch webhook info</button><button type="button" class="btn secondary dw-fetch">Fetch message</button><button type="button" class="btn secondary dw-edit">Edit message</button><button type="button" class="btn secondary dw-delete">Delete message</button></div>
        <div class="dw-inline-confirm" hidden><span>Delete this message? This cannot be undone.</span> <button type="button" class="btn dw-confirm-delete dw-mini dw-danger">Confirm delete</button> <button type="button" class="btn secondary dw-cancel-delete dw-mini">Cancel</button></div>
        <div class="dw-cooldown" aria-live="polite"></div><div class="dw-status" role="status" aria-live="polite"></div>
      </section>
    </div>
  </div>`;

  const q = (selector) => el.querySelector(selector);
  const composer = q(".dw-composer");
  const urlInput = q(".dw-url");
  const status = q(".dw-status");
  const errorsBox = q(".dw-errors");
  const API_BUTTONS = [".dw-send", ".dw-info", ".dw-fetch", ".dw-edit", ".dw-delete", ".dw-confirm-delete"];
  const storedCredential = safeStorageGet(CREDENTIAL_KEY);
  if (storedCredential) urlInput.value = storedCredential;
  const storedState = safeStorageGet(STORAGE_KEY);
  if (storedState) {
    try {
      const loaded = JSON.parse(storedState);
      if (loaded && typeof loaded === "object" && !Array.isArray(loaded)) state = normalizeState(loaded);
    } catch {}
  }

  function normalizeState(input) {
    const next = defaultState();
    next.content = cleanText(input.content).slice(0, 2000);
    next.username = cleanText(input.username).slice(0, 80);
    next.avatar_url = cleanText(input.avatar_url);
    next.tts = Boolean(input.tts);
    next.embeds = Array.isArray(input.embeds) ? input.embeds.slice(0, 10).map(safeEmbed) : [];
    const source = input.passthrough && typeof input.passthrough === "object" && !Array.isArray(input.passthrough) ? input.passthrough : {};
    next.passthrough = secureObject(source);
    for (const key of Object.keys(next.passthrough)) if (KNOWN_PAYLOAD.has(key)) delete next.passthrough[key];
    return next;
  }
  function persistSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const copy = { ...state, passthrough: secureObject(state.passthrough) };
      safeStorageSet(STORAGE_KEY, JSON.stringify(copy));
    }, 500);
  }
  function renderEmbedCards() {
    const list = q(".dw-embeds");
    list.innerHTML = state.embeds.map((embed, index) => `<article class="dw-embed" data-embed="${index}">
      <div class="dw-section-title"><h4>Embed ${index + 1}</h4><button type="button" class="btn secondary dw-remove-embed dw-mini">Remove</button></div>
      <div class="dw-row"><div class="dw-field"><label>Title (256)</label><input data-e="title" maxlength="256" value="${esc(embed.title)}" placeholder="Optional"></div><div class="dw-field"><label>Title URL (HTTPS)</label><input data-e="url" maxlength="2048" value="${esc(embed.url)}" placeholder="https://…"></div><div class="dw-field"><label>Color (HEX)</label><input data-e="color" maxlength="7" value="${esc(embed.color)}" placeholder="#5865F2"></div></div>
      <div class="dw-field"><label>Description (4096)</label><textarea data-e="description" maxlength="4096" placeholder="Optional">${esc(embed.description)}</textarea></div>
      <div class="dw-subtitle">Author</div><div class="dw-row"><div class="dw-field"><label>Name (256)</label><input data-e="author.name" maxlength="256" value="${esc(embed.author.name)}"></div><div class="dw-field"><label>URL (HTTPS)</label><input data-e="author.url" value="${esc(embed.author.url)}" placeholder="https://…"></div><div class="dw-field"><label>Icon URL (HTTPS)</label><input data-e="author.icon_url" value="${esc(embed.author.icon_url)}" placeholder="https://…"></div></div>
      <div class="dw-subtitle">Footer</div><div class="dw-row"><div class="dw-field"><label>Text (2048)</label><input data-e="footer.text" maxlength="2048" value="${esc(embed.footer.text)}"></div><div class="dw-field"><label>Icon URL (HTTPS)</label><input data-e="footer.icon_url" value="${esc(embed.footer.icon_url)}" placeholder="https://…"></div></div>
      <div class="dw-row"><div class="dw-field"><label>Image URL (HTTPS)</label><input data-e="image.url" value="${esc(embed.image.url)}" placeholder="https://…"></div><div class="dw-field"><label>Thumbnail URL (HTTPS)</label><input data-e="thumbnail.url" value="${esc(embed.thumbnail.url)}" placeholder="https://…"></div></div>
      <div class="dw-section-title"><h4>Fields <span class="dw-field-count">${embed.fields.length} / 25</span></h4><button type="button" class="btn secondary dw-add-field dw-mini">Add field</button></div>
      <div class="dw-fields-list">${embed.fields.map((field, fi) => `<div class="dw-field-row" data-field="${fi}"><div class="dw-section-title"><strong>Field ${fi + 1}</strong><button type="button" class="btn secondary dw-remove-field dw-mini">Remove</button></div><div class="dw-row"><div class="dw-field"><label>Name (1024)</label><input data-f="name" maxlength="1024" value="${esc(field.name)}"></div><div class="dw-field"><label>Value (1024)</label><textarea data-f="value" maxlength="1024">${esc(field.value)}</textarea></div></div><label class="dw-checkbox"><input data-f="inline" type="checkbox" ${field.inline ? "checked" : ""}> Inline</label></div>`).join("")}</div>
    </article>`).join("");
    q(".dw-embed-count").textContent = `${state.embeds.length} / 10`;
    q(".dw-add-embed").disabled = state.embeds.length >= 10;
    refresh();
  }
  function serializeCard(card) {
    const get = (name) => card.querySelector(`[data-e="${name}"]`)?.value || "";
    const embed = safeEmbed({
      title: get("title"), url: get("url"), color: get("color"), description: get("description"),
      author: { name: get("author.name"), url: get("author.url"), icon_url: get("author.icon_url") },
      footer: { text: get("footer.text"), icon_url: get("footer.icon_url") },
      image: { url: get("image.url") }, thumbnail: { url: get("thumbnail.url") },
      fields: [...card.querySelectorAll(".dw-field-row")].map((row) => ({
        name: row.querySelector('[data-f="name"]').value,
        value: row.querySelector('[data-f="value"]').value,
        inline: row.querySelector('[data-f="inline"]').checked,
      })),
    });
    return embed;
  }
  function syncState() {
    state.content = q(".dw-content").value;
    state.username = q(".dw-username").value;
    state.avatar_url = q(".dw-avatar").value;
    state.tts = q(".dw-tts").checked;
    state.embeds = [...q(".dw-embeds").querySelectorAll(".dw-embed")].map(serializeCard);
  }
  function buildPayload() {
    const payload = secureObject(state.passthrough || {});
    for (const key of Object.keys(payload)) if (KNOWN_PAYLOAD.has(key)) delete payload[key];
    if (state.content !== "") payload.content = state.content;
    const embeds = state.embeds.filter(embedHasContent).map((source) => {
      const embed = {};
      if (source.title) embed.title = source.title;
      if (source.description) embed.description = source.description;
      if (source.url) embed.url = source.url;
      if (source.color) {
        const hex = source.color.replace(/^#/, "");
        embed.color = Number.parseInt(hex.length === 3 ? [...hex].map((part) => part + part).join("") : hex, 16);
      }
      if (source.author.name) {
        embed.author = { name: source.author.name };
        if (source.author.url) embed.author.url = source.author.url;
        if (source.author.icon_url) embed.author.icon_url = source.author.icon_url;
      }
      if (source.footer.text) {
        embed.footer = { text: source.footer.text };
        if (source.footer.icon_url) embed.footer.icon_url = source.footer.icon_url;
      }
      if (source.image.url) embed.image = { url: source.image.url };
      if (source.thumbnail.url) embed.thumbnail = { url: source.thumbnail.url };
      const fields = source.fields.filter((field) => field.name || field.value).map((field) => ({ name: field.name, value: field.value, ...(field.inline ? { inline: true } : {}) }));
      if (fields.length) embed.fields = fields;
      return embed;
    });
    if (embeds.length) payload.embeds = embeds;
    if (state.tts) payload.tts = true;
    if (state.username) payload.username = state.username;
    if (state.avatar_url) payload.avatar_url = state.avatar_url;
    return secureObject(payload);
  }
  function validate() {
    const problems = [];
    const credential = urlInput.value.trim();
    if (!credential) problems.push("Enter a webhook URL before sending.");
    else if (!validWebhookURL(credential)) problems.push("Enter a standard HTTPS Discord webhook URL (forum and interaction endpoints are not supported).");
    if (state.content.length > 2000) problems.push("Message content must be 2,000 characters or fewer.");
    if (state.embeds.length > 10) problems.push("A message can contain no more than 10 embeds.");
    let total = 0;
    state.embeds.forEach((embed, index) => {
      const n = index + 1;
      const max = (value, limit, label) => { if (value.length > limit) problems.push(`Embed ${n}: ${label} must be ${limit} characters or fewer.`); };
      max(embed.title, 256, "title"); max(embed.description, 4096, "description"); max(embed.author.name, 256, "author name"); max(embed.footer.text, 2048, "footer text");
      if (embed.fields.length > 25) problems.push(`Embed ${n} can contain no more than 25 fields.`);
      if (embed.url && !safeURL(embed.url)) problems.push(`Embed ${n}: title URL must be a valid HTTPS URL.`);
      for (const [label, value] of [["author URL", embed.author.url], ["author icon URL", embed.author.icon_url], ["footer icon URL", embed.footer.icon_url], ["image URL", embed.image.url], ["thumbnail URL", embed.thumbnail.url]]) if (!safeURL(value)) problems.push(`Embed ${n}: ${label} must be a valid HTTPS URL.`);
      if (embed.color && !/^#?(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(embed.color)) problems.push(`Embed ${n}: color must be a 3- or 6-digit HEX value.`);
      embed.fields.forEach((field, fi) => {
        if (field.name.length > 1024) problems.push(`Embed ${n}, field ${fi + 1}: name exceeds 1,024 characters.`);
        if (field.value.length > 1024) problems.push(`Embed ${n}, field ${fi + 1}: value exceeds 1,024 characters.`);
        if (Boolean(field.name) !== Boolean(field.value)) problems.push(`Embed ${n}, field ${fi + 1}: provide both a name and a value.`);
      });
      total += embed.title.length + embed.description.length + embed.author.name.length + embed.footer.text.length;
      for (const field of embed.fields) total += field.name.length + field.value.length;
    });
    if (total > 6000) problems.push(`Combined embed text is ${total} characters; the maximum is 6,000.`);
    if (state.avatar_url && !safeURL(state.avatar_url)) problems.push("Avatar override must be a valid HTTPS URL.");
    const payload = buildPayload();
    if (!Object.keys(payload).length || (!state.content.trim() && !state.embeds.some(embedHasContent) && !Object.keys(state.passthrough || {}).length)) problems.push("Add message content, an embed, or a pass-through payload before sending.");
    return [...new Set(problems)];
  }
  function renderPreview() {
    const payload = buildPayload();
    const preview = q(".dw-preview");
    const content = state.content;
    const embeds = state.embeds.filter(embedHasContent);
    let html = "";
    if (state.username) html += `<div class="dw-author">${esc(state.username)} <small>webhook</small></div>`;
    if (content) html += `<div class="dw-message-content">${esc(content)}</div>`;
    for (const embed of embeds) {
      const rawColor = embed.color.replace(/^#/, "");
      const color = /^#?(?:[\da-f]{3}|[\da-f]{6})$/i.test(embed.color) ? `#${rawColor.length === 3 ? [...rawColor].map((part) => part + part).join("") : rawColor}` : "#5865f2";
      html += `<div class="dw-embed-preview" style="border-left-color:${esc(color)}">${embed.author.name ? `<div class="dw-author">${esc(embed.author.name)}</div>` : ""}${embed.title ? `<strong>${esc(embed.title)}</strong>` : ""}${embed.description ? `<p>${esc(embed.description)}</p>` : ""}${embed.fields.length ? `<div class="dw-embed-fields">${embed.fields.filter((f) => f.name || f.value).map((f) => `<div class="dw-embed-field" style="${f.inline ? "" : "grid-column:1/-1"}"><b>${esc(f.name)}</b><div>${esc(f.value)}</div></div>`).join("")}</div>` : ""}${embed.image.url ? `<div class="dw-image-placeholder">Image URL set (not loaded in preview)</div>` : ""}${embed.thumbnail.url ? `<div class="dw-image-placeholder">Thumbnail URL set (not loaded in preview)</div>` : ""}${embed.footer.text ? `<p class="dw-note">${esc(embed.footer.text)}</p>` : ""}</div>`;
    }
    if (!html) html = `<div class="dw-preview-empty">Your Discord-style message preview will appear here.</div>`;
    preview.innerHTML = html;
    q(".dw-content-count").textContent = `${state.content.length} / 2000`;
    q(".dw-preview-content-count").textContent = `${state.content.length} / 2000 characters`;
    q(".dw-payload").value = JSON.stringify(payload, null, 2);
  }
  function setStatus(message, kind = "") {
    status.className = `dw-status${kind ? ` dw-${kind}` : ""}`;
    status.textContent = message || "";
  }
  function refresh() {
    syncState();
    const problems = validate();
    errorsBox.textContent = problems.join(" ");
    renderPreview();
    q(".dw-embed-count").textContent = `${state.embeds.length} / 10`;
    q(".dw-add-embed").disabled = state.embeds.length >= 10;
    const urlOk = Boolean(validWebhookURL(urlInput.value));
    const messageId = parseMessageId(q(".dw-message-id").value);
    const cooling = Date.now() < cooldownUntil;
    for (const selector of API_BUTTONS) {
      const button = q(selector);
      if (button) button.disabled = cooling || inFlight;
    }
    q(".dw-send").disabled = cooling || inFlight || !urlOk || problems.length > 0;
    q(".dw-info").disabled = cooling || inFlight || !urlOk;
    for (const selector of [".dw-fetch", ".dw-edit", ".dw-delete"]) q(selector).disabled = cooling || inFlight || !urlOk || !messageId;
    q(".dw-confirm-delete").disabled = cooling || inFlight || !urlOk || !messageId;
    q(".dw-undo").disabled = !undoState;
  }
  function updateFromUI() {
    syncState();
    renderPreview();
    const problems = validate();
    errorsBox.textContent = problems.join(" ");
    persistSoon();
    refresh();
  }
  function rememberCredential() {
    const value = urlInput.value.trim();
    if (value && validWebhookURL(value)) safeStorageSet(CREDENTIAL_KEY, value);
    else safeStorageRemove(CREDENTIAL_KEY);
    refresh();
  }
  function messageFromResponse(statusCode, body, credential) {
    const raw = typeof body?.message === "string" ? body.message : "";
    const safe = (value) => String(value || "").replace(SECRET_STRING, "[webhook URL omitted]").replaceAll(credential?.token || "\u0000", "[token omitted]").slice(0, 500);
    const code = body?.code != null ? ` (code ${safe(body.code)})` : "";
    let errorsText = "";
    if (body?.errors && typeof body.errors === "object") {
      const entries = [];
      const visit = (value, path) => {
        if (entries.length >= 8) return;
        if (value && typeof value === "object") {
          for (const [key, child] of Object.entries(value)) visit(child, path ? `${path}.${key}` : key);
        } else if (typeof value === "string") entries.push(`${safe(path)}: ${safe(value)}`);
      };
      visit(body.errors, "");
      if (entries.length) errorsText = ` — ${entries.join("; ")}`;
    }
    const phrase = raw ? safe(raw) : `Discord returned HTTP ${statusCode}`;
    const hints = {
      10015: "Unknown webhook — check the webhook URL.",
      50035: "Invalid form body — check the highlighted payload fields.",
      10008: "Unknown message — verify the message ID.",
      50005: "This webhook cannot edit a message authored by another user.",
    };
    const hint = hints[Number(body?.code)] || "";
    return `${phrase}${code}${errorsText}${hint ? ` — ${hint}` : ""}`;
  }
  async function discordRequest(action, route, payload = null) {
    const credential = validWebhookURL(urlInput.value);
    if (!credential) { setStatus("Enter a valid webhook URL first.", "bad"); return null; }
    if (Date.now() < cooldownUntil || inFlight) return null;
    inFlight = true;
    pendingDelete = false;
    q(".dw-inline-confirm").hidden = true;
    setStatus(`${action}…`);
    refresh();
    try {
      const options = { method: action === "Send" ? "POST" : action === "Edit" ? "PATCH" : action === "Delete" ? "DELETE" : "GET", headers: {} };
      if (payload !== null) { options.headers["Content-Type"] = "application/json"; options.body = JSON.stringify(payload); }
      const response = await fetch(route(credential), options);
      const retryAfter = Number(response.headers.get("Retry-After")) || 0;
      const resetAfter = Number(response.headers.get("X-RateLimit-Reset-After")) || 0;
      const remainingHeader = response.headers.get("X-RateLimit-Remaining");
      if (remainingHeader === "0" && Math.max(retryAfter, resetAfter) > 0) {
        cooldownUntil = Date.now() + Math.max(retryAfter, resetAfter) * 1000;
        startCooldown();
      }
      let body = null;
      const text = await response.text();
      if (text) { try { body = JSON.parse(text); } catch { body = null; } }
      if (response.status === 429) {
        const bodyRetry = Number(body?.retry_after) || 0;
        const seconds = Math.max(retryAfter, resetAfter, bodyRetry, 1);
        cooldownUntil = Date.now() + seconds * 1000;
        startCooldown();
        const errorText = messageFromResponse(response.status, body, credential);
        setStatus(`${errorText}. Controls paused for ${Math.ceil(seconds)}s.`, "bad");
        try { if (typeof ctx.error === "function") ctx.error("Discord rate limit reached", `Retry in about ${Math.ceil(seconds)} seconds.`); } catch {}
        return null;
      }
      if (!response.ok) {
        const errorText = messageFromResponse(response.status, body, credential);
        setStatus(errorText, "bad");
        try { if (typeof ctx.error === "function") ctx.error("Discord request failed", errorText); } catch {}
        return null;
      }
      let successMessage = action === "Delete" ? "Message deleted." : action === "Fetch message" ? "Message fetched and loaded into the composer." : action === "Fetch webhook info" ? "Webhook information fetched." : `${action} completed successfully.`;
      if (action === "Fetch webhook info" && body && typeof body === "object") {
        const details = ["name", "id", "channel_id", "guild_id", "type"]
          .filter((key) => body[key] != null && ["string", "number"].includes(typeof body[key]))
          .map((key) => `${key}: ${String(body[key]).slice(0, 200)}`);
        if (details.length) successMessage += `\n${details.join(" · ")}`;
      }
      setStatus(successMessage, "good");
      try { if (typeof ctx.toast === "function") ctx.toast(`${action} completed`); } catch {}
      return body;
    } catch {
      const message = "Could not reach Discord. Check your connection and try again.";
      setStatus(message, "bad");
      try { if (typeof ctx.error === "function") ctx.error("Discord request failed", message); } catch {}
      return null;
    } finally {
      inFlight = false;
      refresh();
    }
  }
  function startCooldown() {
    clearInterval(cooldownTimer);
    const update = () => {
      const remaining = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
      q(".dw-cooldown").textContent = remaining ? `Rate limited — retry available in ${remaining}s` : "";
      if (!remaining) { clearInterval(cooldownTimer); cooldownTimer = null; }
      refresh();
    };
    update();
    cooldownTimer = setInterval(update, 250);
  }
  function loadImported(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("The JSON root must be an object.");
    const before = clone(state);
    let source = value;
    let note = "Imported execute payload.";
    const isMessage = Object.hasOwn(value, "id") || Object.hasOwn(value, "channel_id") || Object.hasOwn(value, "author") || Object.hasOwn(value, "timestamp");
    if (isMessage) {
      note = "Message object imported; Discord metadata (IDs, author, timestamps, attachments, mentions, and delivery state) was ignored.";
      source = {};
      for (const [key, item] of Object.entries(value)) if (!MESSAGE_METADATA.has(key)) source[key] = item;
    }
    const next = defaultState();
    next.content = cleanText(source.content).slice(0, 2000);
    next.username = cleanText(source.username).slice(0, 80);
    next.avatar_url = cleanText(source.avatar_url);
    next.tts = Boolean(source.tts);
    next.embeds = Array.isArray(source.embeds) ? source.embeds.slice(0, 10).map(safeEmbed) : [];
    const passthrough = {};
    for (const [key, item] of Object.entries(source)) {
      if (!KNOWN_PAYLOAD.has(key) && !MESSAGE_METADATA.has(key) && !SECRET_KEY.test(key) && !/webhook.*(?:url|token)|(?:url|token).*webhook/i.test(key)) passthrough[key] = item;
    }
    next.passthrough = secureObject(passthrough);
    undoState = before;
    state = normalizeState(next);
    q(".dw-content").value = state.content;
    q(".dw-username").value = state.username;
    q(".dw-avatar").value = state.avatar_url;
    q(".dw-tts").checked = state.tts;
    renderEmbedCards();
    updateFromUI();
    q(".dw-undo").disabled = false;
    setStatus(note, "good");
  }
  async function importFile(file) {
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) { setStatus("Import file exceeds the 256 KB limit.", "bad"); return; }
    try {
      const parsed = JSON.parse(await file.text());
      loadImported(parsed);
    } catch (error) {
      setStatus(error?.message === "The JSON root must be an object." ? error.message : "Could not import this file. Check that it contains valid JSON.", "bad");
    }
  }
  function beginDelete() {
    if (!validWebhookURL(urlInput.value) || !parseMessageId(q(".dw-message-id").value)) return;
    pendingDelete = true;
    q(".dw-inline-confirm").hidden = false;
    setStatus("Review the inline confirmation before deleting.");
  }
  function messageRoute(action) {
    const id = parseMessageId(q(".dw-message-id").value);
    return (credential) => `${credential.url}/messages/${encodeURIComponent(id)}`;
  }

  q(".dw-content").value = state.content;
  q(".dw-username").value = state.username;
  q(".dw-avatar").value = state.avatar_url;
  q(".dw-tts").checked = state.tts;
  renderEmbedCards();
  refresh();

  el.addEventListener("input", (event) => {
    if (event.target === urlInput) { rememberCredential(); return; }
    if (event.target.matches(".dw-content,.dw-username,.dw-avatar,.dw-message-id,.dw-tts,[data-e],[data-f]")) updateFromUI();
  }, { signal });
  el.addEventListener("change", (event) => {
    if (event.target === urlInput) rememberCredential();
    if (event.target.matches(".dw-content,.dw-username,.dw-avatar,.dw-message-id,.dw-tts,[data-e],[data-f]")) updateFromUI();
  }, { signal });
  el.addEventListener("click", async (event) => {
    const button = event.target.closest("button");
    if (!button || !el.contains(button)) return;
    if (button.matches(".dw-add-embed")) {
      if (state.embeds.length < 10) { syncState(); state.embeds.push(safeEmbed()); renderEmbedCards(); persistSoon(); }
    } else if (button.matches(".dw-remove-embed")) {
      syncState(); state.embeds.splice(Number(button.closest(".dw-embed").dataset.embed), 1); renderEmbedCards(); persistSoon();
    } else if (button.matches(".dw-add-field")) {
      syncState(); const index = Number(button.closest(".dw-embed").dataset.embed);
      if (state.embeds[index]?.fields.length < 25) { state.embeds[index].fields.push({ name: "", value: "", inline: false }); renderEmbedCards(); persistSoon(); }
    } else if (button.matches(".dw-remove-field")) {
      syncState(); const card = button.closest(".dw-embed"), index = Number(card.dataset.embed), field = Number(button.closest(".dw-field-row").dataset.field);
      state.embeds[index].fields.splice(field, 1); renderEmbedCards(); persistSoon();
    } else if (button.matches(".dw-send")) {
      syncState(); const problems = validate();
      if (problems.length) { errorsBox.textContent = problems.join(" "); return; }
      const credential = validWebhookURL(urlInput.value);
      await discordRequest("Send", (c) => `${c.url}?wait=true`, buildPayload());
    } else if (button.matches(".dw-info")) {
      await discordRequest("Fetch webhook info", (c) => c.url);
    } else if (button.matches(".dw-fetch")) {
      const id = parseMessageId(q(".dw-message-id").value);
      const result = await discordRequest("Fetch message", (c) => `${c.url}/messages/${encodeURIComponent(id)}`);
      if (result && typeof result === "object") {
        try { loadImported(result); } catch { setStatus("Discord returned a message that could not be loaded.", "bad"); }
      }
    } else if (button.matches(".dw-edit")) {
      syncState(); const problems = validate();
      if (problems.length) { errorsBox.textContent = problems.join(" "); return; }
      await discordRequest("Edit", messageRoute("Edit"), buildPayload());
    } else if (button.matches(".dw-delete")) beginDelete();
    else if (button.matches(".dw-confirm-delete")) {
      if (!pendingDelete) return;
      pendingDelete = false;
      await discordRequest("Delete", messageRoute("Delete"));
    } else if (button.matches(".dw-cancel-delete")) {
      pendingDelete = false; q(".dw-inline-confirm").hidden = true; setStatus("Delete cancelled.");
    } else if (button.matches(".dw-export")) {
      syncState();
      const blob = new Blob([JSON.stringify(buildPayload(), null, 2)], { type: "application/json" });
      const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "discord-webhook-payload.json"; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } else if (button.matches(".dw-copy")) {
      syncState();
      try { await ctx.copy(JSON.stringify(buildPayload(), null, 2)); setStatus("Payload JSON copied.", "good"); } catch { setStatus("Could not copy JSON.", "bad"); }
    } else if (button.matches(".dw-import")) q(".dw-file").click();
    else if (button.matches(".dw-undo")) {
      if (undoState) { state = normalizeState(undoState); undoState = null; q(".dw-content").value = state.content; q(".dw-username").value = state.username; q(".dw-avatar").value = state.avatar_url; q(".dw-tts").checked = state.tts; renderEmbedCards(); updateFromUI(); setStatus("Restored the composer state from before the last import.", "good"); }
    }
  }, { signal });
  q(".dw-file").addEventListener("change", (event) => { importFile(event.target.files?.[0]); event.target.value = ""; }, { signal });
  const drop = q(".dw-drop");
  drop.addEventListener("dragover", (event) => { event.preventDefault(); drop.classList.add("dw-over"); }, { signal });
  drop.addEventListener("dragleave", (event) => { if (!drop.contains(event.relatedTarget)) drop.classList.remove("dw-over"); }, { signal });
  drop.addEventListener("drop", (event) => { event.preventDefault(); drop.classList.remove("dw-over"); importFile(event.dataTransfer?.files?.[0]); }, { signal });

  function cleanup() {
    clearTimeout(saveTimer);
    try { syncState(); } catch {}
    safeStorageSet(STORAGE_KEY, JSON.stringify({ ...state, passthrough: secureObject(state.passthrough) }));
    const credential = urlInput.value.trim();
    if (credential && validWebhookURL(credential)) safeStorageSet(CREDENTIAL_KEY, credential);
    else safeStorageRemove(CREDENTIAL_KEY);
    aborter.abort();
    clearInterval(cooldownTimer);
  }
  return cleanup;
}
