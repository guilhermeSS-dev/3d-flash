function preserveStyles(element: HTMLElement, properties: string[]): () => void {
  const values = properties.map((name) => ({
    name,
    value: element.style.getPropertyValue(name),
    priority: element.style.getPropertyPriority(name),
  }));
  return () => {
    for (const { name, value, priority } of values) {
      if (value) element.style.setProperty(name, value, priority);
      else element.style.removeProperty(name);
    }
  };
}

/** Freeze the background without losing its viewport position on mobile Safari. */
export function lockModalBackground(document: Document): () => void {
  const view = document.defaultView;
  if (!view) return () => {};
  const body = document.body;
  const root = document.documentElement;
  const x = view.scrollX;
  const y = view.scrollY;
  const width = body.getBoundingClientRect().width || root.clientWidth || view.innerWidth;
  const restoreBody = preserveStyles(body, ['position', 'top', 'left', 'width', 'overflow']);
  const restoreRootOverflow = preserveStyles(root, ['overflow']);
  const restoreScrollBehavior = preserveStyles(root, ['scroll-behavior']);
  root.style.setProperty('scroll-behavior', 'auto');
  root.style.setProperty('overflow', 'hidden');
  body.style.setProperty('position', 'fixed');
  body.style.setProperty('top', `${-y}px`);
  body.style.setProperty('left', `${-x}px`);
  body.style.setProperty('width', `${width}px`);
  body.style.setProperty('overflow', 'hidden');
  let released = false;
  return () => {
    if (released) return;
    released = true;
    restoreBody();
    restoreRootOverflow();
    // Restore the scroll position before re-enabling smooth anchor scrolling.
    try {
      view.scrollTo({ left: x, top: y, behavior: 'instant' });
    } finally {
      restoreScrollBehavior();
    }
  };
}

/** Block motion inputs only for the duration of a FLIP transition. */
export function lockModalTransition(document: Document): () => void {
  const controller = new AbortController();
  const options = { capture: true, passive: false, signal: controller.signal };
  const prevent = (event: Event) => {
    if (event.cancelable) event.preventDefault();
  };
  const wheel = (event: WheelEvent) => {
    if (!event.ctrlKey && !event.metaKey) prevent(event);
  };
  const keys = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'PageUp',
    'PageDown',
    'Home',
    'End',
    ' ',
  ]);
  const keydown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !keys.has(event.key)) return;
    const element = event.target instanceof Element ? event.target : null;
    if (element?.closest('input,textarea,select,[contenteditable],button,a[href]')) return;
    prevent(event);
  };
  const restores = Array.from(document.querySelectorAll<HTMLElement>('.course-modal-scroll')).map(
    (element) => {
      const restore = preserveStyles(element, ['overflow']);
      element.style.setProperty('overflow', 'hidden');
      return restore;
    },
  );
  document.addEventListener('touchstart', prevent, options);
  document.addEventListener('touchmove', prevent, options);
  document.addEventListener('wheel', wheel, options);
  document.addEventListener('keydown', keydown, options);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    controller.abort();
    restores.forEach((restore) => restore());
  };
}
