import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DrawioEditor, DrawioEditorDeps } from '../src/editor/DrawioEditor';
import type { DrawioSource } from '../src/model/DrawioSource';

const ORIGIN = 'http://127.0.0.1:1234';
const FIT = { action: 'invokeAction', actionName: 'fitWindow' };
const VISIBLE = { width: 1200, height: 800, offsetWidth: 1200, offsetHeight: 800 };

function makeDeps(fitOnOpen?: boolean): DrawioEditorDeps {
  return {
    resolveBaseUrl: async () => `${ORIGIN}/index.html`,
    isDark: () => false,
    showLibraries: () => true,
    ...(fitOnOpen === undefined ? {} : { fitOnOpen: () => fitOnOpen }),
    acquireServer: vi.fn(),
    releaseServer: vi.fn(),
  };
}

const source: DrawioSource = {
  title: () => 'diagram',
  read: async () => '<mxfile/>',
  write: async () => {},
};

async function flush() {
  await new Promise((r) => window.setTimeout(r, 0));
}

describe('DrawioEditor fit on open', () => {
  let container: HTMLElement;
  let editor: DrawioEditor | null = null;
  let posts: Array<Record<string, unknown>>;

  function dispatch(data: unknown) {
    const iframe = container.querySelector('iframe')!;
    window.dispatchEvent(new MessageEvent('message', {
      data: JSON.stringify(data),
      origin: ORIGIN,
      source: iframe.contentWindow,
    }));
  }

  async function mount(fitOnOpen?: boolean) {
    editor = new DrawioEditor(container, source, makeDeps(fitOnOpen));
    await editor.mount();
    const cw = container.querySelector('iframe')!.contentWindow!;
    vi.spyOn(cw, 'postMessage').mockImplementation((msg: unknown) => {
      posts.push(JSON.parse(msg as string) as Record<string, unknown>);
    });
  }

  async function openDiagram(containerSize: unknown = VISIBLE) {
    dispatch({ event: 'init' });
    await flush();
    dispatch({ event: 'load', containerSize });
    await flush();
  }

  function hiddenIframe() {
    let notify!: () => void;
    let width = 0;
    const disconnect = vi.fn();
    const observe = vi.fn();
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { notify = callback; }
      observe = observe;
      disconnect = disconnect;
    });
    const iframe = container.querySelector('iframe')!;
    Object.defineProperties(iframe, {
      clientWidth: { get: () => width },
      clientHeight: { get: () => width },
    });
    return {
      observe, disconnect,
      reveal: () => { width = 800; notify(); },
    };
  }

  const fits = () => posts.filter((p) => p.action === 'invokeAction' && p.actionName === 'fitWindow');

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    posts = [];
  });

  afterEach(() => {
    editor?.destroy();
    editor = null;
    container.remove();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('runs Fit window right after the diagram loads when enabled', async () => {
    await mount(true);
    await openDiagram();
    expect(posts.map((p) => p.action)).toEqual(['load', 'invokeAction']);
    expect(posts[1]).toEqual(FIT);
  });

  it('leaves the zoom alone when disabled or when the host passes no preference', async () => {
    await mount(false);
    await openDiagram();
    expect(fits()).toHaveLength(0);

    editor!.destroy();
    posts = [];
    await mount();
    await openDiagram();
    expect(fits()).toHaveLength(0);
  });

  it.each([true, false])('preserves zoom on reload (fit-on-open: %s)', async (enabled) => {
    await mount(enabled);
    await openDiagram();
    await editor!.reload();
    const request = posts.at(-1)!;
    expect(request).toMatchObject({ action: 'export', format: 'xml', reloadId: expect.any(Number) });
    dispatch({ event: 'export', format: 'xml', scale: 1.75, message: request });
    await flush();
    expect(posts.at(-1)).toMatchObject({ action: 'load', scale: 1.75, xml: '<mxfile/>' });
    dispatch({ event: 'load', containerSize: VISIBLE });
    await flush();
    expect(fits()).toHaveLength(enabled ? 1 : 0);
  });

  it('ignores stale reload replies and falls back when no zoom reply arrives', async () => {
    await mount(true);
    await openDiagram();
    vi.useFakeTimers();
    await editor!.reload();
    const stale = posts.at(-1)!;
    await editor!.reload();
    const current = posts.at(-1)!;
    dispatch({ event: 'export', format: 'xml', scale: 1.75, message: stale });
    expect(posts.at(-1)).toEqual(current);
    await vi.advanceTimersByTimeAsync(1000);
    expect(posts.at(-1)).toMatchObject({ action: 'load', xml: '<mxfile/>' });
    expect(posts.at(-1)).not.toHaveProperty('scale');
    dispatch({ event: 'export', format: 'xml', scale: 1.75, message: current });
    expect(posts.filter(p => p.action === 'load')).toHaveLength(2);
  });

  it('fits again after drawio re-initialises (e.g. the iframe reloads in a popout)', async () => {
    await mount(true);
    await openDiagram();
    await openDiagram();
    expect(fits()).toHaveLength(2);
  });

  it.each([true, false])('waits until a hidden editor is laid out (fit-on-open: %s)', async (enabled) => {
    await mount(enabled);
    const hidden = hiddenIframe();
    dispatch({ event: 'init' });
    await flush();
    expect(hidden.observe).toHaveBeenCalledWith(container.querySelector('iframe'));
    expect(posts).toEqual([]);
    await editor!.reload();
    expect(posts).toEqual([]);
    hidden.reveal();
    await flush();
    expect(hidden.disconnect).toHaveBeenCalledOnce();
    expect(posts.map(p => p.action)).toEqual(['load']);
    dispatch({ event: 'load', containerSize: VISIBLE });
    await flush();
    expect(fits()).toHaveLength(enabled ? 1 : 0);
  });

  it('disconnects the visibility observer if the hidden tab is closed', async () => {
    await mount(true);
    const hidden = hiddenIframe();
    dispatch({ event: 'init' });
    await flush();
    editor!.destroy();
    expect(hidden.disconnect).toHaveBeenCalledOnce();
    hidden.reveal();
    await flush();
    expect(posts).toEqual([]);
  });

  it('skips the fit while drawio reports a container without area', async () => {
    await mount(true);
    await openDiagram({ width: 0, height: 0, offsetWidth: 0, offsetHeight: 0 });
    expect(fits()).toHaveLength(0);
  });

  it('still fits when an older drawio build reports no container size', async () => {
    await mount(true);
    dispatch({ event: 'init' });
    await flush();
    expect(fits()).toHaveLength(0);
    dispatch({ event: 'load' });
    await flush();
    expect(fits()).toEqual([FIT]);
  });
});
