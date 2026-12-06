import { lockModalBackground, lockModalTransition } from './modal-scroll-lock';

describe('Course modal scroll locking', () => {
  let bodyStyle: string;
  let rootStyle: string;
  let release: () => void;
  beforeEach(() => {
    bodyStyle = document.body.style.cssText;
    rootStyle = document.documentElement.style.cssText;
    release = () => {};
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });
  afterEach(() => {
    release();
    document.body.style.cssText = bodyStyle;
    document.documentElement.style.cssText = rootStyle;
    vi.restoreAllMocks();
  });

  it('keeps the exact background offset/width and restores existing styles and scroll position once', () => {
    vi.spyOn(window, 'scrollX', 'get').mockReturnValue(12);
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(780);
    vi.spyOn(document.body, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, -780, 375, 3000),
    );
    document.body.style.setProperty('position', 'relative', 'important');
    document.body.style.setProperty('overflow', 'auto');
    document.documentElement.style.setProperty('overflow', 'auto');
    document.documentElement.style.setProperty('scroll-behavior', 'smooth');
    release = lockModalBackground(document);
    expect(document.body.style.position).toBe('fixed');
    expect(document.body.style.top).toBe('-780px');
    expect(document.body.style.left).toBe('-12px');
    expect(document.body.style.width).toBe('375px');
    expect(document.documentElement.style.overflow).toBe('hidden');
    release();
    expect(document.body.style.position).toBe('relative');
    expect(document.body.style.getPropertyPriority('position')).toBe('important');
    expect(document.body.style.overflow).toBe('auto');
    expect(document.body.style.top).toBe('');
    expect(document.documentElement.style.overflow).toBe('auto');
    expect(document.documentElement.style.scrollBehavior).toBe('smooth');
    expect(window.scrollTo).toHaveBeenCalledWith({ left: 12, top: 780, behavior: 'instant' });
    release();
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
  });

  it('blocks touch, wheel and page-scroll keys only until release, preserving browser zoom shortcuts', () => {
    release = lockModalTransition(document);
    for (const type of ['touchstart', 'touchmove']) {
      const event = new Event(type, { cancelable: true });
      document.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
    const wheel = new WheelEvent('wheel', { cancelable: true });
    document.dispatchEvent(wheel);
    expect(wheel.defaultPrevented).toBe(true);
    const zoom = new WheelEvent('wheel', { ctrlKey: true, cancelable: true });
    document.dispatchEvent(zoom);
    expect(zoom.defaultPrevented).toBe(false);
    const key = new KeyboardEvent('keydown', { key: 'PageDown', cancelable: true });
    document.dispatchEvent(key);
    expect(key.defaultPrevented).toBe(true);
    release();
    for (const event of [
      new Event('touchmove', { cancelable: true }),
      new WheelEvent('wheel', { cancelable: true }),
      new KeyboardEvent('keydown', { key: 'PageDown', cancelable: true }),
    ]) {
      document.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
  });

  it('stops a modal scroller during transition and restores its original overflow', () => {
    const scroller = document.createElement('div');
    scroller.className = 'course-modal-scroll';
    scroller.style.setProperty('overflow', 'auto', 'important');
    document.body.append(scroller);
    try {
      release = lockModalTransition(document);
      expect(scroller.style.overflow).toBe('hidden');
      release();
      expect(scroller.style.overflow).toBe('auto');
      expect(scroller.style.getPropertyPriority('overflow')).toBe('important');
    } finally {
      scroller.remove();
    }
  });
});
