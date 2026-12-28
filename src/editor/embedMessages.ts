export type DrawioEvent =
  | { event: 'init' }
  | { event: 'load'; [k: string]: unknown }
  | { event: 'save'; xml: string; exit?: boolean }
  | { event: 'autosave'; xml: string }
  | { event: 'exit'; modified?: boolean }
  | { event: 'shortcut'; command: string }
  | { event: 'export'; data?: string; xml?: string; format?: string; scale?: number; message?: { reloadId?: number } }
  | { event: 'configure' };

export function buildLoadMessage(xml: string, opts: { dark: boolean; scale?: number }): string {
  return JSON.stringify({ action: 'load', xml, autosave: 1, modified: 0, dark: opts.dark,
    ...(opts.scale !== undefined && Number.isFinite(opts.scale) && opts.scale > 0 ? { scale: opts.scale } : {}),
  });
}

export function buildExportMessage(format: 'svg' | 'png' | 'xmlsvg' | 'xmlpng', pngScale = 2): string {
  const scale = Number.isFinite(pngScale) && pngScale >= 1 && pngScale <= 4 ? pngScale : 2;
  return JSON.stringify({ action: 'export', format,
    ...(format === 'png' || format === 'xmlpng' ? { scale } : {}),
  });
}

/**
 * Runs drawio's own View → Fit window action (Ctrl/Cmd+Shift+H): with page view
 * on it fits the page(s), otherwise the diagram, and centers the result.
 */
export function buildFitWindowMessage(): string {
  return JSON.stringify({ action: 'invokeAction', actionName: 'fitWindow' });
}

export function buildSavedMessage(): string {
  return JSON.stringify({ action: 'status', message: '', modified: false });
}

/**
 * Response to the editor's `configure` event. We disable XML compression so saved
 * diagrams are human-readable mxGraphModel XML (not a base64 blob).
 */
export function buildConfigureMessage(closeOnEscape = false): string {
  return JSON.stringify({ action: 'configure', config: {
    compressXml: false,
    ...(closeOnEscape ? { passThroughKeys: [{ key: 'Escape', command: 'drawio-close' }] } : {}),
  } });
}

export function parseDrawioEvent(raw: unknown): DrawioEvent | null {
  if (typeof raw !== 'string') return null;
  let obj: unknown;
  try { obj = JSON.parse(raw); } catch { return null; }
  if (!obj || typeof obj !== 'object') return null;
  const ev = (obj as Record<string, unknown>).event;
  if (typeof ev !== 'string') return null;
  return obj as DrawioEvent;
}
