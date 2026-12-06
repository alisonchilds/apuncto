/** A viewport-relative box, in CSS pixels. */
export type Box = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/** One saved note. This is also the `note` object posted to a webhook. */
export type Note = {
  id: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  page: {
    url: string;
    title: string;
  };
  target: {
    /** Unique CSS selector in the document (the shadow host, when the tap was inside shadow DOM). */
    selector: string;
    /** Selectors inside each open shadow root, outermost first. Null when the target is in the light DOM. */
    shadowPath: string[] | null;
    tag: string;
    text: string;
    attributes: Record<string, string>;
    selectionText: string | null;
  };
  box: Box;
  scroll: {
    x: number;
    y: number;
  };
  viewport: {
    width: number;
    height: number;
    devicePixelRatio: number;
  };
  userAgent: string;
  /** JPEG data URL, or null when capture was off, failed, or was dropped to save space. */
  screenshot: string | null;
};

export type PinpointOptions = {
  /**
   * Force the widget on or off.
   * When omitted, Pinpoint turns on for `NODE_ENV=development`, for `?pinpoint` (unless the value is 0/false/off),
   * or when localStorage `pinpoint` is `1`, `true`, or `on`. Otherwise it stays off.
   */
  enabled?: boolean | (() => boolean);
  /** Query parameter that opts in. Default `pinpoint`. */
  queryParam?: string;
  /** localStorage key that opts in when set to `1`, `true`, or `on`. Default `pinpoint`. */
  storageFlag?: string;
  /** HTTPS or HTTP URL that receives each saved note as JSON. */
  endpoint?: string;
  /** Extra request headers. `content-type: application/json` is always set. */
  headers?: Record<string, string>;
  /** Defaults to `omit` so the webhook does not receive cookies. */
  credentials?: RequestCredentials;
  /** Try to capture a small JPEG of the element. Defaults to true. Failures are ignored. */
  screenshot?: boolean;
  onSave?: (note: Note) => void;
  onDelete?: (note: Note) => void;
};

export type PinpointHandle = {
  /** False when Pinpoint stayed hidden because it is not enabled. */
  active: boolean;
  stop: () => void;
  getNotes: () => Note[];
};

export const PINPOINT_VERSION = '0.1.0';
export const DEFAULT_QUERY_PARAM = 'pinpoint';
export const DEFAULT_STORAGE_FLAG = 'pinpoint';
