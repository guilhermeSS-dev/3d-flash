const stateKey = '__3dFlashCourseModal';

/** Preserve the router state and URL while giving the modal a native Back entry. */
export class ModalHistory {
  private readonly token = `${Math.random()}`;
  private active = false;
  private readonly onPopState = (event: PopStateEvent) => {
    const entry = event.state?.[stateKey];
    if (entry?.token === this.token) {
      this.active = true;
      this.navigate(entry.courseId);
    } else if (this.active) {
      this.active = false;
      this.navigate(null);
    }
  };

  constructor(
    private readonly view: Window,
    private readonly navigate: (courseId: string | null) => void,
  ) {
    view.addEventListener('popstate', this.onPopState);
  }

  open(courseId: string): void {
    if (this.view.history.state?.[stateKey]?.token === this.token) return;
    this.view.history.pushState(
      { ...this.view.history.state, [stateKey]: { token: this.token, courseId } },
      '',
    );
    this.active = true;
  }

  close(): void {
    this.active = false;
    if (this.view.history.state?.[stateKey]?.token === this.token) this.view.history.back();
  }

  dispose(): void {
    this.view.removeEventListener('popstate', this.onPopState);
    if (this.view.history.state?.[stateKey]?.token === this.token) {
      const state = { ...this.view.history.state };
      delete state[stateKey];
      this.view.history.replaceState(state, '');
    }
  }
}
