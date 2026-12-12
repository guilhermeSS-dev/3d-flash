import { CourseVideoPreloader } from './course-video-preloader';

describe('Course video preparation', () => {
  afterEach(() => vi.restoreAllMocks());

  it('warms only metadata near the section and upgrades the same player on intent', () => {
    const preloader = new CourseVideoPreloader(document);
    const video = preloader.prepare('assets/intro.mp4');
    expect(video.preload).toBe('metadata');
    expect(video.paused).toBe(true);
    expect(preloader.prepare('assets/intro.mp4', true)).toBe(video);
    expect(video.preload).toBe('auto');
    expect(preloader.take('assets/intro.mp4')).toBe(video);
    expect(video.getAttribute('src')).toBe('assets/intro.mp4');
  });

  it('releases pending preparation but leaves a transferred player to the modal', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    const preloader = new CourseVideoPreloader(document);
    const pending = preloader.prepare('assets/pending.mp4');
    const taken = preloader.take('assets/active.mp4');
    preloader.dispose();
    expect(pending.hasAttribute('src')).toBe(false);
    expect(taken.getAttribute('src')).toBe('assets/active.mp4');
    expect(pending.pause).toHaveBeenCalledOnce();
    expect(pending.load).toHaveBeenCalledOnce();
  });
});
