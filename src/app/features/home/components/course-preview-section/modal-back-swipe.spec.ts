import { handleModalBackSwipe } from './modal-back-swipe';

function touch(target: EventTarget, type: string, x: number, y = 100, count = 1) {
  const point = { identifier: 1, clientX: x, clientY: y };
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperties(event, {
    touches: { value: type === 'touchend' ? [] : Array(count).fill(point) },
    changedTouches: { value: [point] },
  });
  target.dispatchEvent(event);
  return event;
}

describe('Modal edge swipe', () => {
  it('claims the edge gesture at touchstart and invokes the close callback once', () => {
    const dialog = document.createElement('dialog');
    const close = vi.fn();
    const release = handleModalBackSwipe(dialog, close);
    expect(touch(dialog, 'touchstart', 8).defaultPrevented).toBe(true);
    touch(dialog, 'touchmove', 100);
    touch(dialog, 'touchend', 130);
    expect(close).toHaveBeenCalledOnce();
    release();
    expect(touch(dialog, 'touchstart', 8).defaultPrevented).toBe(false);
  });

  it.each([
    [100, 240, 100, 100], // Ordinary scrolling outside the edge.
    [8, 20, 100, 100], // Tap or short movement.
    [8, 140, 100, 260], // Vertical/diagonal scrolling.
    [20, 0, 100, 100], // Opposite direction.
  ])('does not close for an unrelated movement (%s to %s)', (x1, x2, y1, y2) => {
    const dialog = document.createElement('dialog');
    const close = vi.fn();
    const release = handleModalBackSwipe(dialog, close);
    touch(dialog, 'touchstart', x1, y1);
    touch(dialog, 'touchmove', x2, y2);
    touch(dialog, 'touchend', x2, y2);
    expect(close).not.toHaveBeenCalled();
    release();
  });

  it('keeps controls usable and cancels interrupted or multi-touch gestures', () => {
    const dialog = document.createElement('dialog');
    const button = document.createElement('button');
    const video = document.createElement('video');
    video.controls = true;
    dialog.append(button, video);
    const close = vi.fn();
    const release = handleModalBackSwipe(dialog, close);
    for (const control of [button, video]) {
      expect(touch(control, 'touchstart', 8).defaultPrevented).toBe(false);
      touch(control, 'touchend', 140);
    }
    touch(dialog, 'touchstart', 8);
    touch(dialog, 'touchmove', 120, 100, 2);
    touch(dialog, 'touchend', 140);
    touch(dialog, 'touchstart', 8);
    touch(dialog, 'touchcancel', 80);
    touch(dialog, 'touchend', 140);
    expect(close).not.toHaveBeenCalled();
    release();
  });
});
