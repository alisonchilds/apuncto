import { copyText } from './copy';
import { createId, readEnvironment } from './context';
import { elementAttributes, elementBox, elementText } from './describe';
import { fixedCoordinates, isKeyboardOpen, measureFixedOrigin, revealScrollDelta } from './geometry';
import { notesToMarkdown } from './markdown';
import { generateSelector, isApunctoNode, isIgnoredTarget, nextSelectableParent } from './selector';
import { captureElement } from './snapshot';
import { loadNotes, saveNotes } from './storage';
import { MARK_STYLES, WIDGET_STYLES } from './styles';
import type { Box, ApunctoOptions, Note } from './types';
import { postNote } from './webhook';

type Draft = {
  noteId?: string;
  createdAt?: string;
  body: string;
  selectionText: string | null;
  element: Element | null;
  selector: string;
  shadowPath: string[] | null;
  tag: string;
  text: string;
  attributes: Record<string, string>;
  box: Box;
  screenshot: string | null;
};

type ComposeView = {
  mode: 'compose';
  session: number;
  heading: string;
  tag: string;
  text: string;
  selector: string;
  selectionText: string | null;
  body: string;
  canSave: boolean;
  canParent: boolean;
  confirmDelete: boolean;
  status: string;
};

type ListView = {
  mode: 'list';
  notes: Note[];
  confirmDeleteId: string | null;
  copyLabel: string;
  manualCopy: string | null;
  status: string;
};

type View =
  | { mode: 'idle'; count: number; label: string; status: string }
  | { mode: 'picking'; label: string; status: string }
  | ListView
  | ComposeView;

type Actions = {
  onLauncher: () => void;
  onCancel: () => void;
  onParent: () => void;
  onSave: () => void;
  onCopy: () => void;
  onMark: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onDeleteDraft: () => void;
  onBody: (value: string) => void;
};

const NOTE_PATHS = [
  'M7.2 3.8h6.4L18.8 8.4V19a1.4 1.4 0 0 1-1.4 1.4H7.6A1.4 1.4 0 0 1 6.2 19V5.2a1.4 1.4 0 0 1 1.4-1.4z',
  'M13.4 3.9V8.5h4.6',
  'M9 12.5h6',
  'M9 16h4',
];
const CLOSE_PATHS = ['M7 7l10 10', 'M17 7L7 17'];

function icon(paths: string[]): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('aria-hidden', 'true');
  for (const d of paths) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.7');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);
  }
  return svg;
}

function button(className: string, label: string): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = className;
  el.textContent = label;
  return el;
}

class ApunctoMark extends HTMLElement {
  private readonly label: HTMLSpanElement;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = MARK_STYLES;
    this.label = document.createElement('span');
    this.label.className = 'label';
    root.append(style, this.label);
  }

  connectedCallback(): void {
    this.setAttribute('aria-hidden', 'true');
  }

  place(top: number, left: number, width: number, height: number, text: string): void {
    this.hidden = false;
    this.style.top = `${top}px`;
    this.style.left = `${left}px`;
    this.style.width = `${Math.max(0, width)}px`;
    this.style.height = `${Math.max(0, height)}px`;
    this.label.textContent = text;
    this.classList.toggle('inside', this.getBoundingClientRect().top < 28);
  }

  hide(): void {
    this.hidden = true;
  }
}

class ApunctoWidget extends HTMLElement {
  private readonly root: ShadowRoot;
  private readonly launcher: HTMLButtonElement;
  private readonly iconSlot: HTMLSpanElement;
  private readonly badge: HTMLSpanElement;
  private readonly hint: HTMLParagraphElement;
  private readonly scrim: HTMLDivElement;
  private readonly sheet: HTMLDivElement;
  private readonly body: HTMLDivElement;
  private readonly footer: HTMLDivElement;
  private readonly live: HTMLDivElement;
  private actions: Actions | null = null;
  private composeSession = -1;
  private focusedMode = '';
  private tagEl: HTMLElement | null = null;
  private snippetEl: HTMLElement | null = null;
  private selectorEl: HTMLElement | null = null;
  private selectionEl: HTMLElement | null = null;
  private parentBtn: HTMLButtonElement | null = null;
  private saveBtn: HTMLButtonElement | null = null;
  private deleteBtn: HTMLButtonElement | null = null;
  private textarea: HTMLTextAreaElement | null = null;
  private heading: HTMLHeadingElement | null = null;
  private visibleStatus: HTMLParagraphElement | null = null;

  constructor() {
    super();
    this.root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = WIDGET_STYLES;

    this.scrim = document.createElement('div');
    this.scrim.className = 'scrim';
    this.scrim.hidden = true;
    this.scrim.addEventListener('touchmove', (event) => event.preventDefault(), { passive: false });

    this.sheet = document.createElement('div');
    this.sheet.className = 'sheet';
    this.sheet.hidden = true;
    this.sheet.setAttribute('role', 'dialog');
    this.sheet.setAttribute('aria-modal', 'true');
    this.sheet.setAttribute('aria-labelledby', 'apuncto-title');
    this.sheet.addEventListener('keydown', (event) => this.trapTab(event));

    const handle = document.createElement('div');
    handle.className = 'handle';
    handle.setAttribute('aria-hidden', 'true');
    this.body = document.createElement('div');
    this.body.className = 'body';
    this.footer = document.createElement('div');
    this.footer.className = 'footer';
    this.sheet.append(handle, this.body, this.footer);

    this.launcher = document.createElement('button');
    this.launcher.type = 'button';
    this.launcher.className = 'launcher';
    this.iconSlot = document.createElement('span');
    this.iconSlot.setAttribute('aria-hidden', 'true');
    this.badge = document.createElement('span');
    this.badge.className = 'badge';
    this.badge.hidden = true;
    this.badge.setAttribute('aria-hidden', 'true');
    this.launcher.append(this.iconSlot, this.badge);
    this.launcher.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.actions?.onLauncher();
    });

    this.hint = document.createElement('p');
    this.hint.className = 'hint';
    this.hint.hidden = true;
    this.hint.textContent = 'Tap an element';

    this.live = document.createElement('div');
    this.live.className = 'sr';
    this.live.setAttribute('role', 'status');
    this.live.setAttribute('aria-live', 'polite');

    this.root.append(style, this.scrim, this.sheet, this.hint, this.launcher, this.live);
  }

  bind(actions: Actions): void {
    this.actions = actions;
  }

  setKeyboardOpen(open: boolean): void {
    this.classList.toggle('keyboard', open);
  }

  setCanSave(canSave: boolean): void {
    if (this.saveBtn) this.saveBtn.disabled = !canSave;
  }

  render(view: View): void {
    const picking = view.mode === 'picking';
    const dialog = view.mode === 'list' || view.mode === 'compose';
    this.launcher.hidden = dialog;
    this.launcher.setAttribute('aria-pressed', picking ? 'true' : 'false');
    this.launcher.setAttribute('aria-label', view.mode === 'idle' || view.mode === 'picking' ? view.label : 'Apuncto');
    this.iconSlot.replaceChildren(picking ? icon(CLOSE_PATHS) : icon(NOTE_PATHS));
    if (view.mode === 'idle' && view.count > 0) {
      this.badge.hidden = false;
      this.badge.textContent = view.count > 9 ? '9+' : String(view.count);
    } else {
      this.badge.hidden = true;
    }
    this.hint.hidden = !picking;
    this.scrim.hidden = !dialog;
    this.sheet.hidden = !dialog;
    this.live.textContent = view.status;

    if (view.mode === 'list') this.renderList(view);
    else if (view.mode === 'compose') this.renderCompose(view);
    else {
      this.composeSession = -1;
      this.body.replaceChildren();
      this.footer.replaceChildren();
    }

    const nextFocus = view.mode === 'compose' ? `compose:${view.session}` : view.mode;
    if (this.focusedMode && this.focusedMode !== nextFocus) {
      queueMicrotask(() => {
        if (view.mode === 'compose') this.textarea?.focus();
        else if (view.mode === 'list') this.heading?.focus();
        else this.launcher.focus();
      });
    }
    this.focusedMode = nextFocus;
  }

  private renderList(view: ListView): void {
    this.composeSession = -1;
    this.heading = document.createElement('h2');
    this.heading.id = 'apuncto-title';
    this.heading.tabIndex = -1;
    this.heading.textContent = `Your notes (${view.notes.length})`;
    const sub = document.createElement('p');
    sub.className = 'sub';
    sub.textContent = 'Notes for this page. Copy them and paste to your agent.';
    const items = document.createElement('div');
    if (view.notes.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'sub';
      empty.textContent = 'Tap Add a note, then tap anything on the page.';
      items.append(empty);
    }
    for (const note of [...view.notes].reverse()) {
      const row = document.createElement('div');
      row.className = 'item';
      const main = button('item-main', '');
      main.setAttribute('aria-label', `Edit note for ${note.target.tag}${note.target.text ? `, ${note.target.text}` : ''}`);
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = note.target.tag;
      const title = document.createElement('span');
      title.className = 'item-title';
      title.textContent = note.target.text || note.target.selector;
      const preview = document.createElement('span');
      preview.className = 'item-body';
      preview.textContent = note.body;
      main.append(tag, title, preview);
      main.addEventListener('click', () => this.actions?.onEdit(note.id));
      const remove = button('danger', view.confirmDeleteId === note.id ? 'Confirm' : 'Delete');
      remove.setAttribute('aria-label', view.confirmDeleteId === note.id ? 'Confirm delete' : `Delete note for ${note.target.tag}`);
      remove.addEventListener('click', () => this.actions?.onDelete(note.id));
      row.append(main, remove);
      items.append(row);
    }
    this.body.replaceChildren(this.heading, sub, items);

    const copy = button('primary', view.copyLabel);
    copy.setAttribute('aria-label', 'Copy notes for agent');
    copy.addEventListener('click', () => this.actions?.onCopy());
    const addLabel = view.notes.length === 0 ? 'Add a note' : 'Add another note';
    const mark = button('text', addLabel);
    mark.setAttribute('aria-label', addLabel);
    mark.addEventListener('click', () => this.actions?.onMark());
    this.visibleStatus = document.createElement('p');
    this.visibleStatus.className = 'visible-status';
    this.visibleStatus.textContent = view.status;
    const footerBits: Node[] = [this.visibleStatus, copy, mark];
    if (view.manualCopy) {
      const label = document.createElement('span');
      label.className = 'fallback-label';
      label.textContent = 'Clipboard is blocked. Select the text and copy it.';
      const manual = document.createElement('textarea');
      manual.className = 'manual';
      manual.readOnly = true;
      manual.value = view.manualCopy;
      manual.setAttribute('aria-label', 'Markdown for your agent');
      footerBits.push(label, manual);
    }
    this.footer.replaceChildren(...footerBits);
  }

  private renderCompose(view: ComposeView): void {
    if (this.composeSession !== view.session || !this.textarea) {
      this.composeSession = view.session;
      this.heading = document.createElement('h2');
      this.heading.id = 'apuncto-title';
      this.heading.tabIndex = -1;
      this.heading.textContent = view.heading;

      const context = document.createElement('div');
      context.className = 'context';
      const textWrap = document.createElement('div');
      textWrap.className = 'context-text';
      this.tagEl = document.createElement('span');
      this.tagEl.className = 'tag';
      this.snippetEl = document.createElement('p');
      this.snippetEl.className = 'snippet';
      this.selectorEl = document.createElement('p');
      this.selectorEl.className = 'selector';
      this.selectionEl = document.createElement('p');
      this.selectionEl.className = 'selector';
      textWrap.append(this.tagEl, this.snippetEl, this.selectorEl, this.selectionEl);
      this.parentBtn = button('parent', 'Parent');
      this.parentBtn.setAttribute('aria-label', 'Select the parent element');
      this.parentBtn.addEventListener('click', () => this.actions?.onParent());
      context.append(textWrap, this.parentBtn);

      this.textarea = document.createElement('textarea');
      this.textarea.placeholder = 'What should change?';
      this.textarea.setAttribute('aria-label', 'What should change?');
      this.textarea.autocomplete = 'off';
      this.textarea.autocapitalize = 'sentences';
      this.textarea.spellcheck = true;
      this.textarea.maxLength = 5000;
      this.textarea.value = view.body;
      this.textarea.addEventListener('input', () => this.actions?.onBody(this.textarea?.value ?? ''));
      this.body.replaceChildren(this.heading, context, this.textarea);

      this.visibleStatus = document.createElement('p');
      this.visibleStatus.className = 'visible-status';
      this.saveBtn = button('primary', 'Save');
      this.saveBtn.addEventListener('click', () => this.actions?.onSave());
      const cancel = button('text', 'Cancel');
      cancel.addEventListener('click', () => this.actions?.onCancel());
      this.deleteBtn = button('danger', 'Delete');
      this.deleteBtn.addEventListener('click', () => this.actions?.onDeleteDraft());
      this.footer.replaceChildren(this.visibleStatus, this.saveBtn, cancel, this.deleteBtn);
    }

    if (this.heading) this.heading.textContent = view.heading;
    if (this.tagEl) this.tagEl.textContent = view.tag;
    if (this.snippetEl) this.snippetEl.textContent = view.text;
    if (this.selectorEl) {
      this.selectorEl.textContent = view.selector;
      this.selectorEl.title = view.selector;
    }
    if (this.selectionEl) {
      this.selectionEl.hidden = !view.selectionText;
      this.selectionEl.textContent = view.selectionText ? `Selected: ${view.selectionText}` : '';
    }
    if (this.parentBtn) this.parentBtn.disabled = !view.canParent;
    if (this.saveBtn) this.saveBtn.disabled = !view.canSave;
    if (this.visibleStatus) this.visibleStatus.textContent = view.status;
    if (this.deleteBtn) {
      const editing = view.heading === 'Edit note';
      this.deleteBtn.hidden = !editing;
      this.deleteBtn.textContent = view.confirmDelete ? 'Confirm' : 'Delete';
      this.deleteBtn.setAttribute('aria-label', view.confirmDelete ? 'Confirm delete' : 'Delete note');
    }
    if (this.textarea && this.root.activeElement !== this.textarea && this.textarea.value !== view.body) {
      this.textarea.value = view.body;
    }
  }

  private trapTab(event: KeyboardEvent): void {
    if (event.key !== 'Tab' || this.sheet.hidden) return;
    const nodes = Array.from(
      this.sheet.querySelectorAll<HTMLElement>('button, textarea'),
    ).filter((el) => !el.hidden && !el.hasAttribute('disabled'));
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = this.root.activeElement;
    if (event.shiftKey && (active === first || active === this.sheet)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }
}

function defineElements(): void {
  if (!customElements.get('apuncto-widget')) customElements.define('apuncto-widget', ApunctoWidget);
  if (!customElements.get('apuncto-mark')) customElements.define('apuncto-mark', ApunctoMark);
}

function selectionTarget(): { element: Element; text: string } | null {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) return null;
  const text = selection.toString().replace(/\s+/g, ' ').trim();
  if (!text) return null;
  const node = selection.anchorNode;
  const element = node instanceof Element ? node : node?.parentElement ?? null;
  if (!element || isApunctoNode(element) || isIgnoredTarget(element)) return null;
  return { element, text: text.slice(0, 500) };
}

function eventTarget(event: Event): Element | null {
  for (const node of event.composedPath()) {
    if (!(node instanceof Element)) continue;
    if (isApunctoNode(node) || isIgnoredTarget(node)) return null;
    return node;
  }
  return null;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export class ApunctoController {
  private readonly options: ApunctoOptions;
  private host: ApunctoWidget | null = null;
  private mark: ApunctoMark | null = null;
  private notes: Note[] = [];
  private mode: View['mode'] = 'idle';
  private draft: Draft | null = null;
  private composeOrigin: 'pick' | 'list' = 'pick';
  private session = 0;
  private status = '';
  private confirmDeleteId: string | null = null;
  private confirmEditDelete = false;
  private copyLabel = 'Copy notes for agent';
  private manualCopy: string | null = null;
  private saving = false;
  private disposed = false;
  private epoch = 0;
  private shotToken = 0;
  private pendingShot: Promise<string | null> | null = null;
  private gesture: { x: number; y: number } | null = null;
  private suppressClick = false;
  private suppressTimer = 0;
  private frame = 0;
  private copyTimer = 0;

  constructor(options: ApunctoOptions) {
    this.options = options;
  }

  start(): void {
    if (!document.body) {
      document.addEventListener('DOMContentLoaded', () => {
        if (!this.disposed) this.mount();
      }, { once: true });
      return;
    }
    this.mount();
  }

  stop(): void {
    this.disposed = true;
    this.detach();
    this.host?.remove();
    this.mark?.remove();
    this.host = null;
    this.mark = null;
    window.clearTimeout(this.suppressTimer);
    window.clearTimeout(this.copyTimer);
    if (this.frame) cancelAnimationFrame(this.frame);
  }

  getNotes(): Note[] {
    return this.notes.map((note) => structuredClone(note));
  }

  private mount(): void {
    defineElements();
    try {
      this.notes = loadNotes(window.localStorage, window.location.href, this.options.queryParam);
    } catch {
      this.notes = [];
    }
    this.host = document.createElement('apuncto-widget') as ApunctoWidget;
    this.host.setAttribute('data-apuncto-ignore', '');
    this.mark = document.createElement('apuncto-mark') as ApunctoMark;
    this.mark.hidden = true;
    this.mark.setAttribute('data-apuncto-ignore', '');
    this.host.bind({
      onLauncher: () => this.onLauncher(),
      onCancel: () => this.onCancel(),
      onParent: () => this.onParent(),
      onSave: () => void this.onSave(),
      onCopy: () => void this.onCopy(),
      onMark: () => this.onMark(),
      onEdit: (id) => this.onEdit(id),
      onDelete: (id) => this.onDelete(id),
      onDeleteDraft: () => this.onDeleteDraft(),
      onBody: (value) => this.onBody(value),
    });
    document.body.append(this.host);
    const sheet = this.host.shadowRoot?.querySelector('.sheet');
    if (sheet) this.host.shadowRoot?.insertBefore(this.mark, sheet);
    this.attach();
    this.render();
    this.position();
  }

  private attach(): void {
    window.addEventListener('pointerdown', this.onPointerDown, true);
    window.addEventListener('pointerup', this.onPointerUp, true);
    window.addEventListener('click', this.onClick, true);
    window.addEventListener('keydown', this.onKeydown, true);
    window.addEventListener('scroll', this.onViewport, true);
    window.addEventListener('resize', this.onViewport);
    window.visualViewport?.addEventListener('resize', this.onViewport);
    window.visualViewport?.addEventListener('scroll', this.onViewport);
  }

  private detach(): void {
    window.removeEventListener('pointerdown', this.onPointerDown, true);
    window.removeEventListener('pointerup', this.onPointerUp, true);
    window.removeEventListener('click', this.onClick, true);
    window.removeEventListener('keydown', this.onKeydown, true);
    window.removeEventListener('scroll', this.onViewport, true);
    window.removeEventListener('resize', this.onViewport);
    window.visualViewport?.removeEventListener('resize', this.onViewport);
    window.visualViewport?.removeEventListener('scroll', this.onViewport);
  }

  private onViewport = (): void => {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.position();
    });
  };

  private onPointerDown = (event: PointerEvent): void => {
    if (this.mode !== 'picking' || event.button !== 0) return;
    const target = eventTarget(event);
    if (!target) return;
    if (target.closest('a, button, input, textarea, select, label, summary')) event.preventDefault();
    this.gesture = { x: event.clientX, y: event.clientY };
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (this.mode !== 'picking' || event.button !== 0) return;
    const selected = selectionTarget();
    const target = eventTarget(event);
    if (!selected && !target) return;
    const moved = this.gesture
      ? Math.hypot(event.clientX - this.gesture.x, event.clientY - this.gesture.y) > 12
      : false;
    this.gesture = null;
    if (!selected && (moved || !target)) return;
    const element = selected?.element ?? target;
    if (!element) return;
    this.armSuppress();
    event.preventDefault();
    event.stopPropagation();
    this.openDraft(element, selected?.text ?? null);
  };

  private onClick = (event: MouseEvent): void => {
    if (eventTarget(event)) {
      if (this.mode === 'picking' || this.suppressClick) {
        event.preventDefault();
        event.stopPropagation();
        this.suppressClick = false;
      }
    }
  };

  private onKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || this.mode === 'idle') return;
    event.preventDefault();
    event.stopPropagation();
    this.onCancel();
  };

  private armSuppress(): void {
    this.suppressClick = true;
    window.clearTimeout(this.suppressTimer);
    this.suppressTimer = window.setTimeout(() => {
      this.suppressClick = false;
    }, 700);
  }

  private onLauncher(): void {
    if (this.mode === 'picking') {
      this.mode = 'idle';
      this.status = '';
      this.render();
      return;
    }
    this.openList();
  }

  private onMark(): void {
    this.startPicking();
  }

  private startPicking(): void {
    this.mode = 'picking';
    this.draft = null;
    this.manualCopy = null;
    this.confirmDeleteId = null;
    this.status = 'Tap an element to leave a note.';
    this.render();
    this.position();
  }

  private openList(): void {
    this.mode = 'list';
    this.draft = null;
    this.confirmDeleteId = null;
    this.confirmEditDelete = false;
    this.render();
    this.position();
  }

  private onCancel(): void {
    if (this.mode === 'compose') {
      const back = this.composeOrigin;
      this.draft = null;
      this.confirmEditDelete = false;
      if (back === 'list') this.openList();
      else this.startPicking();
      return;
    }
    this.mode = 'idle';
    this.manualCopy = null;
    this.confirmDeleteId = null;
    this.status = '';
    this.render();
    this.position();
  }

  private onParent(): void {
    const current = this.draft?.element;
    if (!current) return;
    const parent = nextSelectableParent(current);
    if (!parent || isApunctoNode(parent) || isIgnoredTarget(parent)) return;
    this.assignTarget(parent, this.draft?.selectionText ?? null);
    this.confirmEditDelete = false;
    this.render();
    this.reveal(parent);
    this.position();
    this.refreshShot(parent);
  }

  private onBody(value: string): void {
    if (!this.draft) return;
    this.draft.body = value;
    this.host?.setCanSave(value.trim().length > 0 && !this.saving);
  }

  private onEdit(id: string): void {
    const note = this.notes.find((item) => item.id === id);
    if (!note) return;
    this.draft = {
      noteId: note.id,
      createdAt: note.createdAt,
      body: note.body,
      selectionText: note.target.selectionText,
      element: this.elementFromNote(note),
      selector: note.target.selector,
      shadowPath: note.target.shadowPath,
      tag: note.target.tag,
      text: note.target.text,
      attributes: note.target.attributes,
      box: note.box,
      screenshot: note.screenshot,
    };
    this.composeOrigin = 'list';
    this.confirmEditDelete = false;
    this.session += 1;
    this.mode = 'compose';
    this.status = '';
    this.render();
    this.position();
  }

  private onDelete(id: string): void {
    if (this.confirmDeleteId !== id) {
      this.confirmDeleteId = id;
      this.render();
      return;
    }
    this.removeNote(id);
  }

  private onDeleteDraft(): void {
    const id = this.draft?.noteId;
    if (!id) return;
    if (!this.confirmEditDelete) {
      this.confirmEditDelete = true;
      this.render();
      return;
    }
    this.removeNote(id);
  }

  private removeNote(id: string): void {
    const note = this.notes.find((item) => item.id === id);
    this.notes = this.notes.filter((item) => item.id !== id);
    this.confirmDeleteId = null;
    this.confirmEditDelete = false;
    this.draft = null;
    this.persist();
    if (note) {
      try {
        this.options.onDelete?.(note);
      } catch {
        // A host callback cannot break the page.
      }
    }
    this.status = 'Deleted.';
    this.openList();
    this.status = 'Deleted.';
    this.render();
  }

  private async onSave(): Promise<void> {
    const draft = this.draft;
    if (!draft || this.saving || draft.body.trim().length === 0) return;
    this.saving = true;
    this.host?.setCanSave(false);
    if (this.pendingShot) await Promise.race([this.pendingShot, wait(500)]);
    if (this.disposed || !this.draft) {
      this.saving = false;
      return;
    }
    const now = new Date().toISOString();
    const env = readEnvironment(this.options.queryParam);
    const note: Note = {
      id: draft.noteId ?? createId(),
      body: draft.body.trim(),
      createdAt: draft.createdAt ?? now,
      updatedAt: now,
      page: env.page,
      target: {
        selector: draft.selector,
        shadowPath: draft.shadowPath,
        tag: draft.tag,
        text: draft.text,
        attributes: draft.attributes,
        selectionText: draft.selectionText,
      },
      box: draft.element && draft.element.isConnected ? elementBox(draft.element) : draft.box,
      scroll: env.scroll,
      viewport: env.viewport,
      userAgent: env.userAgent,
      screenshot: this.draft.screenshot,
    };
    this.notes = draft.noteId
      ? this.notes.map((item) => (item.id === note.id ? note : item))
      : [...this.notes, note];
    this.persist();
    try {
      this.options.onSave?.(note);
    } catch {
      // Ignore host callback failures.
    }
    this.draft = null;
    this.saving = false;
    this.mode = 'list';
    this.copyLabel = 'Copy notes for agent';
    this.manualCopy = null;
    this.status = this.options.endpoint ? 'Saved only in this browser. Sending…' : 'Saved only in this browser.';
    this.render();
    this.position();
    if (!this.options.endpoint) return;
    const epoch = ++this.epoch;
    void postNote(this.options.endpoint, note, {
      headers: this.options.headers,
      credentials: this.options.credentials,
    })
      .then(() => {
        if (this.disposed || epoch !== this.epoch) return;
        this.status = 'Saved only in this browser and sent.';
        this.render();
      })
      .catch(() => {
        if (this.disposed || epoch !== this.epoch) return;
        this.status = 'Saved only in this browser. The endpoint did not accept it.';
        this.render();
      });
  }

  private async onCopy(): Promise<void> {
    const markdown = notesToMarkdown(this.notes);
    const ok = await copyText(markdown);
    if (this.disposed || this.mode !== 'list') return;
    if (ok) {
      this.copyLabel = 'Copy notes for agent';
      this.manualCopy = null;
      this.status = 'Copied. Paste it to your agent.';
      this.render();
      return;
    }
    this.manualCopy = markdown;
    this.status = 'Clipboard is blocked. Select the text below.';
    this.render();
    queueMicrotask(() => {
      const area = this.host?.shadowRoot?.querySelector('textarea');
      if (area instanceof HTMLTextAreaElement) {
        area.focus();
        area.select();
      }
    });
  }

  private openDraft(element: Element, selectionText: string | null, existing?: Note): void {
    this.draft = {
      noteId: existing?.id,
      createdAt: existing?.createdAt,
      body: existing?.body ?? '',
      selectionText: existing?.target.selectionText ?? selectionText,
      element,
      selector: '',
      shadowPath: null,
      tag: element.tagName.toLowerCase(),
      text: '',
      attributes: {},
      box: elementBox(element),
      screenshot: existing?.screenshot ?? null,
    };
    this.assignTarget(element, this.draft.selectionText);
    this.composeOrigin = existing ? 'list' : 'pick';
    this.confirmEditDelete = false;
    this.session += 1;
    this.mode = 'compose';
    this.status = '';
    this.render();
    this.reveal(element);
    this.position();
    if (!existing) this.refreshShot(element);
  }

  private assignTarget(element: Element, selectionText: string | null): void {
    if (!this.draft) return;
    const selector = generateSelector(element);
    this.draft.element = element;
    this.draft.selector = selector.selector;
    this.draft.shadowPath = selector.shadowPath;
    this.draft.tag = element.tagName.toLowerCase();
    this.draft.text = elementText(element);
    this.draft.attributes = elementAttributes(element);
    this.draft.box = elementBox(element);
    this.draft.selectionText = selectionText;
    this.draft.screenshot = null;
  }

  private refreshShot(element: Element): void {
    if (this.options.screenshot === false) return;
    const token = ++this.shotToken;
    const pending = captureElement(element)
      .then((shot) => {
        if (token === this.shotToken && this.draft && this.draft.element === element) this.draft.screenshot = shot;
        return shot;
      })
      .catch(() => null);
    this.pendingShot = pending;
  }

  private elementFromNote(note: Note): Element | null {
    try {
      const hosts = document.querySelectorAll(note.target.selector);
      if (hosts.length !== 1) return null;
      let current: Element = hosts[0];
      for (const part of note.target.shadowPath ?? []) {
        const root = current.shadowRoot;
        if (!root) return current;
        const next = root.querySelectorAll(part);
        if (next.length !== 1) return current;
        current = next[0];
      }
      return current;
    } catch {
      return null;
    }
  }

  private persist(): void {
    try {
      saveNotes(window.localStorage, window.location.href, this.notes, this.options.queryParam);
    } catch {
      // Private mode or a full quota. The in-memory list still works for this visit.
    }
  }

  private render(): void {
    this.host?.render(this.view());
  }

  private view(): View {
    if (this.mode === 'picking') {
      return { mode: 'picking', label: 'Cancel annotation', status: this.status };
    }
    if (this.mode === 'list') {
      return {
        mode: 'list',
        notes: this.notes,
        confirmDeleteId: this.confirmDeleteId,
        copyLabel: this.copyLabel,
        manualCopy: this.manualCopy,
        status: this.status,
      };
    }
    if (this.mode === 'compose' && this.draft) {
      const draft = this.draft;
      const parent = draft.element ? nextSelectableParent(draft.element) : null;
      const shadow = draft.shadowPath?.length ? ` >>> ${draft.shadowPath.join(' >>> ')}` : '';
      return {
        mode: 'compose',
        session: this.session,
        heading: draft.noteId ? 'Edit note' : 'Note',
        tag: draft.tag,
        text: draft.text || 'No text on this element',
        selector: `${draft.selector}${shadow}`,
        selectionText: draft.selectionText,
        body: draft.body,
        canSave: draft.body.trim().length > 0 && !this.saving,
        canParent: Boolean(parent && !isApunctoNode(parent) && !isIgnoredTarget(parent)),
        confirmDelete: this.confirmEditDelete,
        status: this.status,
      };
    }
    const count = this.notes.length;
    return {
      mode: 'idle',
      count,
      label: count > 0 ? `Open Apuncto notes, ${count} saved` : 'Start an Apuncto note',
      status: this.status,
    };
  }

  private reveal(element: Element): void {
    if (this.disposed || !element.isConnected || typeof window.scrollBy !== 'function') return;
    const rect = element.getBoundingClientRect();
    const sheet = this.host?.shadowRoot?.querySelector('.sheet');
    const bottom = sheet instanceof HTMLElement && !sheet.hidden
      ? sheet.getBoundingClientRect().top - 16
      : (window.visualViewport?.height ?? window.innerHeight) * 0.5;
    const delta = revealScrollDelta(rect, 12, bottom);
    if (Math.abs(delta) < 8) return;
    window.scrollBy({ top: delta, left: 0, behavior: 'auto' });
  }

  private position(): void {
    if (!this.host) return;
    const visual = window.visualViewport;
    const origin = measureFixedOrigin();
    const width = visual?.width ?? window.innerWidth;
    const height = visual?.height ?? window.innerHeight;
    const corner = fixedCoordinates(0, 0, origin.top, origin.left);
    this.host.style.top = `${corner.top}px`;
    this.host.style.left = `${corner.left}px`;
    this.host.style.width = `${Math.round(width)}px`;
    this.host.style.height = `${Math.round(height)}px`;
    this.host.setKeyboardOpen(isKeyboardOpen(window.innerHeight, height));
    const element = this.mode === 'compose' ? this.draft?.element : null;
    if (!this.mark || !element || !element.isConnected) {
      this.mark?.hide();
      return;
    }
    const rect = element.getBoundingClientRect();
    if (rect.width < 1 && rect.height < 1) {
      this.mark.hide();
      return;
    }
    const pos = fixedCoordinates(rect.top, rect.left, origin.top, origin.left);
    this.mark.place(pos.top, pos.left, rect.width, rect.height, this.draft?.tag ?? '');
  }
}
