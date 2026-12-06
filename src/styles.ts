export const WIDGET_STYLES = `
:host {
  all: initial;
  display: block;
  position: fixed;
  z-index: 2147483000;
  pointer-events: none;
  color-scheme: light;
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  font-size: 16px;
  line-height: 1.4;
  color: #1a1814;
  -webkit-font-smoothing: antialiased;
  --ink: #1a1814;
  --paper: #f6f3ee;
  --paper-2: #fffdf9;
  --line: #e4ddd2;
  --muted: #4f4a43;
  --teal: #0f6e6b;
  --danger: #c40018;
  --disabled-bg: #d9d3c8;
  --disabled-fg: #7a746c;
  --shadow: 0 12px 40px rgba(26, 24, 20, 0.18);
}
[hidden] { display: none !important; }
* { box-sizing: border-box; }
button, textarea {
  font: inherit;
  color: inherit;
  margin: 0;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.scrim {
  position: absolute;
  inset: 0;
  z-index: 0;
  background: rgba(26, 24, 20, 0.28);
  pointer-events: auto;
}
.sheet {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  width: auto;
  z-index: 2;
  max-height: calc(100% - 8px);
  background: var(--paper);
  color: var(--ink);
  border-radius: 18px 18px 0 0;
  box-shadow: var(--shadow);
  padding: 6px 16px calc(12px + env(safe-area-inset-bottom));
  pointer-events: auto;
}
@media (min-width: 640px) {
  .sheet {
    left: auto;
    right: max(16px, env(safe-area-inset-right));
    bottom: max(16px, env(safe-area-inset-bottom));
    width: min(420px, calc(100% - 32px));
    max-height: calc(100% - 32px);
    border-radius: 18px;
  }
  :host(.keyboard) .sheet {
    left: 0;
    right: 0;
    bottom: 0;
    width: auto;
    max-height: calc(100% - 8px);
    border-radius: 18px 18px 0 0;
  }
}
:host(.keyboard) .sheet { padding-bottom: 12px; }
.handle {
  width: 36px;
  height: 4px;
  border-radius: 999px;
  background: #d9d3c8;
  margin: 4px auto 8px;
}
.body {
  overflow: auto;
  overscroll-behavior: contain;
  min-height: 0;
  padding: 6px 4px 8px;
}
.footer {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 8px;
}
h2 {
  margin: 0 0 4px;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.25;
}
h2:focus { outline: none; }
h2:focus-visible { outline: 3px solid var(--teal); outline-offset: 3px; border-radius: 4px; }
.sub {
  margin: 0 0 12px;
  color: var(--muted);
  font-size: 14px;
}
.context {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--paper-2);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 8px 8px 8px 12px;
  margin: 8px 0 12px;
}
.context-text { min-width: 0; flex: 1; }
.tag {
  display: inline-block;
  margin-bottom: 2px;
  padding: 1px 6px;
  border-radius: 6px;
  background: #e6f3f2;
  color: var(--teal);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
}
.snippet {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.selector {
  margin: 2px 0 0;
  color: var(--muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
textarea, .manual {
  display: block;
  width: 100%;
  min-height: 96px;
  max-height: 30vh;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--paper-2);
  color: var(--ink);
  font-size: 16px;
  line-height: 1.45;
  resize: vertical;
}
.manual { min-height: 120px; margin-top: 8px; }
textarea:focus-visible, .manual:focus-visible {
  outline: 3px solid var(--teal);
  outline-offset: 0;
}
.primary, .parent, .text, .danger {
  border-radius: 12px;
  cursor: pointer;
  min-height: 48px;
}
.primary {
  width: 100%;
  border: none;
  background: var(--ink);
  color: #f6f3ee;
  font-size: 16px;
  font-weight: 600;
}
.primary:hover { background: #2c2823; }
.primary:active { background: #000; }
.primary:disabled, .parent:disabled {
  background: var(--disabled-bg);
  color: var(--disabled-fg);
  border-color: transparent;
  cursor: not-allowed;
}
.parent {
  flex: none;
  min-width: 76px;
  padding: 0 12px;
  background: transparent;
  border: 1px solid #cfc6b8;
  color: var(--ink);
  font-size: 15px;
  font-weight: 600;
}
.text, .danger {
  width: 100%;
  background: transparent;
  border: none;
  font-size: 16px;
}
.text { color: var(--ink); }
.danger {
  width: auto;
  min-width: 72px;
  padding: 0 8px;
  color: var(--danger);
  font-weight: 600;
  font-size: 15px;
}
.primary:focus-visible, .parent:focus-visible, .text:focus-visible {
  outline: 3px solid var(--teal);
  outline-offset: 2px;
}
.danger:focus-visible {
  outline: 3px solid var(--danger);
  outline-offset: 2px;
}
.item {
  display: flex;
  align-items: stretch;
  gap: 4px;
  border-bottom: 1px solid var(--line);
}
.item-main {
  flex: 1;
  min-width: 0;
  min-height: 48px;
  padding: 12px 0;
  text-align: left;
  background: transparent;
  border: none;
  cursor: pointer;
  border-radius: 8px;
}
.item-main:focus-visible { outline: 3px solid var(--teal); outline-offset: 2px; }
.item-title {
  display: block;
  font-weight: 600;
  font-size: 15px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.item-body {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: var(--muted);
  font-size: 14px;
}
.fallback-label {
  display: block;
  margin-top: 10px;
  color: var(--muted);
  font-size: 14px;
}
.launcher {
  position: absolute;
  right: max(16px, env(safe-area-inset-right));
  bottom: max(16px, env(safe-area-inset-bottom));
  width: 52px;
  height: 52px;
  padding: 0;
  display: grid;
  place-items: center;
  border: none;
  border-radius: 999px;
  background: var(--ink);
  color: #f6f3ee;
  box-shadow: 0 8px 22px rgba(26, 24, 20, 0.24);
  cursor: pointer;
  pointer-events: auto;
}
.launcher[aria-pressed="true"] { background: var(--teal); color: #fff; }
.launcher:focus-visible { outline: 3px solid var(--teal); outline-offset: 3px; }
.launcher:active { transform: scale(0.96); }
.badge {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--paper);
  color: var(--ink);
  border: 1.5px solid var(--ink);
  font-size: 11px;
  font-weight: 700;
  line-height: 15px;
  text-align: center;
  pointer-events: none;
}
.hint {
  position: absolute;
  right: max(16px, env(safe-area-inset-right));
  bottom: calc(max(16px, env(safe-area-inset-bottom)) + 64px);
  max-width: 220px;
  margin: 0;
  padding: 8px 12px;
  border-radius: 999px;
  background: var(--ink);
  color: #f6f3ee;
  font-size: 14px;
  line-height: 1.3;
  box-shadow: var(--shadow);
  pointer-events: none;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.visible-status {
  min-height: 0;
  margin: 0;
  color: var(--muted);
  font-size: 13px;
  text-align: center;
}
.visible-status:empty { display: none; }
@media (prefers-reduced-motion: reduce) {
  .launcher:active { transform: none; }
}
@media (forced-colors: active) {
  .primary, .launcher, .parent { border: 1px solid ButtonText; }
}
`;

export const MARK_STYLES = `
:host {
  all: initial;
  display: block;
  position: fixed;
  box-sizing: border-box;
  pointer-events: none;
  z-index: 1;
  border: 2px solid #0f6e6b;
  border-radius: 6px;
  box-shadow: 0 0 0 4px rgba(15, 110, 107, 0.18);
}
:host([hidden]) { display: none !important; }
.label {
  position: absolute;
  left: -2px;
  top: -26px;
  max-width: 220px;
  padding: 2px 6px;
  border-radius: 6px;
  background: #0f6e6b;
  color: #fff;
  font: 600 12px/1.4 ui-sans-serif, system-ui, sans-serif;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
:host(.inside) .label { top: 4px; left: 4px; }
`;
