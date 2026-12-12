/** Handle an edge swipe before Safari starts its own history snapshot transition. */
export function handleModalBackSwipe(dialog: HTMLDialogElement, close: () => void): () => void {
  const controller = new AbortController();
  const options = { passive: false, signal: controller.signal };
  let start: { id: number; x: number; y: number } | null = null;
  let last: { x: number; y: number } | null = null;
  const reset = () => {
    start = null;
    last = null;
  };
  const prevent = (event: TouchEvent) => {
    if (event.cancelable) event.preventDefault();
  };

  dialog.addEventListener(
    'touchstart',
    (event) => {
      reset();
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      if (!Number.isFinite(touch.clientX) || !Number.isFinite(touch.clientY)) return;
      const edge = dialog.getBoundingClientRect().left;
      if (touch.clientX < edge || touch.clientX - edge > 28) return;
      if ((event.target as Element | null)?.closest('button,a,input,textarea,select,video')) return;
      start = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
      last = { x: touch.clientX, y: touch.clientY };
      // Waiting for touchmove lets Safari claim the navigation gesture first.
      prevent(event);
    },
    options,
  );
  dialog.addEventListener(
    'touchmove',
    (event) => {
      if (!start) return;
      if (event.touches.length !== 1) {
        reset();
        return;
      }
      const touch = event.touches[0];
      if (touch.identifier !== start.id) {
        reset();
        return;
      }
      last = { x: touch.clientX, y: touch.clientY };
      prevent(event);
    },
    options,
  );
  dialog.addEventListener(
    'touchend',
    (event) => {
      if (!start || !last) return;
      const touch = Array.from(event.changedTouches).find((item) => item.identifier === start!.id);
      const end = touch ? { x: touch.clientX, y: touch.clientY } : last;
      const dx = end.x - start.x;
      const dy = Math.abs(end.y - start.y);
      prevent(event);
      reset();
      if (dx >= 72 && dy <= 48 && dx > dy * 1.5) close();
    },
    options,
  );
  dialog.addEventListener('touchcancel', reset, options);
  return () => {
    reset();
    controller.abort();
  };
}
