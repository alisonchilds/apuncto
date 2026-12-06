# Apuncto

Apuncto is a visual feedback tool for web apps. Tap any element on a phone or a desktop, leave a note, and copy a markdown brief a coding agent can act on.

The name is Latin *a puncto* (“from the point”), with a nod to acupuncture: a precise pin in the right spot.

Notes stay in `localStorage` on the device. Nothing is sent anywhere unless you set an `endpoint`.

## Install

The npm package is `apuncto`. It has no runtime dependencies. React is an optional peer, used only by the wrapper.

### Script tag

Build or copy `dist/apuncto.js`, then:

```html
<script>
  window.apunctoConfig = {
    endpoint: "https://example.com/api/apuncto"
  };
</script>
<script src="/apuncto.js"></script>
```

`window.apuncto` is also read, if it is a plain options object. Data attributes on the script tag override it:

```html
<script
  src="/apuncto.js"
  data-enabled="true"
  data-endpoint="https://example.com/api/apuncto"
  data-query-param="apuncto"
  data-storage-flag="apuncto"
  data-screenshot="true"
></script>
```

The script tag build registers `window.apunctoUi.start` and `window.apunctoUi.stop`. It does not overwrite `window.apuncto`.

### npm

```bash
npm install apuncto
```

```ts
import { start } from "apuncto";

start({
  enabled: import.meta.env.DEV,
  endpoint: "/api/apuncto"
});
```

### React

```tsx
import { Apuncto } from "apuncto/react";

export function App() {
  return <Apuncto enabled={import.meta.env.DEV} endpoint="/api/apuncto" />;
}
```

The React entry renders nothing. It mounts the same widget and removes it on unmount.

## What you get

A single round button sits over the page. It does not restyle the host: controls and CSS live in a shadow tree.

- Tap the button to open your notes for this page. **Add a note** starts annotate mode when none are saved yet. **Add another note** does the same once a note exists.
- Tap or click an element. It is outlined, and the note sheet opens. **Parent** walks up one element, which is the reliable way to hit a small control on a phone. You can also select text and annotate that passage.
- The sheet uses a 16px field so iOS Safari does not zoom on focus. It follows the visual viewport, so it sits above the keyboard, and it respects the safe area when the keyboard is closed. Dictation uses the normal system keyboard.
- **Save** keeps the note for this page and says it is saved only in this browser. **Copy notes for agent** puts markdown on the clipboard, then says “Copied. Paste it to your agent.” **Delete** asks you to confirm. With no notes, the sheet says “Tap Add a note, then tap anything on the page.”
- Add `data-apuncto-ignore` to anything that should not be annotated (cookie banners, your own chat).

## When it appears

Apuncto is off unless one of these is true, checked in order:

1. `enabled` is a boolean, or a function that returns one. This wins over everything else, including a query param.
2. The URL has the query param (`apuncto` by default). `?apuncto` and `?apuncto=1` turn it on. `?apuncto=0`, `false`, or `off` do not.
3. `localStorage` has the flag (`apuncto` by default) set to `1`, `true`, or `on`.
4. `NODE_ENV` is `development`.

A production build with none of those stays hidden. On a phone, open `https://yoursite.com/pricing?apuncto=1`, or run `localStorage.setItem("apuncto", "1")` once and reload.

The `apuncto` query param is not part of the storage key, so turning the tool on does not split the notes for that page. Other query params and the hash are part of the key.

## Config

| Option | Default | |
| --- | --- | --- |
| `enabled` | unset | `boolean` or `() => boolean`. |
| `queryParam` | `"apuncto"` | Opt-in query parameter. |
| `storageFlag` | `"apuncto"` | Opt-in `localStorage` key. |
| `endpoint` | unset | `http` or `https` URL. Each save `POST`s the JSON below. |
| `headers` | none | Extra headers. `content-type` is always `application/json`. |
| `credentials` | `"omit"` | Cookies are not sent unless you opt in. |
| `screenshot` | `true` | Best-effort JPEG of the element. Failures are ignored. |
| `onSave` / `onDelete` | unset | Called after the local change. |

`start()` returns `{ active, stop, getNotes }`. `active` is false when the widget stayed hidden. `getNotes()`, `notesToMarkdown()`, and `generateSelector()` are also exported.

## Webhook

`POST` body:

```json
{
  "version": 1,
  "source": "apuncto",
  "sentAt": "2026-12-06T12:34:56.000Z",
  "note": {
    "id": "6f1c0b3e-1c0a-4e0a-9c2a-0b1c2d3e4f5a",
    "body": "The heading collides with the nav on a phone.",
    "createdAt": "2026-12-06T12:34:56.000Z",
    "updatedAt": "2026-12-06T12:34:56.000Z",
    "page": {
      "url": "https://example.com/pricing",
      "title": "Pricing"
    },
    "target": {
      "selector": "#hero-title",
      "shadowPath": null,
      "tag": "h1",
      "text": "Simple pricing",
      "attributes": { "id": "hero-title" },
      "selectionText": null
    },
    "box": { "x": 16, "y": 88, "width": 340, "height": 42 },
    "scroll": { "x": 0, "y": 0 },
    "viewport": { "width": 390, "height": 844, "devicePixelRatio": 3 },
    "userAgent": "Mozilla/5.0 ...",
    "screenshot": null
  }
}
```

`box` is viewport CSS pixels at save time. `viewport` is the visual viewport when the browser provides it. `shadowPath` is a list of selectors, outermost shadow root first, when the tap landed inside an open shadow tree. `selector` is then the host element in the document. `screenshot` is a JPEG data URL, or `null`.

The save still lands in `localStorage` if the request fails. Relative endpoints are resolved against the page URL. `javascript:` and other non-http schemes are refused.

A 2xx response is success. Anything else, or a network error, leaves the note in this browser and says the endpoint did not accept it.

## Markdown

**Copy notes for agent** builds one brief for the notes on the current page: URL, title, viewport, user agent, the note text, the selector, the element text, the box, and any selected text. Screenshot bytes are left out of the markdown so the clipboard stays usable. They travel with the webhook when capture succeeded.

If the clipboard is blocked, the same markdown is shown in the sheet so it can be selected by hand.

## Screenshots

Capture is a best-effort raster of the element (a canvas or image when that is possible, otherwise a small SVG snapshot of the element’s box). Cross-origin images are stripped so the canvas is not tainted. The result is dropped when it is too large for `localStorage`, and a full quota retries without images. A failed capture never blocks the note.

## Privacy

- Notes, selectors, and screenshots live in `localStorage` under keys starting with `apuncto:notes:`.
- The enablement flag, if you set one, is a separate key (`apuncto` by default).
- There is no analytics call and no request unless `endpoint` is set.
- Webhook requests use `credentials: "omit"` unless you change it.
- Input and textarea **values** are not copied. Labels, placeholders, and visible text are.
- A screenshot can include whatever was painted inside the element.

## Develop

```bash
npm install
npm test
npm run dev
```

`npm run dev` serves the demo at `http://localhost:5173`. The demo forces Apuncto on. `npm run build` writes the library to `dist/` (`index.js`, `react.js`, and the script-tag `apuncto.js`). `npm run build:demo` writes a static demo to `demo-dist/`.

GitHub Actions runs the tests and both builds.

To try a production-like opt-in, serve a page that calls `start()` with no `enabled` flag and open it with `?apuncto=1`.

## License

[MIT](./LICENSE). Copyright (c) 2026 alisonchilds.

## Changelog

### 0.1.0

First release. Earlier drafts of this project were called Fixit, then Pinpoint.
