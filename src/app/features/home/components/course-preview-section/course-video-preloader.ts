/** Prepare the actual player, then transfer it to the modal without restarting its request. */
export class CourseVideoPreloader {
  private readonly videos = new Map<string, HTMLVideoElement>();

  constructor(
    document: Document,
    private readonly createVideo: () => HTMLVideoElement = () => document.createElement('video'),
  ) {}

  prepare(url: string, intent = false): HTMLVideoElement {
    let video = this.videos.get(url);
    if (!video) {
      video = this.createVideo();
      video.preload = 'metadata';
      video.setAttribute('playsinline', '');
      video.controls = true;
      video.width = 1920;
      video.height = 1080;
      video.src = url;
      this.videos.set(url, video);
    }
    // Metadata warms the connection/index near the section. Only the chosen
    // course gets full buffering on pointer/focus intent or actual opening.
    if (intent) video.preload = 'auto';
    return video;
  }

  take(url: string): HTMLVideoElement {
    const video = this.prepare(url, true);
    this.videos.delete(url);
    return video;
  }

  dispose(): void {
    for (const video of this.videos.values()) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    this.videos.clear();
  }
}
