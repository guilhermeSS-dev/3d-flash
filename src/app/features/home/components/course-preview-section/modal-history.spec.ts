import { ModalHistory } from './modal-history';

function setup() {
  let state: unknown = { navigationId: 42 };
  const target = new EventTarget();
  const history = {
    get state() {
      return state;
    },
    pushState: vi.fn((value: unknown) => {
      state = value;
    }),
    replaceState: vi.fn((value: unknown) => {
      state = value;
    }),
    back: vi.fn(),
    scrollRestoration: 'auto' as ScrollRestoration,
  };
  const view = Object.assign(target, {
    history,
    location: { href: 'https://example.com/#/' },
    requestAnimationFrame: vi.fn(() => 1),
    cancelAnimationFrame: vi.fn(),
  }) as unknown as Window;
  const navigate = vi.fn();
  const modal = new ModalHistory(view, navigate);
  return { modal, view, history, navigate };
}

describe('Modal browser history', () => {
  it('preserves router state and URL and creates only one entry per opening', () => {
    const { modal, history } = setup();
    modal.open('iniciante');
    modal.open('iniciante');
    expect(history.pushState).toHaveBeenCalledOnce();
    expect(history.pushState).toHaveBeenCalledWith(
      expect.objectContaining({ navigationId: 42 }),
      '',
    );
    modal.close();
    expect(history.back).toHaveBeenCalledOnce();
    modal.dispose();
  });

  it('does not navigate Back a second time after the browser already did so', () => {
    const { modal, view, history, navigate } = setup();
    modal.open('iniciante');
    history.replaceState({ navigationId: 42 });
    view.dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
    expect(navigate).toHaveBeenCalledWith(null);
    modal.close();
    expect(history.back).not.toHaveBeenCalled();
    modal.dispose();
  });

  it('suppresses router scrolling only for modal traversal, including after X closes it', () => {
    const { modal, view, history } = setup();
    const router = vi.fn();
    view.addEventListener('popstate', router);
    modal.open('iniciante');
    expect(history.scrollRestoration).toBe('manual');
    modal.close();
    history.replaceState({ navigationId: 42 });
    view.dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
    expect(router).not.toHaveBeenCalled();
    expect(view.requestAnimationFrame).toHaveBeenCalled();
    const callback = vi.mocked(view.requestAnimationFrame).mock.calls.at(-1)![0];
    callback(0);
    expect(history.scrollRestoration).toBe('auto');
    view.dispatchEvent(new PopStateEvent('popstate', { state: { navigationId: 1 } }));
    expect(router).toHaveBeenCalledOnce();
    modal.dispose();
  });

  it('intercepts the modal event before an already registered router listener on window', () => {
    const previousState = window.history.state;
    const previousRestoration = window.history.scrollRestoration;
    const router = vi.fn();
    window.addEventListener('popstate', router);
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    const modal = new ModalHistory(window, vi.fn());
    try {
      modal.open('iniciante');
      modal.close();
      window.history.replaceState(previousState, '');
      window.dispatchEvent(new PopStateEvent('popstate', { state: previousState }));
      expect(router).not.toHaveBeenCalled();
    } finally {
      modal.dispose();
      window.removeEventListener('popstate', router);
      window.history.replaceState(previousState, '');
      window.history.scrollRestoration = previousRestoration;
      back.mockRestore();
    }
  });

  it('leaves navigation to other URLs available to the router', () => {
    const { modal, view } = setup();
    const router = vi.fn();
    view.addEventListener('popstate', router);
    modal.open('iniciante');
    view.location.href = 'https://example.com/#/curso';
    view.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    expect(router).toHaveBeenCalledOnce();
    modal.dispose();
  });

  it('removes listeners and its own marker when destroyed without changing router state', () => {
    const { modal, view, history, navigate } = setup();
    modal.open('modelagem');
    modal.dispose();
    expect(history.state).toEqual({ navigationId: 42 });
    view.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    expect(navigate).not.toHaveBeenCalled();
    expect(history.back).not.toHaveBeenCalled();
  });
});
