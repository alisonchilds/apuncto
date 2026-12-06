import type { Note } from './types';

function inlineCode(value: string): string {
  const runs = value.match(/`+/g) ?? [];
  const longest = runs.reduce((max, run) => Math.max(max, run.length), 0);
  const fence = '`'.repeat(longest + 1);
  const pad = value.startsWith('`') || value.endsWith('`') ? ' ' : '';
  return `${fence}${pad}${value}${pad}${fence}`;
}

function blockquote(text: string): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  if (lines.length === 0 || (lines.length === 1 && lines[0] === '')) return '>';
  return lines.map((line) => `> ${line}`.trimEnd()).join('\n');
}

function formatDpr(value: number): string {
  if (!Number.isFinite(value)) return '1';
  return String(Math.round(value * 100) / 100);
}

function formatAttributes(attributes: Record<string, string>): string {
  const parts = Object.entries(attributes).map(([key, value]) => `${key}="${value}"`);
  return parts.join(', ');
}

function quote(value: string): string {
  return `“${value.replace(/\s+/g, ' ').trim()}”`;
}

/**
 * Markdown a coding agent can act on.
 * Screenshots are not inlined; a data URL would drown the brief. The webhook payload carries the image.
 */
export function notesToMarkdown(notes: Note[]): string {
  if (notes.length === 0) return '# Pinpoint\n\nNo notes yet.\n';

  const groups: Note[][] = [];
  for (const note of notes) {
    const last = groups[groups.length - 1];
    if (last && last[0]?.page.url === note.page.url) last.push(note);
    else groups.push([note]);
  }

  const lines: string[] = ['# Pinpoint', '', 'Visual notes for a coding agent.', ''];
  for (const group of groups) {
    const page = group[0].page;
    const view = group[0].viewport;
    lines.push(`- Page: ${page.title || 'Untitled'}`);
    lines.push(`- URL: ${page.url}`);
    lines.push(`- Viewport: ${view.width}×${view.height}, dpr ${formatDpr(view.devicePixelRatio)}`);
    lines.push(`- User agent: ${group[0].userAgent || 'unknown'}`);
    lines.push('');
    group.forEach((note, index) => {
      lines.push(`## Note ${index + 1}`);
      lines.push('');
      lines.push(`Captured: ${note.createdAt}`);
      if (note.updatedAt && note.updatedAt !== note.createdAt) lines.push(`Updated: ${note.updatedAt}`);
      lines.push('');
      lines.push('What should change:');
      lines.push('');
      lines.push(blockquote(note.body));
      lines.push('');
      lines.push('Target:');
      lines.push('');
      lines.push(`- Selector: ${inlineCode(note.target.selector)}`);
      if (note.target.shadowPath && note.target.shadowPath.length > 0) {
        lines.push(`- Shadow path: ${inlineCode(note.target.shadowPath.join(' >>> '))}`);
      }
      const text = note.target.text ? ` ${quote(note.target.text)}` : '';
      lines.push(`- Element: ${inlineCode(`<${note.target.tag}>`)}${text}`);
      const attributes = formatAttributes(note.target.attributes);
      if (attributes) lines.push(`- Attributes: ${attributes}`);
      const box = note.box;
      lines.push(`- Box: x ${box.x}, y ${box.y}, ${box.width}×${box.height} (viewport pixels)`);
      lines.push(`- Scroll: x ${note.scroll.x}, y ${note.scroll.y}`);
      if (note.target.selectionText) lines.push(`- Selected text: ${quote(note.target.selectionText)}`);
      lines.push(`- Screenshot: ${note.screenshot ? 'captured, omitted from markdown' : 'not available'}`);
      lines.push('');
    });
  }
  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}
