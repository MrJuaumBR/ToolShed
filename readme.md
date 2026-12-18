<div style="display: inline-block;">
<img src="./favicon-dark.svg" style="min-height: 32px; max-height: 15vh; height: auto">
<img src="./favicon-light.svg" style="min-height: 32px; max-height: 15vh; height: auto">
<br>
<img src="./static/images/og-preview.png" style="min-width: 128px; max-width: 35vw; width: auto;">
</div>
<hr>

# ToolShed
Toolshed is a collection of small, useful web tools that run entirely in your browser.

Toolshed is a static browser app built from HTML, CSS, and ES modules: no backend, database, build step, tracking, accounts, ads, or paid tiers. Tool data stays on this device except when you explicitly trigger a Discord webhook action; static libraries load from the documented CDNs.

Built with plain HTML, CSS, JavaScript, and Bootstrap 5, and hosted for free on GitHub Pages. Think of it as the toolbox you wish every "free online tool" site was.

## List of Tools

Tools are grouped by their sidebar category and listed here in the same order they
appear in the sidebar. Within each category the order matches the `## Tools`
section. Tools marked *(v2)* ship in v2, tools marked *(v3)* ship in v3.

### Text
- Word and Character Counter — words, chars, lines, reading time
- Case Converter — UPPER, lower, Title, camel, snake, kebab, CONSTANT
- Markdown Editor and Preview — split-pane editor with live preview and shortcuts *(v2)*

### Code
- JSON to YAML Converter — convert configuration data in both directions
- JSON Formatter and Validator — pretty-print, minify, validate, and inspect errors
- CSV ↔ JSON Converter — convert CSV and JSON data in both directions
- Base64 Encoder and Decoder — text ↔ base64, UTF-8 safe
- Hash Generator — SHA-1 / SHA-256 / SHA-384 / SHA-512 (Web Crypto)
- UUID v4 Generator — cryptographically random UUIDs
- Password Generator — length/symbols/ambiguous toggles, crypto random

### Time
- Unix Timestamp Converter — epoch ↔ ISO 8601 ↔ local, live "now"

### Color
- Color Converter — HEX ↔ RGB ↔ HSL ↔ HSV with custom formats
- Color Palette Generator — random or base-color palettes, CSS export *(v2)*

### Audio
- Audio to Color Visualizer — pitch, amplitude, and beat → color, live canvas *(v3)*
- Audio Editor — waveform, gain, filter, EQ, effects, WAV export *(v3)*

### Data
- Table Viewer — `.xls`, `.xlsx`, and `.csv` → scrollable table, CSV/TSV/JSON export *(v3)*

### Minecraft
- MOTD Editor — server MOTDs with §/JSON/MiniMessage output
- Effect Command Generator — modern Minecraft `/effect` command builder
- Give Command Generator — modern Minecraft `/give` command builder

### Communication
- Discord Webhook Editor — write, edit, and send Discord webhooks *(v2)*
## UI / UX

Toolshed is a single-page workspace, not a collection of separate pages. All tools
live inside one shell, and the user composes their own workspace by opening tools
into panes. There are no standalone tool pages and no navigation between documents.
Opening a tool changes pane state, not the URL path.

### 1. Design principles

1. **One shell, many tools.** The user never leaves `/toolshed/`. Opening a tool
   changes pane state, not the document.
2. **Compose, don't navigate.** Tools are opened side by side so output from one can
   feed input to another without losing state.
3. **Calm surfaces, warm accents.** Neutral ink and surface backgrounds. The warm
   palette (orange, yellow, red) is reserved for action, focus, and state. It is
   never decorative.
4. **No hidden state.** Anything the user has entered survives pane close and reopen
   (stored in `sessionStorage`) unless they explicitly clear it.
5. **Keyboard-first, mouse-optional.** Every action has a keyboard path. The mouse is
   an accelerator, not a requirement.
6. **Fast by default.** No spinners on tool open. Tools mount synchronously in under
   50 ms. If a tool ever needs async work (large file parse), show a skeleton, not a
   spinner.

### 2. Layout regions

The layout has three regions: a top bar spanning the full width, a sidebar on the
left, and a pane area filling the remaining space.

**Top bar.** Fixed height of 56px. Contains, left to right: the product name
("Toolshed") with the toolbox mark, a global search input centered with placeholder
text "Search tools" and a keyboard hint showing the command palette shortcut, and on
the right a theme toggle button (cycles light, dark, system) and, when enabled, a
settings menu button.

**Sidebar.** Fixed width of 280px, collapsible. Contains the categorized tool list
described in section 3. Collapses to a 64px icon rail at tablet widths and to a
slide-out drawer at mobile widths.

**Pane area.** Fills the remaining horizontal space. A flex container holding one to
three panes side by side, described in section 4.

**Responsive breakpoints.**

- Desktop, 1024px and up: full sidebar, up to three panes side by side.
- Tablet, 768px to 1023px: sidebar collapses to icon rail, panes drop to a maximum
  of two.
- Mobile, under 768px: sidebar becomes a drawer opened by a hamburger button in the
  top bar. Panes stack vertically, one visible at a time, swipeable between open
  panes.

### 3. Sidebar

Categories are static and ordered: Text, Code, Time, Color, Audio, Data, Minecraft,
Communication, and Image. Each category header is
sticky while its group is in view and is clickable to collapse or expand the group.

Each tool row shows an icon followed by the tool name. No descriptions in the list.
Descriptions belong in the pane's empty state, not in the sidebar.

Search filters the list live with fuzzy matching against the tool name and its
keyword list. When a search is active, categories with no matches are hidden entirely.

Clicking a tool opens it in the next available pane. If three panes are already open,
the tool replaces the focused pane. When replacement happens, the replaced pane plays
a short shake animation to signal that its content changed.

Dragging a tool from the sidebar onto a specific pane replaces that pane's content.
While dragging, the hovered pane shows a drop-target outline.

The active tool, meaning the one in the currently focused pane, is highlighted with a
3px left border in the brand orange.

### 4. Pane system

Panes are the core interaction surface. Everything else in the interface exists to
serve them.

**Rules.**

A maximum of three panes can be open simultaneously. This is a hard limit, not a
default. Three covers the real workflows (convert in one, verify in another, copy
from a third) without letting the layout become unusable on smaller screens.

On desktop, each pane is a movable, resizable window inside the workspace. New windows
are offset so they can be found, and the focused window is raised above the others.
Drag a title bar to move a window; resize from the east edge, south edge, or
bottom-right corner. Windows stay inside the workspace and have a 280 × 220 px
minimum. At widths of 720 px or less, windows stack full-width, the resize handles
are hidden, and each window gets a usable minimum height instead of overlapping.
Window geometry is saved in `sessionStorage` for the current tab.

Resizing works with a pointer or keyboard. Arrow keys change the active dimension by
12 px; Shift+Arrow changes it by 40 px. Home and End move the active dimension to
its minimum or maximum. Edge handles expose separator orientation and pixel values
to assistive technology. Resizing an unfocused window does not change which tool
receives keyboard input.

Window position and size are stored per window in `sessionStorage` under
`toolshed:geometry`; this state is scoped to the current tab. Closing a window
reindexes the remaining geometry. The hash continues to represent open tools and
focus, not window dimensions.

The focused pane is the one whose tool currently receives keyboard input. Focus is
indicated by a 2px brand-orange outline around the pane and by the pane header
darkening slightly. Clicking anywhere inside a pane focuses it. Tabbing into it from
outside also focuses it.

Each pane has a header of fixed 40px height containing the tool name on the left, an
overflow menu button on the right (reserved for later), and a close button on the far
right.

Closing a pane collapses its column and redistributes width to its siblings. If the
closed pane was the last one open, the pane area shows its empty state.

Adding a pane is done through an "Add pane" button that appears at the right edge of
the pane area when fewer than three panes are open. Clicking it opens a compact inline
picker with the same tool list as the sidebar. Opening a tool from the sidebar when
fewer than three panes exist also adds a new pane; the inline picker is a shortcut for
the same action.

Reordering panes is done by dragging a pane header. A 4px vertical drop indicator
shows the target insertion point. Reorder animation runs at 120 ms, ease-out.

**Empty state.** When no panes are open, the pane area shows a centered card
containing the toolbox mark, the heading "No tools open", a single line of helper
text reading "Pick a tool from the sidebar, or press Ctrl+K (Cmd+K on Mac) to search",
and three suggested starter buttons for the most useful tools. The empty state is a
marketing surface; use it deliberately.

### 5. Tool contract

Every tool is an ES module that default-exports an object with metadata and a
`mount` function. The shell is responsible for lifecycle. Tools never touch the DOM
outside the element they were given.

The exported object has the following shape: `id` (string, matches the folder name),
`name` (string, shown in the pane header and sidebar), `category` (one of the
categories defined in section 3), `icon` (a Font Awesome class), `keywords` (an array
of strings used by search), and `mount` (a function).

`mount` receives two arguments: `el`, the pane's content element, which is already
attached to the DOM, and `ctx`, a shell context object providing `focus()`,
`close()`, `copy(text)`, `toast(message)`, and `error(message, hint)`. The function
may return a cleanup callback that the shell invokes when the pane is closed.
Cleanup is only necessary if the tool attached listeners to `window` or `document`;
listeners on `el` are removed automatically when `el` is destroyed.

**Rules for tools.** These are non-negotiable.

1. Tools must render correctly inside a container of unknown width between 320px and
   full desktop width. Never assume the full window is available. Design narrow-first
   and let the tool breathe when there is more room.
2. Tools must not use `position: fixed` or full-screen overlays. If a tool needs a
   dialog, it uses the shell-provided dialog helper (planned for v1.1) or an inline
   expanded panel within its own pane.
3. Tools persist their input to `sessionStorage` under the key `toolshed:<id>`, with
   a 500 ms debounce. On mount, they restore from the same key. The shell does not
   handle this for the tool; the tool is responsible for its own persistence.
4. Tools never load external scripts. Any CDN library the tool needs must be in the
   shell's whitelist (`SHELL.md`) and is loaded once by the shell, not by the tool.
5. Tools use the shared design tokens defined in section 7. No hard-coded hex values
   outside the token file.
6. Tools do not implement their own copy buttons. They call `ctx.copy(text)` so the
   shell handles clipboard permission fallbacks, toast feedback, and future "copy as
   format" variants uniformly.

### 6. State, routing, and persistence

Routing is hash-based. The hash encodes the list of open panes, left to right, using
`+` as a separator. For example, `#/json-yaml+hash+timestamp` opens three panes in
that order. The focused pane is the last segment unless that segment has a trailing
`!`, which marks focus explicitly. So `#/json-yaml+hash!` opens two panes with the
second one focused.

Every pane change updates `location.hash` via `history.replaceState`. No history
entries are created by opening or closing panes. The back button exits the app rather
than stepping through pane history.

On reload, the workspace restores from `sessionStorage` unless a hash is present, in
which case the hash wins.

Tool input is stored per-tool under `toolshed:<id>`. It survives pane close, pane
reopen, reload, and hash changes. It does not survive tab close, because it uses
`sessionStorage` rather than `localStorage`. This is intentional: shared machines
should not retain pasted secrets after the tab is closed.

Tools whose input is a binary file (audio, spreadsheets, images) persist their
*settings* to `sessionStorage` and hold the file in memory for the current tab.
`sessionStorage` is not used for the file itself, because binary data exceeds the
~5 MB quota and base64 inflation makes it worse. The tool's empty state states
plainly that the file is not retained after the tab closes.

A "Clear workspace" item in the settings menu closes all panes and clears every
`toolshed:*` key in `sessionStorage`. It requires confirmation before proceeding.

### 7. Visual system

**Color tokens, light mode.** Surface `#FAFAF9`, surface-raised `#FFFFFF`,
surface-sunken `#F5F5F4`, border `#E7E5E4`, ink `#1C1917`, ink-muted `#78716C`,
brand `#F97316` (orange), brand-soft `#FACC15` (yellow), danger `#DC2626` (red).

**Color tokens, dark mode.** Surface `#1C1917`, surface-raised `#292524`,
surface-sunken `#0C0A09`, border `#3F3B38`, ink `#FAFAF9`, ink-muted `#A8A29E`.
The brand, brand-soft, and danger colors remain unchanged between themes.

**Typography.** Body font is the system stack (`-apple-system`, `Segoe UI`, `Roboto`,
`sans-serif`) at 14px base size. Monospace output uses
`ui-monospace`, `JetBrains Mono`, `Fira Code`, `monospace` at 13px. Headings use the
body stack at 500 weight and never exceed 18px inside panes.

**Spacing** follows a 4px base scale: 4, 8, 12, 16, 24, 32, 48. No arbitrary values.

**Radii.** 8px for panes and cards, 6px for inputs and buttons, 4px for badges.

**Shadows** are used sparingly. Only the focused pane gets a subtle shadow, and the
command palette overlay uses one. Everything else is flat.

**Motion.** 120 to 180 ms ease-out for pane add and remove. `prefers-reduced-motion`
disables all transitions except focus outlines.

### 8. Keyboard and accessibility

**Global shortcuts.** `Ctrl+K` or `Cmd+K` opens the command palette (planned for
v1.1; the top bar search field is used until then). `Esc` closes the palette, then
focuses the current pane, then clears search, in that priority order. `Ctrl+/` or
`Cmd+/` toggles the sidebar on desktop. `Ctrl+Shift+L` or `Cmd+Shift+L` cycles the
theme through light, dark, and system. `Ctrl+Shift+X` or `Cmd+Shift+X` closes the
focused pane. `Ctrl+1`, `Ctrl+2`, `Ctrl+3` focus panes one through three. `Tab` and
`Shift+Tab` move focus between the sidebar and the panes. Up and Down arrows navigate
the sidebar tool list. `Enter` in the sidebar opens the focused tool.

**Accessibility requirements.**

Every interactive element is reachable by `Tab` in a logical order. Focus rings are
always visible: a 2px brand-orange outline with a 2px offset. Never use
`outline: none` without a visible replacement.

Pane headers use `role="toolbar"` with an `aria-label` of the form "tool name
actions". The sidebar tool list uses `role="listbox"` with `aria-activedescendant`
following keyboard selection.

The shell exposes a single `aria-live="polite"` toast container. Tools call
`ctx.toast(message)` for success and info messages and call `ctx.error(message, hint)`
for errors. Tools never call `alert` or `confirm`.

All text meets WCAG AA contrast. Body text is at least 4.5:1, large text at least
3:1. Yellow is never used as text color on light backgrounds because it fails
contrast; when yellow is used as a button background, the button text is ink.

The shell honors `prefers-reduced-motion: reduce` globally through the shared
stylesheet.

### 9. Feedback states

Every tool implements four states. The shell provides the visual primitives; the tool
decides which to show.

**Empty.** A muted icon and a single line of hint text, centered in the pane body.
Example: the word counter with no text entered.

**Success.** Silence. Unless the user took an explicit action, in which case the
shell shows a toast. Example: clicking the copy button triggers a "Copied" toast
that lasts 1.5 seconds.

**Error.** An inline banner under the tool header, with a danger-colored left border,
a message, and a hint. Example: a JSON parse error with a line and column reference,
followed by a hint about what to check.

**Loading.** Skeleton bars, never a spinner. Only appears if work takes longer than
50 ms. Currently unused; reserved for large file parse in later versions.

**Toast.** Bottom-right of the viewport. Stacks up to three. Auto-dismisses after
2.5 seconds. Dismissable on click. Text is 14px, maximum width 320px.

**Error banner format.** Always the same three-part shape: an icon, the failure
message itself, and a hint describing how to fix it, with a dismiss button at the
right. Example: "Unexpected token `,` at line 12, column 5" followed by "Check for a
trailing comma after the previous value."

### 10. Anti-patterns

Do not build any of the following:

- Windows that escape the workspace bounds. Desktop panels may be moved and resized,
  but they remain within the workspace and keep usable minimum dimensions.
- Tabs inside panes. One pane equals one tool. Need another tool? Open another pane.
- Modals for tool interaction. If a tool needs more space, it should have been a
  larger pane. Modals are reserved for destructive confirmations and the settings
  menu.
- Sidebar badges, counts, or unread dots. This is a utility tool, not a social app.
- Onboarding tours or tooltips that auto-show. The empty state teaches the tool well
  enough on its own.
- Decorative gradients or illustrations inside panes. The warm palette is for action
  only. The only gradient in the entire app is the favicon and logo mark.

## Tools

Each tool below is a self-contained module in `static/js/tools/` (with its id and
category registered in `registry.js`) conforming to the tool contract in section 5
of the UI / UX spec. Every tool runs entirely in the browser. No tool makes a network
request after page load except the Discord Webhook Editor, which contacts Discord's
API only on explicit user action. Tool inputs and drafts use `sessionStorage`.

For each tool the entry lists its id (matching its folder under `/tools/`), its
category (as shown in the sidebar), a description of what it does, the features it
ships in the current release, and the behaviors and edge cases it explicitly handles. The "Library"
line names any CDN dependency; a tool with no library line uses only native browser
APIs.

### 1. JSON to YAML Converter

- **id:** `json-yaml`
- **category:** Code
- **Library:** `js-yaml` 4.x

A two-way converter between JSON and YAML. The direction is controlled by the format
selector on each panel, so both JSON to YAML and YAML to JSON work from the same pane.
Input and output are side by side, and conversion runs live as the user types.

**Features in v1**

- Live conversion on every keystroke, no explicit "convert" button required.
- Swap direction button that reverses the input and output panels.
- Indentation selector for YAML output: 2 or 4 spaces, defaulting to 2.
- Error banner with line and column numbers when the input is invalid.
- Copy-to-clipboard button on the output panel.
- File drag-and-drop onto either panel, plus a download button for the output.
- "Load example" button that loads a sample containing deliberately tricky cases.

**Behaviors and edge cases handled**

- YAML parsing uses the JSON schema (`jsyaml.load(src, { json: true })`) so that
  unquoted `NO` does not become `false`, and unquoted dates like `2024-01-01` do not
  become JavaScript `Date` objects that then serialize as ISO strings.
- YAML output is dumped with `{ noRefs: true, lineWidth: -1, indent: N }`. Disabling
  references prevents the `&ref_0` / `*ref_0` anchor noise that the library emits by
  default for shared object references. Setting `lineWidth` to `-1` prevents the
  library from folding long strings and URLs at 80 characters.
- Empty object versus empty array is preserved in both directions.
- Circular references produced by self-referencing YAML anchors are caught and
  reported as an error rather than crashing the JSON serializer.
- Multiple YAML documents separated by `---` are detected. When present, a document
  selector appears so the user can choose which document to convert; otherwise all
  documents are converted to a JSON array.

### 2. JSON Formatter and Validator

- **id:** `json-formatter`
- **category:** Code
- **Library:** none

Formats, minifies, and validates JSON. The primary use is pasting unstructured or
minified JSON and getting back something readable, with clear error feedback when the
input is not valid.

**Features in v1**

- Format button with a 2-space or 4-space indentation selector.
- Minify button that strips all whitespace.
- Live validation: as the user types, a status line reports either "Valid JSON" or
  the first parse error with its message and line and column numbers.
- Copy-to-clipboard and download buttons for the output.
- Character and byte count for both input and output, shown in a status bar.
- Sort keys option that alphabetically sorts all object keys recursively before
  output.

**Behaviors and edge cases handled**

- Errors report line and column by computing them from the error's character offset
  in the original input, since `JSON.parse` only provides a message and an offset.
- Very large inputs (over 1 MB) skip live validation and only validate on explicit
  action, to avoid stalling the input event handler. A status note informs the user
  this has happened.
- The tool distinguishes between "input is empty" and "input is invalid" so the
  empty state can show its hint instead of an error.

### 3. CSV ↔ JSON Converter

- **id:** `csv-json`
- **category:** Code
- **Library:** none

A two-way converter between CSV and JSON. The direction is controlled by the format
selector on each panel, so both CSV to JSON and JSON to CSV work from the same pane.
Conversion runs live as the user types or drops a file.

**Features in v1**

- Live conversion on input.
- Direction toggle that reverses the input and output panels.
- Delimiter selector for CSV input: comma, semicolon, tab, or auto-detect (default
  auto-detect).
- "First row is header" toggle, defaulting to on. When off, JSON output uses arrays
  instead of objects.
- Error banner with line and column numbers when the input is invalid.
- Copy-to-clipboard button on the output panel.
- File drag-and-drop onto either panel, plus a download button for the output.
- "Load example" button.
- Type inference toggle: when on, numeric strings become numbers and `true`/`false`
  become booleans; when off, all values are strings. Default off, because CSV has no
  type information and inference is a guess.

**Behaviors and edge cases handled**

- CSV parsing handles quoted fields with embedded commas, newlines, and doubled
  quotes (`""` inside a quoted field) per RFC 4180.
- Delimiter auto-detection samples the first few lines and picks the delimiter with
  the most consistent field count; a wrong guess is surfaced as a hint with a manual
  override.
- Empty cells become `null` by default rather than `""`, so the round-trip does not
  turn a missing value into an empty string. A toggle switches this to `""` for users
  who need it.
- Duplicate header names are suffixed (`name`, `name_2`, `name_3`) so JSON keys stay
  unique. Original column order is preserved.
- JSON → CSV flattens nested objects with dot notation (`user.name`) by default, with
  a toggle to stringify them as JSON instead. Arrays are stringified as JSON, because
  there is no standard CSV representation.
- A UTF-8 BOM at the start of the input is stripped before parsing so the first
  header is not prefixed with `\uFEFF`.
- JSON output is pretty-printed with 2-space indentation by default; a minify toggle
  strips it.
- Very large inputs (over 2 MB) skip live conversion and only convert on explicit
  action, matching the JSON formatter's rule.
- The empty state distinguishes "nothing entered" from "input is not valid CSV or
  JSON" so the hint is accurate.
- The tool does not attempt to preserve CSV quoting style on the JSON → CSV direction;
  it quotes any field that contains the delimiter, a quote, or a newline, and leaves
  the rest unquoted. That matches RFC 4180 and what spreadsheet apps expect.

### 4. Base64 Encoder and Decoder

- **id:** `base64`
- **category:** Code
- **Library:** none

Converts text to Base64 and back. Handles Unicode correctly in both directions.

**Features in v1**

- Live conversion on input.
- Direction toggle between encode and decode.
- URL-safe mode toggle, which replaces `+` with `-` and `/` with `_` and strips
  padding, for use in URLs and filenames.
- Copy-to-clipboard on the output panel.
- File input mode that reads a file as binary and produces its Base64 representation,
  with a size limit of 10 MB to keep the page responsive.
- Character count for both input and output.

**Behaviors and edge cases handled**

- Uses `TextEncoder` and `TextDecoder` rather than raw `btoa` and `atob`, because
  `btoa` throws on any character outside Latin-1. This means emoji, accented
  characters, and CJK text all round-trip correctly.
- Invalid Base64 input in decode mode produces a clear error rather than silently
  returning garbage.
- When the URL-safe toggle is enabled, decode mode accepts both standard and URL-safe
  alphabets, and encode mode produces the URL-safe variant.

### 5. Hash Generator

- **id:** `hash`
- **category:** Code
- **Library:** none

Produces cryptographic hashes of text input. Shows all supported algorithms at once
so the user does not have to re-run the tool for each one.

**Features in v1**

- Algorithms available: SHA-1, SHA-256, SHA-384, SHA-512. All four are computed
  simultaneously via `crypto.subtle.digest`.
- Input modes: text or file. File mode reads the file as an `ArrayBuffer` and hashes
  it directly, supporting files up to 100 MB.
- Output format toggle between lowercase hex and uppercase hex.
- Copy button for each algorithm's output, so all four hashes can be copied
  individually.
- Comparison field: paste a known hash and the tool highlights whether any of the
  computed hashes match it, with a green or red border on the matching row.

**Behaviors and edge cases handled**

- MD5 is not included, because `crypto.subtle` does not support it and adding a
  third-party MD5 implementation would violate the "no CDN libraries outside the
  whitelist" rule for a single algorithm. If MD5 becomes necessary it will be added
  as a whitelisted library and documented in `SHELL.md`.
- Empty input produces the standard hash of the empty string rather than showing
  nothing, because that is a legitimate use case (comparing against a known empty
  hash).
- File mode shows a progress skeleton while hashing runs, and disables the input
  panel until it completes.

### 6. UUID v4 Generator

- **id:** `uuid`
- **category:** Code
- **Library:** none

Generates random UUID version 4 values.

**Features in v1**

- Generate single UUID button that produces one UUID on each press.
- Quantity input for bulk generation: 1, 5, 10, 50, or 100 UUIDs at a time.
- Format toggle between uppercase and lowercase, and between hyphenated and compact
  (no hyphens) representations.
- Copy all button, plus a copy button on each individual UUID row.
- A small counter showing how many UUIDs have been generated since the pane opened,
  reset on close.

**Behaviors and edge cases handled**

- Uses `crypto.randomUUID()` when available. Falls back to `crypto.getRandomValues`
  with a manual version 4 UUID construction in older browsers that do not support
  `randomUUID`. The fallback is bit-for-bit equivalent, including setting the version
  nibble to 4 and the variant bits to 10.
- Never uses `Math.random`. This is important because UUIDs are frequently used as
  identifiers and a non-cryptographic source would be a real problem if any of them
  ever touched a security-sensitive context.

### 7. Password Generator

- **id:** `password`
- **category:** Code
- **Library:** none

Generates random passwords with configurable length and character sets, and shows an
estimate of the password's strength.

**Features in v1**

- Length slider from 8 to 128, defaulting to 24.
- Character set toggles: lowercase, uppercase, digits, symbols. At least one must
  remain enabled; the last enabled toggle is disabled so it cannot be turned off.
- "Exclude ambiguous" toggle that removes `0`, `O`, `o`, `1`, `l`, `I`, and `|`.
- Generate button, plus regenerate-on-length-change.
- A strength meter below the password showing estimated entropy in bits and a
  qualitative label (weak, fair, good, strong, excellent), based on the entropy of
  the chosen alphabet and length.
- Copy button.
- Optional "generate multiple" mode that shows a list of 10 passwords at once, for
  when the user is setting up many accounts.

**Behaviors and edge cases handled**

- Character selection uses rejection sampling against `crypto.getRandomValues` to
  avoid the modulo bias that comes from naively mapping random bytes to character
  indices. When the byte pool would overflow the character set size, bytes that fall
  outside the valid range are discarded and new ones are drawn. The bias avoided is
  small but real, and the fix costs almost nothing.
- Guarantees that at least one character from each enabled set appears in the
  generated password, by generating the required characters first and then filling the
  remainder before shuffling.
- Never displays the password in the URL, never logs it, and never writes it to
  `sessionStorage`. The generated password exists only in the tool's state and is
  destroyed when the pane is closed.

### 8. Word and Character Counter

- **id:** `word`
- **category:** Text
- **Library:** none

Counts words, characters, and lines in a block of text, and estimates reading time.

**Features in v1**

- Live counts updated on every input event: characters (with and without spaces),
  words, sentences, paragraphs, and lines.
- Reading time estimate at 200 words per minute, shown in the form "about N minutes".
- Speaking time estimate at 130 words per minute.
- Longest word and average word length.
- Top 10 most frequent words, excluding common stopwords by default, with a toggle to
  include them.
- Case-sensitive and case-insensitive toggle for the frequency list.
- Clear button that empties the input and resets all counts.

**Behaviors and edge cases handled**

- Word counting uses a Unicode-aware regular expression that treats CJK characters
  and text without spaces between words sensibly, rather than splitting only on
  whitespace. The result is closer to what users actually expect than a naive
  `split(/\s+/)`.
- Line counting distinguishes between "lines" (number of newline-separated segments,
  minimum of one for non-empty input) and "non-empty lines" (lines containing at
  least one non-whitespace character). Both are shown, labeled clearly.
- Trailing whitespace does not create a phantom final line.
- The frequency list ignores case by default when grouping, but displays the most
  common casing of each word.

### 9. Case Converter

- **id:** `case`
- **category:** Text
- **Library:** none

Converts text between common casing conventions. Every conversion is applied to the
same input, so the user can see all possible results at once and copy whichever one
they need.

**Features in v1**

- One input, and below it a stacked list of converted outputs. Each row has the name
  of the convention, the converted text, and a copy button.
- Conventions shown: UPPERCASE, lowercase, Title Case, Sentence case, camelCase,
  PascalCase, snake_case, kebab-case, CONSTANT_CASE, and dot.case.
- A toggle for "trim whitespace" that runs before conversion, and a toggle for
  "collapse multiple spaces" that also runs before conversion.
- The input persists across pane close via `sessionStorage`, so the user can reopen
  the pane and find their text still there.

**Behaviors and edge cases handled**

- Word splitting for the camel, snake, and kebab variants detects boundaries not just
  on whitespace but also on existing case transitions (the boundary in `myVarName`
  and `MyVarName`) and on existing separators (`_`, `-`, `.`). This means all ten
  conventions can be applied to input in any of the ten conventions without producing
  nonsense like `my_var_name` becoming `myVar_name`.
- Acronyms are preserved where reasonable. `parseHTML` becomes `parse-html` in
  kebab-case and `parseHtml` in camelCase, matching common code style conventions
  rather than mangling the acronym.
- Non-ASCII characters pass through unchanged. Only the ASCII letter case is modified.
- Title Case follows a conservative rule: the first and last word are always
  capitalized, small words like "a", "an", "the", "of", "in", "on" are lowercased
  when they are not at the start or end, and every other word is capitalized.

### 10. Unix Timestamp Converter

- **id:** `timestamp`
- **category:** Time
- **Library:** none

Converts between Unix timestamps, ISO 8601 strings, and localized date-time strings,
and provides a live clock showing the current Unix timestamp.

**Features in v1**

- A live "current timestamp" display at the top, updating once per second, with a
  copy button.
- Three inputs arranged as a "convert from any" group: a Unix timestamp field
  (seconds), a Unix timestamp field (milliseconds), and a date-time field that
  accepts ISO 8601, RFC 2822, and the localized string format the browser produces.
  Editing any one of them updates the other three immediately.
- A time zone selector below the date-time field, defaulting to the browser's local
  time zone, with a list of common zones plus UTC.
- A relative-time line below the conversion showing "3 days ago", "in 2 hours", and
  so on, using `Intl.RelativeTimeFormat`.
- A "units" line showing the current timestamp expressed in seconds, milliseconds,
  minutes, hours, days, and years since epoch, for the currently selected value.

**Behaviors and edge cases handled**

- Accepts Unix timestamps in seconds by default but auto-detects millisecond values
  by magnitude: any input with 13 or more digits is treated as milliseconds. The
  digit count is displayed so the user can verify which interpretation was used.
- Date parsing uses `Date.parse` and falls back to a clear error when the input is
  not in a recognized format. The accepted formats are listed in the hint text rather
  than left as a guessing game.
- Negative timestamps (dates before 1970) are handled correctly in both directions.
- The time zone selector uses the `timeZone` option of `Intl.DateTimeFormat`, so no
  time zone database is bundled and no library is required.
- Leap seconds and DST transitions are handled by the browser's date implementation;
  the tool does not attempt to correct for either, because doing so would produce
  results that disagree with every other timestamp tool the user has.

### 11. Color Converter

- **id:** `color`
- **category:** Color
- **Library:** none

Converts a color between HEX, RGB, and HSL representations, with a live preview and
derived palette suggestions.

**Features in v1**

- A single color input: the user can type in any of the three formats, or pick a
  color from the native browser color picker attached to a swatch.
- Three output rows, one for each format (HEX, RGB, HSL), each with a copy button.
  Editing any row's input updates the other two.
- A live preview swatch at the top of the pane, sized to the pane width.
- A palette strip below the preview showing five derived colors: a lighter tint, a
  darker shade, the complementary color, and two analogous colors at ±30 degrees of
  hue.
- A contrast checker against white and against black, showing WCAG AA and AAA pass
  or fail for each. This is the feature most users of other color converters end up
  wanting, so it is included in v1.

**Behaviors and edge cases handled**

- HEX input accepts three, four, six, and eight character forms, with or without a
  leading `#`. Three- and four-character forms are expanded to six and eight before
  parsing.
- Alpha channels are preserved through round-trips. If the user enters an
  eight-character HEX with alpha, the RGB and HSL outputs include the alpha value
  explicitly labeled.
- RGB input accepts both `rgb(255, 0, 0)` and `rgba(255, 0, 0, 0.5)` forms, as well
  as space-separated modern syntax (`rgb(255 0 0 / 50%)`), since all three are valid
  CSS.
- HSL conversion uses the standard formulas rather than a CSS parser, because the
  exact HSL representation is needed for the palette derivation and CSS's computed
  values do not expose it directly.
- Out-of-range channel values (an RGB component over 255, a hue over 360, a
  percentage over 100) are clamped rather than rejected, with the clamping noted in
  a small hint under the field.
- The color picker attached to the swatch follows the pane's theme, so in dark mode
  the picker chrome is dark.

### 12. MOTD Editor

- **id:** `motd`
- **category:** Minecraft
- **Library:** none

A visual editor for Minecraft server MOTDs. The user edits styled text in a
`contenteditable` surface and gets the same MOTD in three serialization formats:
legacy § codes, a JSON text component, and MiniMessage. A live server-list preview
card shows exactly what a player would see in the multiplayer menu.

**Features in v1**

- Rich text editor with real visual formatting: 16 named colors plus a hex color
  picker, bold, italic, underline, strikethrough, obfuscated, and reset.
- Three stacked output panels, each with a copy button: legacy § string (including
  `§x§R§R§G§G§B§B` hex form), JSON text component (`{"text":"","extra":[...]}`), and
  MiniMessage (`<gold>`, `<bold>`, `<#FFAA00>`, `<gradient:red:blue>`,
  `<rainbow>`).
- Live two-line server-list preview card, dark surface, monospace approximation of
  the Minecraft font (the real font is not redistributable).
- "Load example" button that loads a two-line MOTD using named colors, hex, and at
  least one style toggle.
- Soft validation warnings, not hard errors: one when a visible line exceeds 59
  characters (the point where vanilla clips), one when the MOTD is more than two
  visible lines, and one when a MiniMessage tag is unbalanced.
- Persists the editor document to `toolshed:motd` with a 500 ms debounce; restores
  on mount.

**Behaviors and edge cases handled**

- The editor model is a list of styled spans, not a DOM snapshot. Paste is
  normalized to plain text plus explicit style toggles, so pasting from a browser
  or word processor never carries hidden markup into the outputs.
- The legacy serializer emits `§x§R§R§G§G§B§B` for hex colors and collapses
  consecutive formatting codes where safe. It resets style with `§r` at the end of
  the line if any style is still active, because MOTDs inherit state into the
  second line otherwise.
- The JSON serializer builds a root `{"text":""}` component with an `extra` array,
  matching the shape real servers send and the shape tools like mcsrvstat parse.
  Adjacent spans with identical style are merged to keep the JSON readable.
- MiniMessage output uses the Paper/Velocity tag names and escapes `<` inside text
  content as `\<` so a literal angle bracket does not become a tag. Gradient and
  rainbow are emitted as tags only when the user explicitly toggles them; the v1
  editor does not attempt to infer gradients from solid colors.
- The warning for line length counts visible characters after stripping § codes
  and MiniMessage tags, so a heavily formatted but short line does not false-positive.
- No `position: fixed`; the preview card sits inline above the outputs and shrinks
  correctly at 320px pane width.

### 13. Effect Command Generator

- **id:** `effect`
- **category:** Minecraft
- **Library:** none

Builds `/effect` commands for a chosen Java Edition version. The command itself is
small; the work is the version matrix, because 1.12 has no `effect give` subcommand
and infinite duration only exists from 1.19.4 onward.

**Features in v1**

- Version selector with five buckets: `1.12`, `1.18`, `1.20`, `1.21`, and `26.1`.
  The `1.21` bucket covers 1.21.0 through 1.21.6. The effect command did not change
  between 1.21.0 and 1.21.6, so this bucket has no secondary toggle.
- Target selector field: `@p`, `@s`, `@a`, `@r`, or a player name.
- Effect picker with every vanilla status effect, searchable by ID and display name.
  Effects not present in the selected version are hidden.
- Duration mode: seconds, or `infinite`. The `infinite` mode is only enabled for
  1.19.4 and later. On older versions the control is replaced with a note, and the
  tool suggests a large finite duration instead of silently emitting invalid syntax.
- Amplifier field with the zero-based rule stated inline: amplifier `0` is level I,
  amplifier `4` is level V.
- Hide particles toggle, mapped to the boolean form the selected version expects.
- Multiple effects can be queued in one editing session. Each queued effect renders
  its own command.
- Output modes, switchable with a selector:
  - **Single command** for the currently focused effect.
  - **Command stack**, one command per queued effect, in order.
  - **`.mcfunction` download**, with the same lines and no leading slash.
  - **Command block chain** note listing the block type and the order to place them.
- Copy button for the active output mode, plus a per-line copy button in command
  stack mode.
- Presets: Immortal (Speed II + Resistance IV, infinite), Night Vision forever,
  Fire Resistance forever, Glowing marker (finite), Blindness trap. Each preset
  declares a minimum version and is disabled, with the reason shown, when the
  selected version cannot express it.
- Persists the form and the effect queue to `toolshed:effect` with a 500 ms
  debounce; restores on mount.

**Behaviors and edge cases handled**

- Version serialization is keyed by capability, not by version string. A single
  effect at level II for 30 seconds serializes as:
  - `1.12`: `/effect @p speed 30 1` - no `give` subcommand, unnamespaced effect
    name, seconds in the fourth position.
  - `1.18` / `1.20`: `/effect give @p minecraft:speed 30 1`
  - `1.21` / `26.1`, finite: `/effect give @p minecraft:speed 30 1`
  - `1.21` / `26.1`, infinite: `/effect give @p minecraft:speed infinite 1`
- `hideParticles` is the last optional argument, so selecting it without setting an
  amplifier forces an explicit `0` placeholder:
  `/effect give @p minecraft:glowing 30 0 true`. The tool never emits a bare
  `hideParticles` in the amplifier position.
- The `infinite` keyword is never emitted below 1.19.4. Presets and manual input
  that request it on an older version produce a validation error with a hint, not a
  command that silently fails in game.
- The command applies exactly one effect. Multi-effect requests always render as a
  command stack, never as one command. The preset for Speed + Resistance infinite
  therefore outputs two lines, which is what actually works.
- Amplifier values are clamped to 0–255 with a hint, because values above 255 wrap
  in game and produce effects the user did not ask for.
- Effect IDs are version-filtered. Effects added after the selected version are
  hidden from the picker; an effect queued before the user changed the version is
  flagged in the row rather than removed, so the user does not lose work silently.
- The `.mcfunction` download uses LF line endings and no trailing blank line, so it
  loads without the "empty command" warning datapacks emit otherwise.
- No `position: fixed`; the queue and outputs stack inline and stay usable at 320px
  pane width.

### 14. Give Command Generator

- **id:** `give`
- **category:** Minecraft
- **Library:** none

Builds a valid `/give` command for a chosen Java Edition version. The tool covers
the full vanilla item registry and the version-specific syntax eras that changed the
item argument three times between 1.20.5 and 1.21.5. Four item families - potions,
fireworks, attribute items, and item frames - get guided builders because their
payloads are the part users get wrong.

**Features in v1**

- Version selector with five buckets: `1.12`, `1.18`, `1.20`, `1.21`, and `26.1`.
  The `1.21` bucket covers 1.21.0 through 1.21.6; because 1.21.5 changed text
  components from JSON strings to SNBT, the bucket exposes a secondary toggle
  between "1.21.0–1.21.4" and "1.21.5–1.21.6" and defaults to the latter.
- Target selector field: `@p`, `@s`, `@a`, `@r`, or a player name.
- Full item registry per version: every vanilla item ID, searchable by fuzzy match
  on ID and display name. Items added or removed in a version are hidden when that
  version is selected. The registry is embedded in the module; there is no
  after-load fetch.
- Count field with the 1–99 cap enforced (1.21.5+ also caps at 99; earlier versions
  allow larger values, shown in a hint).
- **Generic mode**: a structured builder for custom name, lore, enchantments,
  unbreakable, and custom model data, written in the correct shape for the selected
  version. This is the mode every item gets.
- **Guided mode**: four item families get a dedicated builder instead of the generic
  payload fields. The item picker stays the same; the payload section below it
  changes shape.

**Guided builders**

1. **Potions** - covers `potion`, `splash_potion`, `lingering_potion`, and
   `tipped_arrow`. Effect list with per-effect duration in **ticks** and amplifier,
   plus a base potion type selector (`water`, `mundane`, `thick`, `awkward`, and the
   named potions) for the non-custom form. Custom effects serialize to
   `CustomPotionEffects` (1.12, 1.13–1.20.1), `custom_potion_effects` (1.20.2–1.20.4),
   or `potion_contents={custom_effects:[...]}` (1.20.5+, SNBT from 1.21.5).
   The builder states plainly that item durations are finite ticks and links to the
   effect tool for infinite duration, because a potion cannot grant it.
2. **Fireworks** - flight duration (1–3 by default, hint mentions the pre-1.20.5
   practical cap) and an explosion list. Each explosion has a shape (small ball,
   large ball, star, creeper, burst), a color list, a fade-color list, trail, and
   twinkle. Colors are collected as HEX in the UI and packed to the decimal RGB
   integers the format requires, which is the main reason this builder exists.
   Serializes to `Fireworks:{Flight,Explosions:[...]}` (pre-1.20.5) or
   `fireworks={flight_duration,explosions:[...]}` (1.20.5+).
3. **Attribute items** - attribute type, slot (`any`, `mainhand`, `offhand`, armor
   slots), operation (add value, add multiplier, multiply), amount, and modifier ID.
   Serializes to `AttributeModifiers` NBT (pre-1.21),
   `attribute_modifiers=[...]` (1.20.5–1.20.x), or the 1.21+ component shape with its
   stricter identifier rules. The builder generates a namespaced modifier ID when the
   user leaves it blank, so the command never fails validation on a missing ID.
4. **Item frames** - normal vs glow as a checkbox that switches the item ID between
   `item_frame` and `glow_item_frame`, plus an "invisible" toggle. Serializes to
   `EntityTag:{Invisible:1b}` (pre-1.20.5) or
   `entity_data={id:"minecraft:item_frame",Invisible:1}` (1.20.5+), with the inner
   entity ID kept in sync with the chosen frame type.

Everything outside these four families stays on the generic builder plus the raw
advanced field. Every item is selectable; four families have guided builders. That is
the scope, stated plainly.

**Presets**

- **Invisible item frame** - normal and glow, serialized per era.
- **Speed + Resistance potion** - finite custom effects, for 1.13+ and 1.20.5+.
- **RGB multi-burst firework** - shape, colors, fade, trail, twinkle.
- **Growth stick** - attribute modifier on a stick, 1.20.5+.
- Each preset declares a minimum version and is disabled, with the reason shown,
  when the selected version cannot express it.

- Raw advanced field: whatever the user types is appended verbatim, so the tool
  stays useful for payloads no builder models.
- Copy button for the finished command, and a "copy as tellraw-style text component"
  variant for the custom name so the user can reuse it.
- Persists the whole form to `toolshed:give` with a 500 ms debounce; restores on
  mount.

**Behaviors and edge cases handled**

- Version serialization is keyed, not best-effort. The same paper with a custom
  name and model data produces four different strings:
  - `1.12`: `/give @p minecraft:paper 1 0 {display:{Name:'{"text":"Guild Pass","italic":false}'},CustomModelData:12}`
  - `1.18` / `1.20`: `/give @p minecraft:paper{display:{Name:'{"text":"Guild Pass","italic":false}'},CustomModelData:12} 1`
  - `1.21.0–1.21.4`: `/give @p minecraft:paper[custom_name='{"text":"Guild Pass","italic":false}',custom_model_data=12] 1`
  - `1.21.5–1.21.6` and `26.1`: `/give @p minecraft:paper[custom_name={text:"Guild Pass",italic:false},custom_model_data={floats:[12f]}] 1`
  The serializer refuses to emit a mixed-era command. Changing the version
  re-serializes the existing form state and flags any field the new version cannot
  express, instead of leaving stale syntax behind.
- 1.12 accepts the namespaced ID `minecraft:paper` even though numeric IDs were
  still common, so the item picker stays identical across versions and the tool
  never needs a numeric-ID table.
- `custom_model_data` is the most version-sensitive component: a bare integer in
  1.20.5–1.21.3, `{floats:[Nf]}` from 1.21.4 onward. The builder switches shape
  with the version and reports a validation error if the raw advanced text
  contradicts the structured builder.
- Text components are escaped for the command context: single quotes around JSON
  strings where the version expects JSON, bare SNBT where the version expects SNBT,
  and no unescaped double quotes inside the `custom_name` value.
- Potion durations are ticks and are validated against the format's limits; a
  duration of `-1` or `0` is rejected with a hint, because a zero-tick effect on a
  potion item is invisible in game and looks like a tool bug.
- Firework colors accept HEX input and are converted to the packed decimal integers
  the format uses. A color list longer than the format allows is truncated with a
  warning rather than producing a command the server rejects.
- Attribute amounts are validated as doubles; the builder does not silently round.
  Modifier IDs are namespaced and lowercased.
- Item frame `entity_data` keeps the inner entity ID matched to the frame item ID.
  A mismatched pair is the most common reason an invisible frame comes out wrong,
  so the tool does not let the user create one by accident.
- The item registry is embedded as a version-tagged array in the module, not
  fetched. This keeps the "no network request after page load" guarantee intact
  and means the tool works offline after the shell loads.

### 15. Markdown Editor and Preview

- **id:** `markdown`
- **category:** Text
- **Library:** `marked` 12.x, `DOMPurify` 3.x

A split-pane markdown editor. The left side is a markdown source editor with a
formatting toolbar and keyboard shortcuts; the right side is a live preview rendered
as sanitized HTML. Edits appear in the preview as the user types, with a short
debounce.

**Features in v2**

- Split-pane layout: source on the left, preview on the right. On panes narrower
  than 480px the two stack vertically with a toggle.
- Formatting toolbar above the editor: bold, italic, strikethrough, heading, link,
  image, inline code, code block, blockquote, unordered list, ordered list,
  horizontal rule, table. Each button wraps the selection or inserts the syntax at
  the cursor.
- Keyboard shortcuts: `Ctrl+B`/`Cmd+B` bold, `Ctrl+I`/`Cmd+I` italic, `Ctrl+K`/`Cmd+K`
  link, `Ctrl+Shift+C` code, `Ctrl+Shift+7` ordered list, `Ctrl+Shift+8` unordered
  list, `Ctrl+Shift+9` blockquote. A collapsible "Shortcuts" panel below the toolbar
  lists them.
- Live preview updates 150 ms after the last keystroke. During rapid typing the
  previous render stays visible; no spinner.
- Synchronized scroll between editor and preview, suspended for 500 ms after either
  pane is manually scrolled.
- Preview is sanitized through `DOMPurify` before rendering. Inline HTML in the
  source is escaped by default; an "Allow HTML in preview" toggle enables rendering,
  and DOMPurify still strips scripts, event handlers, and `javascript:` URLs.
- Copy buttons for rendered HTML and for the raw markdown source.
- Download buttons: save source as `.md`, save render as `.html`.
- "Load example" button that loads a document exercising headings, lists, links,
  code blocks, tables, and blockquotes.
- Word count and reading-time line at the bottom, using the same calculation as the
  word counter tool.

**Behaviors and edge cases handled**

- The editor is a `<textarea>`, not a `contenteditable`. Undo/redo and native
  keyboard behavior are the browser's, and formatting is applied by inserting
  markdown syntax at the selection. This avoids the selection-loss bugs
  `contenteditable`-based markdown editors have on Safari.
- Wrapped text is reselected after insertion so a second shortcut press toggles the
  formatting off.
- `Ctrl+K` with no selection inserts `[text](url)` and selects `text`; with a
  selection it wraps the selection and selects `url` so typing replaces it.
- Preview links open in a new tab with `rel="noopener noreferrer"`.
- Malformed markdown (unclosed fence, unclosed emphasis) renders as literal text
  rather than swallowing the rest of the document.
- Documents over 200 KB of source throttle the preview debounce to 500 ms and show a
  "Preview throttled" note in the status bar.
- GFM tables, task lists, strikethrough, and autolinks are enabled. Footnotes are
  not, because marked's footnote extension reshapes output in ways users do not
  expect.
- Persists the source and toolbar state to `toolshed:markdown` with a 500 ms
  debounce; restores on mount.

### 16. Discord Webhook Editor

- **id:** `discord-webhook`
- **category:** Communication
- **Library:** none (uses `fetch` to the user-supplied webhook URL)

A composer and sender for Discord webhooks. The user pastes a webhook URL, builds a
message (content and/or embeds), previews it in a Discord-style mock, and sends it.
Existing messages sent by the same webhook can be fetched, edited, and deleted by
message ID. Messages can be exported to JSON and loaded back from JSON, so a payload
can be saved, shared, or versioned outside the tool.

**Features in v2**

- Webhook URL field with inline validation for
  `https://discord.com/api/webhooks/<id>/<token>` and the `discordapp.com` form. The
  token is never logged, never placed in the URL hash, and never included in the
  copyable payload.
- Message composer with two sections: **Content** (plain text, 2000-character cap
  with live counter) and **Embeds** (up to 10 per message, each with title,
  description, URL, color, author name/icon/URL, footer text/icon, image, thumbnail,
  and up to 25 fields with name/value/inline).
- Username and avatar URL overrides for the webhook message, plus a TTS toggle.
- Live Discord-style preview card beside the composer (or below it on narrow panes)
  approximating Discord's embed rendering: title in blue, description in gray, fields
  in a grid, footer with timestamp.
- Send button that POSTs the JSON payload to the webhook URL. A collapsible "Payload"
  panel shows the exact JSON before sending.
- Message ID field with **Fetch**, **Edit**, and **Delete** actions. Fetch populates
  the composer from the message so edits are edit-in-place. Delete requires a
  two-step confirmation. Message IDs are accepted as snowflakes and as
  channel-message URLs.
- **Export JSON** button that downloads the current message as a `.json` file, and a
  companion **Copy JSON** action that puts the same JSON on the clipboard. The
  exported document is exactly the payload that would be POSTed (content, embeds,
  username, avatar_url, tts, and any other top-level fields the composer holds),
  minus the webhook URL, token, and message ID, which are never written to the
  export.
- **Load JSON** button with a file picker, plus drag-and-drop of a `.json` file onto
  the composer. Loading populates the composer fields from the file, replacing the
  current message. A small banner confirms what was loaded ("Loaded 2 embeds, 340
  chars of content") and offers an Undo that restores the previous composer state
  for the session.
- Rate-limit handling: reads `X-RateLimit-Remaining`, `X-RateLimit-Reset-After`, and
  `Retry-After` from Discord's response. When rate-limited, a countdown banner appears
  and the Send/Edit/Delete buttons are disabled until the window resets.
- Discord API errors are surfaced in the standard error banner with the response's
  `code`, `message`, and `errors` fields, plus a hint mapping common codes (10015
  unknown webhook, 50035 invalid form body, 10008 unknown message, 50005 cannot edit
  a message authored by another user) to plain language.
- "Fetch webhook info" button that GETs the webhook URL and shows name, channel ID,
  guild ID, and avatar, confirming the URL is valid before composing.
- Copy button for the JSON payload.

**Behaviors and edge cases handled**

- **This tool is the single documented exception to the "no network request after
  page load" rule.** Every other tool is local; this one contacts `discord.com` and
  `discordapp.com` only when the user explicitly clicks Send, Fetch, Edit, Delete, or
  Fetch webhook info. Export, Load, Copy JSON, and all other operations are local.
  The About page, the tool's empty state, and the `## External sources` whitelist
  must all state this plainly, and the whitelist must add `discord.com` and
  `discordapp.com` scoped to this tool.
- The composer enforces Discord's limits locally before sending: 2000 chars of
  content, 6000 chars across all embeds per message, 256-char embed title, 4096-char
  description, 1024-char field name and value, 25 fields per embed, 10 embeds per
  message. Violations show an inline validation error and disable Send rather than
  letting Discord reject the request. The same validation runs on loaded JSON, so a
  file that exceeds limits still loads for editing but keeps Send disabled until the
  user fixes it, with the violating fields flagged inline.
- Empty content plus empty embeds is rejected locally (Discord returns 400) with a
  banner explaining that at least one of content or embeds is required.
- Embed color is entered as HEX and converted to the decimal integer Discord expects;
  the preview shows it as the embed card's left border. Export keeps the integer, not
  the HEX, so the file matches Discord's payload shape.
- **Export/import round-trips.** Exporting and immediately loading the same file
  produces an identical composer state and an identical payload on the Payload panel.
  Fields the composer does not model (for example `allowed_mentions`, `components`,
  or `flags`) are preserved verbatim through a load-then-export cycle and shown in the
  Payload panel as "pass-through fields", so importing a hand-written or
  Discord-generated payload does not silently drop data.
- **Load accepts two shapes.** A webhook execute payload (`content`, `embeds`,
  `username`, `avatar_url`, `tts`, ...) loads directly. A Discord message object
  returned by `GET /channels/{id}/messages/{id}` or by the tool's own Fetch action
  (which also carries `id`, `channel_id`, `timestamp`, `author`, `webhook_id`, ...)
  is detected by the presence of `id` + `embeds`/`content` + `timestamp` and its
  editable fields are extracted; the read-only metadata fields are ignored and noted
  in the load banner. This means a user can paste a fetched message's JSON and get the
  composer populated without hand-trimming.
- A loaded JSON that contains a `webhook` / `url` / `token` field is not used to
  populate the webhook URL field. The URL field stays under the user's control, and
  the import banner notes that an embedded URL was ignored for safety.
- Malformed JSON, a non-object root (array, string, number), or a JSON file over
  256 KB is rejected with the standard error banner and leaves the current composer
  state untouched. The hints distinguish "not valid JSON" from "valid JSON but not a
  message payload".
- Loading an empty `{}` is accepted and clears the composer to its empty state, with
  the same Undo offer as any other load.
- Editing a message the webhook did not send returns Discord's 50005; the tool
  detects this and hints that the message ID must belong to a message sent by this
  webhook.
- Forum-channel webhook URLs and interaction endpoints are detected and rejected with
  a hint that this tool supports standard channel webhooks only.
- No `position: fixed`; preview card, payload panel, and error banners stack inline.
- Persists the composer state (excluding the token, which is stored separately) to
  `toolshed:discord-webhook` with a 500 ms debounce. The last loaded file's contents
  are not written to `sessionStorage`; only the resulting composer state is.

### 17. Color Palette Generator

- **id:** `palette`
- **category:** Color
- **Library:** none

Generates a color palette and exports it as a CSS file. The user chooses how many
colors, optionally pins a base color, and either randomizes or derives the palette
from the base. Individual swatches can be locked and the rest re-rolled.

**Features in v2**

- Color count selector: 3 to 12 colors, defaulting to 5.
- Base color input (optional). When set, the palette is derived from it using the
  selected harmony rule; when empty, the palette is fully random.
- Harmony rule selector, enabled only when a base color is set: Analogous,
  Complementary, Split-Complementary, Triadic, Tetradic, Monochromatic. Each rule
  rotates hue around the base and varies saturation and lightness within bounded
  ranges so the result is usable, not neon.
- Randomize button regenerates all unlocked swatches. With a base color set, the base
  swatch stays fixed and the others re-roll within the harmony rule.
- Per-swatch lock toggle. A "lock all" / "unlock all" pair handles the common case.
- Each swatch shows the color and its HEX, with RGB and HSL on hover or focus.
  Clicking a swatch copies its HEX via `ctx.copy`.
- Output format selector: CSS custom properties, plain HEX list, or SCSS variables.
  The CSS output includes `:root { --color-1: #...; }` plus a comment header with the
  generation parameters (base color, harmony rule, count) so a palette is
  reproducible from the file alone.
- Contrast row under each swatch showing ratio against white and against black with
  AA/AAA badges, reusing the color converter's contrast logic.
- Palette name field used as the CSS comment header and the download filename
  (`<name>.css`).
- Persists palette, base color, harmony rule, count, and locks to `toolshed:palette`
  with a 500 ms debounce.

**Behaviors and edge cases handled**

- Random generation uses `crypto.getRandomValues`, not `Math.random`, for both the
  initial random palette and the harmony-derived saturation/lightness jitter.
- Harmony derivation works in HSL, not RGB, because hue rotation and S/L clamping are
  only meaningful in HSL. The conversion formulas are shared with the color converter
  rather than duplicated.
- When the requested count is incompatible with the rule (e.g. 7 colors under
  Triadic), the extras beyond the rule's natural set are generated as tints and shades
  of the rule's colors, with a hint explaining this.
- The palette never produces duplicates: a colliding hue is nudged by 1° and
  regenerated, up to a bounded number of attempts, before the swatch is left as-is
  with a warning.
- Locked swatches are excluded from regeneration but included in the output as fixed
  custom properties.
- The download uses the CSS shown in the output panel, not a re-serialization, so
  what the user sees is what they download.
- Contrast ratios use the same WCAG relative luminance formula as the color
  converter, so the two tools never disagree.
- Swatch grid is responsive: 2 columns at 320px pane width, 3 at 480px, 4 at 640px
  and above. Swatches never overflow.
- No `position: fixed`; grid, output, and contrast rows stack inline.

### 18. Audio to Color Visualizer

- **id:** `audio-visualizer`
- **category:** Audio
- **Library:** none

A real-time visualizer that maps audio features to color. The user drops a file, the
tool decodes it, and a canvas renders hue, saturation, brightness, and trails driven
by pitch, amplitude, spectral shape, and rhythm.

**Features in v3**

- File drop or picker accepting the audio formats the browser can decode (MP3, WAV,
  OGG, FLAC, M4A).
- Play, pause, and seek controls.
- Live canvas render where pitch maps to hue, amplitude maps to saturation and
  lightness, and beat detection maps to pulse and trail persistence.
- Mapping mode selector with three presets: **Spectral** (full-spectrum color),
  **Dominant pitch** (single hue driven by the strongest peak), and **Chroma**
  (twelve pitch classes mapped to a twelve-hue ring).
- "Freeze frame" toggle that pauses rendering on the current color state.
- "Copy palette" button that exports the current dominant colors as a CSS gradient
  via `ctx.copy`.
- Download the current canvas frame as a PNG.
- Settings persisted to `toolshed:audio-visualizer`; the audio file stays in memory
  for the tab and the empty state says so.

**Behaviors and edge cases handled**

- `AudioContext` is created on the first user gesture (file drop or play), not on
  mount, because Safari suspends contexts created without a gesture and the shell's
  mount budget is 50 ms.
- The file is decoded with `decodeAudioData` in an `OfflineAudioContext` first, then
  played back through an `AnalyserNode`; a decode failure (unsupported codec, corrupt
  file) shows the standard error banner with a hint listing the formats the browser
  rejected.
- The canvas is sized to its container with a `ResizeObserver` and re-renders cleanly
  at 320 px pane width, with no fixed positioning and no overflow.
- Raw FFT data is exponential-smoothed across frames so hue and lightness transition
  gracefully instead of flickering; the smoothing factor is exposed as a "Smoothness"
  slider.
- `requestAnimationFrame` is cancelled on cleanup, the `AudioContext` is closed, and
  any object URLs are revoked. The tool returns a cleanup callback for this.
- Beat detection compares short-term energy to a running average and triggers a pulse
  when the ratio crosses a threshold; a "Sensitivity" slider controls it.
- Visual output may use arbitrary hues; the palette restriction in section 7 governs
  shell chrome and tool UI, not canvas output. This is stated in the tool's empty
  state.
- The tool respects `prefers-reduced-motion` by defaulting the render rate lower and
  offering a "static palette only" mode.
- The **Chroma** mode uses the twelve-bin chromagram from the FFT rather than a pitch
  detector, which is accurate enough for visualization and avoids a DSP library.
- No CDN library. The Web Audio API provides everything: `AnalyserNode` for FFT,
  `AudioBufferSourceNode` for playback, `OfflineAudioContext` for decode.

### 19. Audio Editor

- **id:** `audio-editor`
- **category:** Audio
- **Library:** none (v1) — see Behaviors for the pitch-shift deferral

A waveform editor with real-time and offline audio processing. The user loads a file,
sees its waveform, selects a range, applies gain, filter, EQ, and playback-rate
adjustments, and exports the result as a WAV file. Everything runs in the browser.

**Features in v3**

- File drop or picker accepting the formats the browser can decode.
- Waveform canvas with click-to-seek, drag-to-select a range, and zoom.
- Trim, crop to selection, and fade in / fade out.
- Volume control via `GainNode`, with real-time preview and a dB scale.
- Speed control via `playbackRate` (tape-style: changes both speed and pitch, with a
  note in the UI stating this).
- Hz filter with a filter-type selector (lowpass, highpass, bandpass, notch) and
  cutoff and resonance controls, mapped to a `BiquadFilterNode`.
- A 3-band EQ (low shelf, mid peak, high shelf) with gain sliders, built from three
  `BiquadFilterNode`s.
- A small effects rack: delay, distortion (`WaveShaperNode`), and stereo pan, each
  with a bypass toggle.
- Play / pause / stop and a seek bar.
- Export the processed audio as a 16-bit PCM WAV file via `OfflineAudioContext` and a
  small inline WAV encoder (no library).
- Settings persisted to `toolshed:audio-editor`; the audio file stays in memory for
  the tab and the empty state says so.

**Behaviors and edge cases handled**

- **Independent pitch shifting and time stretching are deferred to a later version.**
  Every library that does this in the browser (SoundTouchJS, Bungee Pitch Shift,
  Rubber Band WASM) uses an `AudioWorklet`, which is loaded via
  `audioWorklet.addModule(url)` at runtime — a network request after page load that
  would violate the success criterion in the Scope section. The tool ships with
  `playbackRate` only and documents the deferral here and in the empty state. Adding
  a worklet library later requires an External sources exception, an
  `external-libs.md` entry, and an update to the About page, per the existing policy.
- `AudioContext` is created on the first user gesture (file drop or play), not on
  mount, for Safari's autoplay policy and the 50 ms mount budget.
- Decoding runs in `OfflineAudioContext` for the initial waveform; long files show
  the shell's skeleton state while decoding, which is what that state was reserved
  for in section 9.
- The waveform is drawn on a canvas at the pane's actual width using
  `devicePixelRatio` scaling, and re-renders on `ResizeObserver` at 320 px pane width
  with no overflow.
- Selection is stored as sample offsets, not pixels, so it survives resize and zoom.
- Offline rendering for export mirrors the real-time chain: the same `GainNode`,
  `BiquadFilterNode`, and delay/distortion/pan nodes are recreated in an
  `OfflineAudioContext` and rendered with the current parameter values, so what the
  user hears is what they export.
- WAV encoding is a small function writing a RIFF header, `fmt ` chunk, and `data`
  chunk in 16-bit little-endian PCM; no library is needed. A `download` attribute on
  a blob URL triggers the save.
- Files over 50 MB or over 10 minutes are rejected with a hint to trim elsewhere,
  because decoding a long stereo file can exceed 50 MB of float32 memory and stall
  the tab.
- Object URLs are revoked on cleanup; the `AudioContext` is closed;
  `requestAnimationFrame` is cancelled. The cleanup callback handles all three.
- No `position: fixed`. The waveform, controls, and effects stack inline and stay
  usable at 320 px.
- Export follows the same "what you see is what you download" rule as the Color
  Palette Generator: the encoder uses the current parameter values, not a
  re-serialization that could drift.

### 20. Table Viewer

- **id:** `table-viewer`
- **category:** Data
- **Library:** SheetJS Community Edition 0.20.x

A read-only viewer for spreadsheet files. The user drops an `.xls`, `.xlsx`, or `.csv`
file and gets a scrollable HTML table, a sheet selector when the workbook has multiple
sheets, and export options that feed the existing JSON tools.

**Features in v3**

- Drop zone or file picker accepting `.xls`, `.xlsx`, and `.csv`.
- Sheet selector when the workbook has more than one sheet.
- HTML table with sticky header row, horizontal scroll inside the pane, and a row
  limit with a "show all" toggle for large sheets.
- Column visibility toggles, so the user can hide columns they do not need.
- Sort by clicking a column header.
- Export the current sheet as CSV, TSV, or JSON — the JSON download is shaped to open
  directly in the JSON formatter and JSON to YAML tools, matching the "compose, don't
  navigate" principle.
- `ctx.copy` button for the current table as TSV.
- Error banner for malformed files, password-protected workbooks, and unsupported
  formats.
- Skeleton loading for files that take longer than 50 ms to parse.
- Settings persisted to `toolshed:table-viewer`; the file stays in memory for the tab
  and the empty state says so.

**Behaviors and edge cases handled**

- **SheetJS is the single dependency.** It is on jsDelivr (already whitelisted), parses
  `.xls`, `.xlsx`, and CSV from an `ArrayBuffer`, and exposes an `XLSX` global. The
  full build is roughly 900 KB minified because it covers dozens of formats, so the
  tool loads it on first use rather than in the shell. This is the second documented
  on-demand exception alongside the Discord Webhook Editor's explicit actions, and it
  is stated in the External sources section.
- **Password-protected workbooks** are detected and shown as an error banner: SheetJS
  Community Edition cannot decrypt them. The hint tells the user to remove the
  password in a desktop spreadsheet app first, rather than leaving them with a silent
  failure.
- **Formula cells** return the cached value, not the formula. This is stated in the
  tool entry and in the empty state so users do not expect a formula editor. A cell
  that has a formula with no cached value shows as empty with a tooltip.
- **Date cells** arrive as serial numbers by default. The tool formats them using the
  cell's number format when one is present, and shows a hint that the raw value is a
  serial date when it is not.
- **Merged cells** surface the value in the top-left cell only, matching how SheetJS
  models them. The tool does not promise a faithful Excel layout.
- **CSV delimiter detection** handles commas, semicolons, tabs, and quoted newlines; a
  manual override is available for files where detection guesses wrong.
- The row limit defaults to 1,000 rows with a "show all" toggle, because rendering a
  100,000-row table into the DOM would stall the pane and violate the 50 ms mount
  budget. The limit is per-sheet and resets when the sheet changes.
- Column count and width are handled with a horizontal scroll container inside the
  pane, so a 200-column sheet does not overflow the pane or the workspace, and the
  table remains usable at 320 px.
- Files over 10 MB are rejected with a hint to split them, because spreadsheet parsing
  is memory-heavy and a 10 MB `.xlsx` can expand to hundreds of thousands of cells.
- No `position: fixed`. The drop zone, table, and export buttons stack inline.

## External sources

Toolshed does not invent its own ecosystem standards. It inherits them. This section
lists the governing documents, the runtime dependencies, and the rules that decide
what may and may not be loaded from outside the repository. Anything not listed here
does not belong in the project.

### Ecosystem standard

The ruleset that governs Toolshed is maintained in the author's personal site
repository:

**`MrJuaumBR/MrJuaumBR.github.io`, file `skills/skills.md`**

Direct link:
`https://github.com/MrJuaumBR/MrJuaumBR.github.io/blob/main/skills/skills.md`

That document is the source of truth for shared design tokens, accessibility
expectations, responsive behaviour, and reusable interaction rules across every
project in the ecosystem (the main site, NCheats, Projectium, and Toolshed). It
delegates specifics to companion files, in particular:

- `theme-pallete.md` for the palette and theming contract.
- `external-libs.md` for the canonical list of approved external libraries.
- `qol-rules.md` for interaction rules, notifications, and keyboard behaviour.
- `style-policy.md` for visual direction and motion policy.

Toolshed treats those files as binding. Where this README and the skills repository
disagree, the skills repository wins, and the README is corrected. The design tokens
in the UI / UX section are a local projection of the ecosystem tokens, not a separate
system.

The `skills.md` document also defines a small set of universal shared assets,
`universal-global.css` and `universal-global.js`, which provide the floating
appearance launcher, the draggable settings window, palette persistence, locale
switching between US English and Brazilian Portuguese, and the scroll-to-top control.
Toolshed may adopt them where they fit; it is not required to adopt the main site's
skin. The load order rule from that document applies if they are used: the universal
CSS loads after project styles, and the universal JavaScript loads after the page and
its project scripts.

**SheetJS Community Edition 0.20.x**

- Used for: the Table Viewer only.
- Script: `https://cdn.jsdelivr.net/npm/xlsx@0.20.3/dist/xlsx.full.min.js`
- Policy: this is the single approved spreadsheet parser. It exposes an `XLSX`
  global. No other spreadsheet library is permitted, because mixing parsers across
  tools would produce inconsistent behaviour for the same input. The full build is
  loaded on first use by the Table Viewer rather than in the shell, because it is
  roughly 900 KB and most visitors will not open that tool. This is the second
  documented on-demand load exception alongside the Discord Webhook Editor's explicit
  actions.
- License: Apache-2.0.

### Runtime dependencies

All runtime dependencies are loaded from public CDNs. Nothing is vendored into the
repository, and there is no build step, no bundler, and no `node_modules`. Version
numbers are pinned. No dependency uses a `latest` URL, because a major-version jump
behind a floating tag would silently break the shell.

**Bootstrap 5**

- Used for: grid, form controls, buttons, utilities, and component primitives.
- Stylesheet: `https://cdn.jsdelivr.net/npm/bootstrap@5.3.9/dist/css/bootstrap.min.css`
- Script bundle: `https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js`
- Policy: load the stylesheet in `<head>`, load the bundle before the closing `</body>`
  and before any tool module that depends on Bootstrap's JavaScript. SRI hashes must
  be copied from the official page at `https://getbootstrap.com/docs/5.3/getting-started/introduction/`
  and updated whenever the version is bumped. The hashes are version-specific and a
  stale hash blocks the file entirely.
- License: MIT.

**Font Awesome 6 Free**

- Used for: every icon in the shell, the sidebar, pane headers, and inside tools.
- Stylesheet: `https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css`
- Policy: free tier only. No Pro icons, no kits, no icon fonts loaded from any other
  host. If an icon is not in the Free set, it is replaced with a free icon or a small
  inline SVG, not purchased and not substituted from a third-party icon pack.
- License: icons under CC BY 4.0, fonts under SIL OFL 1.1, code under MIT.

**jQuery 3.7**

- Used for: optional. Tools may use jQuery for DOM convenience, but it is not
  required and should not be introduced into a tool that does not already use it.
  New tools are written in vanilla JavaScript.
- Script: `https://code.jquery.com/jquery-3.7.1.min.js`
- Policy: load once, before any tool module that depends on it. Do not load jQuery
  UI, jQuery Migrate, or any plugin from a CDN other than the official jQuery CDN.
  A tool that pulls in a plugin must justify it in its tool entry and add the plugin
  to the whitelist below.
- License: MIT.

**Google Fonts**

- Used for: any webfont the shell or a tool needs beyond the system stack.
- Stylesheet pattern:
  `https://fonts.googleapis.com/css2?family=Family+Name:wght@400;500;600&display=swap`
- Policy: always use the `css2` endpoint, always request only the weights actually
  used, and always include `display=swap`. Do not self-host font files in the
  repository, and do not load fonts from any host other than `fonts.googleapis.com`
  and `fonts.gstatic.com`.
- License: per family, generally SIL OFL 1.1 or Apache 2.0.

**js-yaml 4.1**

- Used for: the JSON to YAML converter only.
- Script: `https://cdn.jsdelivr.net/npm/js-yaml@4.1.0/dist/js-yaml.min.js`
- Policy: this is the single approved YAML library. It exposes a `jsyaml` global.
  No other YAML parser is permitted, because mixing parsers across tools would produce
  inconsistent behaviour for the same input.
- License: MIT.

**marked 12.x**

- Used for: the Markdown Editor and Preview only.
- Script: `https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js`
- Policy: this is the single approved Markdown parser. It exposes a `marked` global.
  No other Markdown parser is permitted, because mixing parsers would render the same
  document differently across tools.
- License: MIT.

**DOMPurify 3.x**

- Used for: the Markdown Editor and Preview only, to sanitize rendered HTML.
- Script: `https://cdn.jsdelivr.net/npm/dompurify@3.2.4/dist/purify.min.js`
- Policy: this is the single approved HTML sanitizer. It exposes a `DOMPurify` global.
  Every rendered-HTML path in the Markdown tool goes through it; no tool renders
  untrusted HTML without it.
- License: MIT.

### Whitelist

The complete set of external hosts a Toolshed page is allowed to contact:

- `cdn.jsdelivr.net` for Bootstrap, js-yaml, marked, DOMPurify, and the Table Viewer's
  on-demand SheetJS load.
- `cdnjs.cloudflare.com` for Font Awesome.
- `code.jquery.com` for jQuery.
- `fonts.googleapis.com` and `fonts.gstatic.com` for Google Fonts.
- `mrjuaumbr.github.io` and `github.com` for links, not for assets.
- `discord.com` and `discordapp.com` for the Discord Webhook Editor only, and only
  for requests the user explicitly triggers (Send, Fetch, Edit, Delete, Fetch webhook
  info). This is the single documented exception to the "no network request after
  page load" guarantee.

Two exceptions to the "no network request after page load" guarantee are documented:

1. **Discord Webhook Editor** — contacts `discord.com` and `discordapp.com` on
   explicit user action (Send, Fetch, Edit, Delete, Fetch webhook info). This contacts
   user-supplied endpoints, not a library CDN.
2. **Table Viewer** — loads SheetJS from `cdn.jsdelivr.net` on first mount in a
   session, because the library is roughly 900 KB and most visitors will not open the
   tool. The load is a library fetch, not a data fetch, and it happens once per
   session.

Any request to a host not on this list is a bug. Any new dependency requires three
things before it can be added: an entry in `external-libs.md` in the skills
repository, an entry in this section, and a note in the tool entry that needs it.
The `SHELL.md` file mirrors this list for the shell's module loader, which enforces
the whitelist at runtime and refuses to load anything else.

### Hosting

Toolshed is served by GitHub Pages from the `toolshed` repository. There is no
server, no function runtime, no database, and no edge worker. The entire application
is static files served over HTTPS from GitHub's CDN. A custom domain is not used;
the canonical URL is `https://mrjuaumbr.github.io/toolshed/`.

### What is deliberately not used

No analytics, no error reporting service, no chat widget, no cookie banner library,
no A/B testing script, no font icon pack beyond Font Awesome Free, no CSS framework
beyond Bootstrap, no build tool, and no package manager at runtime. Tool data stays in
the browser except for explicit Discord actions; static libraries load from documented
CDNs, and the About page states this privacy position plainly.

### Attribution

Each external source is credited in the About page footer with a link to its project
home and its license. Bootstrap, jQuery, js-yaml, marked, and DOMPurify are MIT
licensed. Font Awesome Free is licensed per its component parts as noted above.
Google Fonts families carry their own licenses, which are listed on each family's
page. Toolshed itself is MIT licensed, and the full text is in `LICENSE` at the
repository root.

## v2 — Three New Tools

v2 adds the Markdown Editor and Preview, Discord Webhook Editor, and Color Palette
Generator. Window movement and resizing are part of the pane system in section 4, not
a separate version.

### New tools

- **Markdown Editor and Preview** — split-pane editor with toolbar, live sanitized
  preview, keyboard shortcuts, word count, copy, and download.
- **Discord Webhook Editor** — payload builder and preview, import/export, and
  explicitly triggered webhook/message actions. Credentials stay in the current tab
  and are excluded from exports.
- **Color Palette Generator** — random and harmony-based palettes with per-color
  locks, contrast information, and CSS/HEX/SCSS export.

### Window behavior

- Up to three windows can be open. Drag a title bar to move a window; resize from the
  east edge, south edge, or bottom-right corner. Windows remain inside the workspace.
- Desktop minimum size is 280 × 220 px. Resize handles are visible on hover or keyboard
  focus. At 720 px and narrower, windows stack full-width, the resize handles are
  hidden, and each window gets a usable minimum height instead of overlapping.
- Resizing works with a pointer or keyboard. Arrow keys change the active dimension by
  12 px; Shift+Arrow changes it by 40 px. Home and End move the active dimension to
  its minimum or maximum. Edge handles expose separator orientation and pixel values
  to assistive technology.
- Window position and size are stored per window in `sessionStorage` under
  `toolshed:geometry`; this state is scoped to the current tab. Closing a window
  reindexes the remaining geometry. The hash continues to represent open tools and
  focus, not window dimensions.
- Resizing an unfocused window does not change which tool receives keyboard input.

### New tools

- **Markdown Editor and Preview** — split-pane editor with toolbar, live sanitized
  preview, keyboard shortcuts, word count, copy, and download.
- **Discord Webhook Editor** — payload builder and preview, import/export, and
  explicitly triggered webhook/message actions. Credentials stay in the current tab
  and are excluded from exports.
- **Color Palette Generator** — random and harmony-based palettes with per-color
  locks, contrast information, and CSS/HEX/SCSS export.

## Scope

This section defines what Toolshed is, what it is trying to achieve, what it will and
will not do, and how success is measured. It is the contract the rest of the README
serves. When a proposed change conflicts with this section, either the change is
rejected or this section is edited first and the rest of the README follows.

### 1. Mission

Toolshed is a small, fast, private set of browser-only tools that live in a single
workspace shell. Every tool runs entirely in the user's browser, requires no account,
upload, or server, and can be opened next to any other tool so its output can feed
another tool's input without leaving the page.

The project exists because most "free online tools" are heavy, ad-ridden, and quietly
upload data to a server. Toolshed is the opposite on all three counts. It is built to
be read in one sitting, audited in another, and used for years without an account.

### 2. Goals

1. **Everything client-side.** Tools run in the browser without a backend. The Discord
   Webhook Editor contacts Discord's API only on explicit user action. No data leaves
   the browser for analytics, errors, or anything else.
2. **Fast.** Every tool mounts in under 50 ms. No spinners on open. No blocking work
   on the input path unless the input is large enough to justify it.
3. **Consistent.** Every tool looks like every other tool. Same empty state, same
   error format, same copy button, same keyboard behaviour. A user who learns one tool
   has learned the pattern for all of them.
4. **Composable.** Up to three movable, resizable windows can be open at once. The
   output of one can be copied into the input of another without losing state.
5. **Extensible.** Adding a new tool is one folder and one ES module. No build step,
   no registration ceremony beyond a single entry in the tool manifest.
6. **Honest.** No tracking, no ads, no upsells, no premium tier, no "sign in to save
   your work". The About page states that nothing leaves the browser except the
   Discord Webhook Editor's explicit user-triggered requests to Discord, and the
   dependency list has to actually support that claim.
7. **Sustainable by one person.** The project is maintained by its author, in spare
   time, indefinitely. Every decision weighs maintenance cost against user benefit,
   and the default is to do less.

### 3. Success criteria for v1

v1 is done when all of the following are true:

- The shell loads at `https://mrjuaumbr.github.io/toolshed/` and renders the sidebar,
  pane area, and empty state without errors in the browser console.
- All fourteen v1 tools are implemented to the tool contract in the UI / UX section
  and pass a manual smoke test of their listed features.
- Every tool persists its input across pane close and reopen.
- The hash route round-trips: any workspace state can be encoded in the URL, copied,
  and reopened in a fresh tab.
- Theme toggle works for light, dark, and system, and matches the OS theme on first
  load without a flash of the wrong theme.
- The layout works down to 320px wide with no horizontal scroll and no overlapping
  controls.
- Every interactive element is reachable by keyboard, and focus is always visible.
- No tool makes a network request after page load, verified in the browser's network
  panel. The Discord Webhook Editor is excluded from this check, and its network
  activity is verified to occur only on explicit user action.
- Lighthouse reports performance 90 or higher, accessibility 100, best practices 100,
  and SEO 90 or higher on the landing page.
- The About page exists, states the privacy position (including the Discord
  exception), links to the repository, and carries the MIT license notice.
- The README, the UI / UX spec, the Tools section, the External sources section, and
  the About page agree with each other. No contradictions between documents.

### 4. In scope for v1

- The shell: top bar, sidebar, pane area, empty state.
- The pane system: open, close, focus, move, resize, minimize, and a three-window maximum.
- Hash-based routing and `sessionStorage` persistence.
- The visual system defined in the UI / UX section.
- Fourteen tools: JSON to YAML, JSON formatter, CSV ↔ JSON, Base64, hash generator, UUID
  generator, password generator, word counter, case converter, Unix timestamp
  converter, color converter, MOTD editor, effect command generator, and give command
  generator.
- The theme toggle cycling light, dark, and system.
- The search field in the top bar filtering the sidebar list.
- A toast system for copy confirmations and non-error notices.
- An error banner format used consistently across every tool.
- An About page at `/toolshed/about/`.
- The MIT license and the README.

v2 adds desktop window movement and resizing, plus Markdown Editor and Preview,
Discord Webhook Editor, and Color Palette Generator.

### 5. Out of scope permanently

These are non-goals. They are not deferred; they are excluded, and the reason is
stated so they do not get proposed again in six months:

- **Any server-side component.** No backend, no serverless functions, no edge
  workers, no database, no authentication service. The project is static files on
  GitHub Pages, and it stays that way.
- **User accounts.** There is no "sign in", because there is nothing to sign in to.
- **Cloud storage or cross-device sync.** `sessionStorage` is the entire persistence
  story. A user who wants their data across devices should use the file download
  button.
- **Analytics, tracking, telemetry, or error reporting services.** Not even
  "privacy-friendly" ones. Tool data stays in the browser except for explicit Discord
  webhook actions initiated by the user; static libraries load from the documented CDNs.
- **Ads, sponsorships, paid tiers, donation prompts inside the tools.** The project
  is free and unmonetized, and nothing in the interface should imply otherwise.
- **Browser extensions or native apps.** Toolshed is a web page, not a wrapper
  around one.
- **Windows that escape the workspace bounds.** Desktop windows can be moved and
  resized, but stay inside the workspace and retain usable minimum dimensions.
- **Tabs inside panes.** One pane equals one tool.
- **Modals for tool interaction.** Modals are reserved for destructive confirmations
  and the settings menu.

### 6. Constraints

These shape every decision and are not negotiable within the project:

- **Static hosting only.** GitHub Pages, no build step, no server. If a feature
  cannot be delivered as static files, it cannot be delivered.
- **Vanilla JavaScript and ES modules.** No framework, no bundler, no transpiler.
  Modern browsers only, current and previous major version of Chrome, Firefox, Safari,
  and Edge.
- **CDN whitelist.** Only the hosts listed in the External sources section may be
  contacted. A new host requires a documented exception.
- **Four-color palette.** Orange, yellow, red, and a warm neutral ink. No additional
  hues without editing the skills repository first.
- **One maintainer.** Every feature is weighed against the cost of maintaining it
  indefinitely. The default answer to "should we add this" is no.
- **The skills repository is the source of truth.** Shared standards live there.
  Toolshed follows them; it does not fork them.

### 7. Maintenance philosophy

Toolshed is added to when its author needs a tool and cannot find one that is small,
private, and readable. It is not added to in order to hit a tool count, match a
competitor, or fill a category. A tool that breaks is fixed or removed; nothing stays
broken in the sidebar. A dependency that stops being maintained is replaced, not
carried. A feature that turns out to confuse users is deleted, not deprecated. The
README describes what exists, not what was once intended.

The measure of the project's success is not how many tools it has. It is whether the
tools it has are the ones the author actually reaches for, and whether a stranger can
read any of them in one sitting and trust what they see.
