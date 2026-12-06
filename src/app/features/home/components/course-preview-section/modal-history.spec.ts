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
  };
  const view = Object.assign(target, { history }) as unknown as Window;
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
