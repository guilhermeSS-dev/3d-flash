import { PanoramaPreloader } from './panorama-preloader';

class PendingImage {
  static instances: PendingImage[] = [];
  src = '';
  decoding = '';
  fetchPriority = '';
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  decode = vi.fn(async () => {});
  constructor() {
    PendingImage.instances.push(this);
  }
}

describe('Panorama preloading', () => {
  let preloader: PanoramaPreloader;
  beforeEach(() => {
    PendingImage.instances = [];
    vi.stubGlobal('Image', PendingImage);
    preloader = new PanoramaPreloader();
  });
  afterEach(() => {
    preloader.dispose();
    vi.unstubAllGlobals();
  });

  it('shares pending/decoded requests and promotes the clicked image priority', async () => {
    const ready = preloader.prepare('banner.png');
    expect(PendingImage.instances[0].fetchPriority).toBe('low');
    expect(preloader.prepare('banner.png', 'high')).toBe(ready);
    expect(PendingImage.instances[0].fetchPriority).toBe('high');
    PendingImage.instances[0].onload?.();
    expect(await ready).toBe(true);
    expect(preloader.prepare('banner.png')).toBe(ready);
    expect(PendingImage.instances).toHaveLength(1);
    expect(PendingImage.instances[0].decode).toHaveBeenCalledOnce();
  });

  it('retries a failed download instead of permanently caching failure', async () => {
    const ready = preloader.prepare('banner.png');
    PendingImage.instances[0].onerror?.();
    expect(await ready).toBe(false);
    const retry = preloader.prepare('banner.png');
    expect(PendingImage.instances).toHaveLength(2);
    PendingImage.instances[1].onload?.();
    expect(await retry).toBe(true);
  });

  it('handles decoding failures without an unhandled rejection', async () => {
    const ready = preloader.prepare('banner.png');
    PendingImage.instances[0].decode.mockRejectedValue(new Error('decode failed'));
    PendingImage.instances[0].onload?.();
    expect(await ready).toBe(false);
  });

  it('settles pending work and releases images on destruction', async () => {
    const ready = preloader.prepare('banner.png');
    preloader.dispose();
    expect(await ready).toBe(false);
    expect(PendingImage.instances[0].src).toBe('');
    expect(PendingImage.instances[0].onload).toBeNull();
    expect(await preloader.prepare('another.png')).toBe(false);
    expect(PendingImage.instances).toHaveLength(1);
  });
});
