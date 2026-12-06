interface PreparedPanorama {
  readonly image: HTMLImageElement;
  readonly ready: Promise<boolean>;
  readonly cancel: () => void;
}

/** Keep decoded banners available across modal openings without duplicate requests. */
export class PanoramaPreloader {
  private readonly entries = new Map<string, PreparedPanorama>();
  private disposed = false;

  prepare(url: string, priority: 'low' | 'high' = 'low'): Promise<boolean> {
    if (this.disposed || !url) return Promise.resolve(false);
    const cached = this.entries.get(url);
    if (cached) {
      if (priority === 'high') cached.image.fetchPriority = 'high';
      return cached.ready;
    }
    const image = new Image();
    image.decoding = 'async';
    image.fetchPriority = priority;
    let settled = false;
    let resolve!: (loaded: boolean) => void;
    const ready = new Promise<boolean>((done) => {
      resolve = done;
    });
    const finish = (loaded: boolean) => {
      if (settled) return;
      settled = true;
      image.onload = image.onerror = null;
      if (!loaded && this.entries.get(url)?.image === image) this.entries.delete(url);
      resolve(loaded);
    };
    const cancel = () => {
      finish(false);
      image.src = '';
    };
    image.onload = () => {
      if (typeof image.decode !== 'function') {
        finish(true);
        return;
      }
      void Promise.resolve()
        .then(() => image.decode())
        .then(
          () => finish(!this.disposed),
          () => finish(false),
        );
    };
    image.onerror = () => finish(false);
    this.entries.set(url, { image, ready, cancel });
    image.src = url;
    return ready;
  }

  dispose(): void {
    this.disposed = true;
    for (const entry of [...this.entries.values()]) entry.cancel();
    this.entries.clear();
  }
}
