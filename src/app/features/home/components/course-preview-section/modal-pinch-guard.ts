/** Native top-layer dialogs can bypass touch-action restrictions on iOS.
 * Install non-passive capture listeners only for the lifetime of an open modal.
 * Single-finger panning, taps and keyboard/wheel input remain available.
 */
export function guardModalPinch(document: Document): () => void {
  const controller = new AbortController();
  const options = { capture: true, passive: false, signal: controller.signal };
  let pinching = false;
  const prevent = (event: Event) => {
    if (event.cancelable) event.preventDefault();
  };
  const touch = (event: TouchEvent) => {
    if (event.touches.length > 1) pinching = true;
    if (pinching) prevent(event);
  };
  const finish = (event: TouchEvent) => {
    if (pinching) prevent(event);
    if (event.touches.length === 0) pinching = false;
  };
  document.addEventListener('touchstart', touch, options);
  document.addEventListener('touchmove', touch, options);
  document.addEventListener('touchend', finish, options);
  document.addEventListener('touchcancel', finish, options);
  for (const type of ['gesturestart', 'gesturechange', 'gestureend'])
    document.addEventListener(type, prevent, options);
  return () => controller.abort();
}
