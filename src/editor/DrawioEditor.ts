import { Notice } from 'obsidian';
import { DrawioSource, isExportingSource } from '../model/DrawioSource';
import {
  buildLoadMessage, buildConfigureMessage, buildExportMessage, buildFitWindowMessage, buildSavedMessage,
  parseDrawioEvent,
} from './embedMessages';
import { buildEmbedQuery } from '../constants';

export interface DrawioEditorDeps {
  /** Resolve the editor base URL (local server origin or custom URL). */
  resolveBaseUrl(): Promise<string>;
  isDark(): boolean;
  showLibraries(): boolean;
  pngExportScale?(): number;
  /** Zoom to fit the window once a freshly initialised editor has loaded the diagram. */
  fitOnOpen?(): boolean;
  /** Pin/unpin the local server so it isn't idle-stopped while editing. */
  acquireServer(): void;
  releaseServer(): void;
}

export interface DrawioEditorOptions {
  /** Modal-only: save and return to the note when Escape is pressed in drawio. */
  closeOnEscape?: boolean;
  /** Called when drawio emits an `exit` event (e.g. user clicks the editor's close). */
  onExit?: () => void;
  /** How long to wait for drawio's export reply before falling back to an
   * XML-only write (tests shrink this; defaults to 15 s). */
  exportTimeoutMs?: number;
}

const DEFAULT_EXPORT_TIMEOUT_MS = 15_000;
const RELOAD_ZOOM_TIMEOUT_MS = 1_000;

/** drawio reports its graph container's size with the `load` event. Fitting a
 * container with no area (e.g. a view that isn't laid out yet) would compute a
 * zero or negative zoom, so skip the fit then. Older drawio builds that don't
 * report a size are fitted as usual. */
function hasVisibleContainer(ev: { [k: string]: unknown }): boolean {
  const size = ev.containerSize as { width?: unknown; height?: unknown } | undefined;
  if (!size || typeof size !== 'object') return true;
  return typeof size.width === 'number' && typeof size.height === 'number' && size.width > 0 && size.height > 0;
}

/**
 * Reusable drawio editor surface: an <iframe> loading the drawio webapp in embed
 * mode, speaking the postMessage JSON protocol. Used both by the modal (code blocks
 * / embeds) and inline in the .drawio file view. The container is filled with the
 * iframe; the editor pins the local server for its lifetime.
 */
export class DrawioEditor {
  private iframe: HTMLIFrameElement | null = null;
  private onMessage: ((e: MessageEvent) => void) | null = null;
  private origin = '';
  private acquired = false;
  private destroyed = false;
  /** The window mount() actually listens on — the container's own window, so a
   * popped-out .drawio tab (a separate Window) still receives the iframe's
   * postMessage replies, which are dispatched on ITS parent window, not the
   * main app window. */
  private win: Window = window;
  /** Export round-trip state for dual-format sources: save/autosave answers
   * with an export request, and the export event does the actual persist.
   * Overlapping requests are coalesced into one trailing re-request. The XML
   * from the latest save/autosave event is kept so that a torn-down or
   * unanswered export can still fall back to an XML-only write — the diagram
   * data must never be lost, even if the image part goes stale. */
  private exportPending = false;
  private exportQueued = false;
  private exitAfterExport = false;
  private lastXml: string | null = null;
  private exportTimer: number | null = null;
  private exportWriting = false;
  private saveRevision = 0;
  private writeQueue: Promise<void> = Promise.resolve();
  private closeRequested = false;
  private exitAfterWrite = false;
  private loaded = false;
  /** Set on each drawio `init` (a fresh editor instance, including the iframe
   * reload after a popout adoption) and consumed by the `load` that follows,
   * so a later reload() does not issue another Fit window action. */
  private fitPending = false;
  private initialVisibilityObserver: ResizeObserver | null = null;
  private initRevision = 0;
  private reloadRevision = 0;
  private pendingReload: { id: number; xml: string; timer: number } | null = null;

  constructor(
    private container: HTMLElement,
    private source: DrawioSource,
    private deps: DrawioEditorDeps,
    private options: DrawioEditorOptions = {},
  ) {}

  async mount(): Promise<void> {
    const base = await this.deps.resolveBaseUrl();
    // destroy() may have run while the await above was pending (e.g. rapid
    // remount/close). Bail out before touching the server or the DOM.
    if (this.destroyed) return;

    this.origin = new URL(base).origin;
    const q = buildEmbedQuery({ dark: this.deps.isDark(), libraries: this.deps.showLibraries() });
    const url = `${base}${base.includes('?') ? '&' : '?'}${q}${this.options.closeOnEscape ? '&saveAndExit=1' : ''}`;

    this.deps.acquireServer();
    this.acquired = true;

    this.iframe = this.container.createEl('iframe', { cls: 'drawio-iframe' });
    this.iframe.addEventListener('error', (ev) => console.error('Drawio: editor iframe failed to load', ev));
    // Obsidian can adopt this view's DOM into a popout window's document some
    // time after mount() runs (both "move to new window" and "open in new
    // window" do this asynchronously) — which reloads the iframe, so its next
    // postMessage handshake targets whatever window it ends up in. Re-sync the
    // listener whenever the iframe (re)loads; a no-op if the window is unchanged.
    this.iframe.addEventListener('load', () => this.rebindIfWindowChanged());
    this.iframe.setAttribute('src', url);

    this.win = this.container.ownerDocument.defaultView ?? window;
    this.onMessage = (e: MessageEvent) => { void this.handle(e); };
    this.win.addEventListener('message', this.onMessage);
  }

  private rebindIfWindowChanged(): void {
    if (this.destroyed) return;
    const current = this.container.ownerDocument.defaultView;
    if (!current || current === this.win) return;
    if (this.onMessage) this.win.removeEventListener('message', this.onMessage);
    this.win = current;
    if (this.onMessage) this.win.addEventListener('message', this.onMessage);
  }

  private stopWaitingForVisibility(): void {
    this.initialVisibilityObserver?.disconnect();
    this.initialVisibilityObserver = null;
  }

  private async loadInitialDiagram(revision: number): Promise<void> {
    try {
      const xml = await this.source.read();
      if (!this.destroyed && revision === this.initRevision) {
        this.post(buildLoadMessage(xml, { dark: this.deps.isDark() }));
      }
    } catch (err) {
      new Notice('Drawio: failed to read diagram');
      console.error(err);
    }
  }

  /** drawio's own initial fit can shrink a zero-sized graph to 1%.
   * Wait to send the first load until a restored/background tab has an area,
   * even when the optional Fit window action is disabled. */
  private loadWhenVisible(): void {
    const iframe = this.iframe;
    if (!iframe) return;
    const revision = ++this.initRevision;
    const visible = () => iframe.clientWidth > 0 && iframe.clientHeight > 0;
    const Observer = (this.win as Window & typeof globalThis).ResizeObserver;
    if (visible() || !Observer) {
      void this.loadInitialDiagram(revision);
      return;
    }
    this.initialVisibilityObserver = new Observer(() => {
      if (!visible() || revision !== this.initRevision || this.destroyed) return;
      this.stopWaitingForVisibility();
      void this.loadInitialDiagram(revision);
    });
    this.initialVisibilityObserver.observe(iframe);
  }

  private clearPendingReload(): void {
    if (this.pendingReload) window.clearTimeout(this.pendingReload.timer);
    this.pendingReload = null;
  }

  private finishReload(id: number, scale?: number): void {
    const pending = this.pendingReload;
    if (!pending || pending.id !== id) return;
    this.clearPendingReload();
    this.post(buildLoadMessage(pending.xml, { dark: this.deps.isDark(), scale }));
  }

  /** Push fresh XML into the editor while preserving its current zoom.
   * The lightweight XML export reply includes the current graph scale.
   * Unlike image exports it does not render a preview or write to the vault.
   * Older/custom editors may not respond, so fall back to a normal load. */
  async reload(): Promise<void> {
    if (!this.iframe || this.initialVisibilityObserver) return;
    const id = ++this.reloadRevision;
    this.clearPendingReload();
    const xml = await this.source.read();
    if (this.destroyed || id !== this.reloadRevision) return;
    if (!this.loaded) {
      this.post(buildLoadMessage(xml, { dark: this.deps.isDark() }));
      return;
    }
    const timer = window.setTimeout(() => this.finishReload(id), RELOAD_ZOOM_TIMEOUT_MS);
    this.pendingReload = { id, xml, timer };
    this.post(JSON.stringify({ action: 'export', format: 'xml', reloadId: id }));
  }

  /** Commit an active label edit, then use drawio's native save-and-exit path. */
  requestClose(): boolean {
    if (this.destroyed || !this.loaded || !this.iframe) return false;
    if (this.closeRequested) return true;
    this.closeRequested = true;
    this.post(JSON.stringify({ action: 'resetEditor' }));
    this.post(JSON.stringify({ action: 'invokeAction', actionName: 'saveAndExit' }));
    return true;
  }

  private async handle(e: MessageEvent): Promise<void> {
    if (e.source !== this.iframe?.contentWindow) return;
    if (this.origin !== 'null' && e.origin !== this.origin) return;
    const ev = parseDrawioEvent(e.data);
    if (!ev) return;
    switch (ev.event) {
      case 'configure':
        // Sent before init when configure=1. Disable compression → readable XML.
        this.post(buildConfigureMessage(this.options.closeOnEscape));
        break;
      case 'shortcut':
        if (this.options.closeOnEscape && ev.command === 'drawio-close') this.requestClose();
        break;
      case 'load':
        this.loaded = true;
        if (this.fitPending) {
          this.fitPending = false;
          if (hasVisibleContainer(ev)) this.post(buildFitWindowMessage());
        }
        break;
      case 'init': {
        this.loaded = false;
        this.stopWaitingForVisibility();
        ++this.reloadRevision;
        this.clearPendingReload();
        this.fitPending = this.deps.fitOnOpen?.() ?? false;
        this.loadWhenVisible();
        break;
      }
      case 'save':
      case 'autosave': {
        const revision = ++this.saveRevision;
        if (isExportingSource(this.source)) {
          // The event's xml alone can't be persisted as-is (the file body is
          // an image); ask the editor for a fresh export and save on its
          // reply. Keep the xml for the fallback paths.
          this.lastXml = (ev as { xml: string }).xml;
          if (ev.event === 'save' && (ev as { exit?: boolean }).exit) this.exitAfterExport = true;
          this.requestExport();
          break;
        }
        // Keep exit intent when a later autosave supersedes the closing save.
        if (ev.event === 'save' && ev.exit) this.exitAfterWrite = true;
        this.writeQueue = this.writeQueue.then(async () => {
          try {
            await this.source.write(ev.xml);
            if (!this.destroyed && revision === this.saveRevision) {
              this.post(buildSavedMessage());
              if (this.exitAfterWrite) {
                this.exitAfterWrite = false;
                this.options.onExit?.();
              }
            }
          } catch (err) {
            new Notice('Drawio: failed to save diagram');
            console.error(err);
            this.exitAfterWrite = false;
            this.closeRequested = false;
          }
        });
        await this.writeQueue;
        break;
      }
      case 'export': {
        if (ev.format === 'xml') {
          const id = ev.message?.reloadId;
          if (typeof id === 'number') this.finishReload(id, ev.scale);
          break;
        }
        if (!isExportingSource(this.source) || !this.exportPending || this.exportWriting || typeof ev.data !== 'string') break;
        const data = ev.data;
        this.clearExportTimer();
        this.exportWriting = true;
        let saved = false;
        try {
          const source = this.source;
          await this.persist(() => source.writeExport(data));
          saved = true;
        } catch (err) {
          new Notice('Drawio: failed to save diagram');
          console.error(err);
          this.exitAfterExport = false;
          this.closeRequested = false;
        }
        this.exportWriting = false;
        this.exportPending = false;
        if (this.destroyed) break;
        // Include saves arriving while the vault write was awaiting completion.
        if (this.exportQueued) {
          this.exportQueued = false;
          this.requestExport();
        } else {
          const exit = this.exitAfterExport;
          this.exitAfterExport = false;
          if (saved) {
            this.lastXml = null;
            this.post(buildSavedMessage());
            if (exit) this.options.onExit?.();
          }
        }
        break;
      }
      case 'exit':
        this.options.onExit?.();
        break;
    }
  }

  private requestExport(): void {
    if (this.exportPending) { this.exportQueued = true; return; }
    if (!isExportingSource(this.source)) return;
    this.exportPending = true;
    this.clearExportTimer();
    this.exportTimer = window.setTimeout(() => { void this.onExportTimeout(); },
      this.options.exportTimeoutMs ?? DEFAULT_EXPORT_TIMEOUT_MS);
    this.post(buildExportMessage(this.source.exportFormat(), this.deps.pngExportScale?.()));
  }

  /** Also orders teardown fallbacks after an image write already in flight. */
  private persist(write: () => Promise<void>): Promise<void> {
    const pending = this.writeQueue.then(write);
    this.writeQueue = pending.catch(() => {});
    return pending;
  }

  private clearExportTimer(): void {
    if (this.exportTimer !== null) { window.clearTimeout(this.exportTimer); this.exportTimer = null; }
  }

  /** drawio never answered the export request: fall back to writing the XML
   * alone (the image part stays stale until the next successful save), so the
   * user's data survives and a pending save-and-exit doesn't hang forever. */
  private async onExportTimeout(): Promise<void> {
    if (this.destroyed || !this.exportPending) return;
    this.exportTimer = null;
    this.exportQueued = false;
    this.exportWriting = true;
    const revision = this.saveRevision;
    const exit = this.exitAfterExport;
    this.exitAfterExport = false;
    let saved = false;
    try {
      const xml = this.lastXml;
      if (xml !== null) await this.persist(() => this.source.write(xml));
      saved = true;
      new Notice('Drawio: the editor did not return an export — the diagram data was saved, ' +
        'but the image may be outdated until the next save.');
    } catch (err) {
      new Notice('Drawio: failed to save diagram');
      console.error(err);
      this.closeRequested = false;
    }
    this.exportWriting = false;
    this.exportPending = false;
    if (this.destroyed) return;
    if (this.exportQueued) {
      this.exportQueued = false;
      this.exitAfterExport = this.exitAfterExport || exit;
      this.requestExport();
    } else if (saved && revision === this.saveRevision) {
      this.lastXml = null;
      this.post(buildSavedMessage());
      if (exit) this.options.onExit?.();
    }
  }

  private post(message: string): void {
    const cw = this.iframe?.contentWindow;
    if (!cw) return;
    const targetOrigin = this.origin === 'null' ? '*' : this.origin;
    // When the view is popped out, its iframe lives in a different top-level
    // window than the one this plugin code runs in (the main app window). drawio
    // only accepts protocol replies whose source is its own parent window, so a
    // direct cw.postMessage() issued from the main realm is ignored once popped
    // out. Post from the iframe's parent-window realm (indirect eval on that
    // window) so the message's source is that parent window. In the main window
    // this branch is skipped and we post directly.
    const parentWin = this.win as Window & {
      eval?: (s: string) => void;
      __drawioPostTarget?: Window;
    };
    if (parentWin && parentWin !== window && typeof parentWin.eval === 'function') {
      try {
        parentWin.__drawioPostTarget = cw;
        parentWin.eval(
          `window.__drawioPostTarget&&window.__drawioPostTarget.postMessage(${JSON.stringify(message)},${JSON.stringify(targetOrigin)})`,
        );
        return;
      } catch (err) {
        console.error('Drawio: cross-window post failed, falling back to direct', err);
      } finally {
        delete parentWin.__drawioPostTarget;
      }
    }
    cw.postMessage(message, targetOrigin);
  }

  destroy(): void {
    this.destroyed = true;
    this.stopWaitingForVisibility();
    this.clearPendingReload();
    this.clearExportTimer();
    // Torn down while an export round-trip is in flight (e.g. the modal
    // closed right after an autosave): the reply will never arrive, so
    // persist the last known XML now. The vault write survives the teardown;
    // only the image part stays stale until the next editor save.
    if ((this.exportPending || this.exportQueued) && this.lastXml !== null) {
      const xml = this.lastXml;
      this.persist(() => this.source.write(xml)).catch((err) => {
        new Notice('Drawio: failed to save diagram');
        console.error(err);
      });
      this.exportPending = false;
      this.exportQueued = false;
    }
    if (this.onMessage) this.win.removeEventListener('message', this.onMessage);
    this.onMessage = null;
    this.iframe = null;
    if (this.acquired) { this.deps.releaseServer(); this.acquired = false; }
    this.container.empty();
  }
}
