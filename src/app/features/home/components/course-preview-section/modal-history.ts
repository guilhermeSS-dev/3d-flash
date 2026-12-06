const stateKey = '__3dFlashCourseModal';

/** Preserve the router state and URL while giving the modal a native Back entry. */
export class ModalHistory {
  private readonly token = `${Math.random()}`;
  private active = false;
  private closing = false;
  private url: string | undefined;
  private restoration: ScrollRestoration | undefined;
  private restoreFrame: number | undefined;
  private readonly onPopState = (event: PopStateEvent) => {
    const entry = event.state?.[stateKey];
    const owned = entry?.token === this.token;
    // These entries describe an overlay, not a route change. Keep the router's
    // scrollPositionRestoration: 'top' from processing this same-URL traversal.
    if (this.view.location?.href === this.url && (owned || this.active || this.closing)) {
      event.stopImmediatePropagation();
    }
    this.closing = false;
    if (entry?.token === this.token) {
      this.active = true;
      this.navigate(entry.courseId);
    } else if (this.active) {
      this.active = false;
      this.navigate(null);
    }
    if (!owned) this.restoreAfterTraversal();
  };

  constructor(
    private readonly view: Window,
    private readonly navigate: (courseId: string | null) => void,
  ) {
    view.addEventListener('popstate', this.onPopState, true);
  }

  open(courseId: string): void {
    if (this.restoreFrame !== undefined) this.view.cancelAnimationFrame(this.restoreFrame);
    this.restoreFrame = undefined;
    if (this.restoration === undefined) this.restoration = this.view.history.scrollRestoration;
    this.view.history.scrollRestoration = 'manual';
    this.url = this.view.location?.href;
    if (this.view.history.state?.[stateKey]?.token === this.token) return;
    this.view.history.pushState(
      { ...this.view.history.state, [stateKey]: { token: this.token, courseId } },
      '',
    );
    this.active = true;
  }

  close(): void {
    this.active = false;
    if (this.view.history.state?.[stateKey]?.token === this.token) {
      this.closing = true;
      this.view.history.back();
    } else {
      this.restoreAfterTraversal();
    }
  }

  private restoreAfterTraversal(): void {
    if (this.restoreFrame !== undefined) this.view.cancelAnimationFrame(this.restoreFrame);
    this.restoreFrame = this.view.requestAnimationFrame(() => {
      this.restoreFrame = undefined;
      this.restoreScrollRestoration();
    });
  }

  private restoreScrollRestoration(): void {
    if (this.restoration !== undefined) this.view.history.scrollRestoration = this.restoration;
    this.restoration = undefined;
  }

  dispose(): void {
    this.view.removeEventListener('popstate', this.onPopState, true);
    if (this.restoreFrame !== undefined) this.view.cancelAnimationFrame(this.restoreFrame);
    this.restoreScrollRestoration();
    if (this.view.history.state?.[stateKey]?.token === this.token) {
      const state = { ...this.view.history.state };
      delete state[stateKey];
      this.view.history.replaceState(state, '');
    }
  }
}
