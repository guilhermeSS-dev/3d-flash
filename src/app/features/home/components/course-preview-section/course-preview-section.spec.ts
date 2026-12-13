import { TestBed } from '@angular/core/testing';
import { CoursePreviewSection } from './course-preview-section';
import { siteAssets } from '../../../../core/config/assets.config';

describe('Course banner modal', () => {
  const prototype = HTMLDialogElement.prototype;
  let showDescriptor: PropertyDescriptor | undefined;
  let closeDescriptor: PropertyDescriptor | undefined;

  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    vi.spyOn(window.history, 'back').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    showDescriptor = Object.getOwnPropertyDescriptor(prototype, 'showModal');
    closeDescriptor = Object.getOwnPropertyDescriptor(prototype, 'close');
    // JSDOM has no native modal implementation. Exercise the Angular interactions
    // with reduced motion; this does not validate browser rendering or FLIP geometry.
    Object.defineProperty(prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.setAttribute('open', '');
        // Model the native dialog's initial focus on its first control.
        this.querySelector<HTMLElement>('button')?.focus();
      },
    });
    Object.defineProperty(prototype, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    });
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: true })),
    );
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    if (showDescriptor) Object.defineProperty(prototype, 'showModal', showDescriptor);
    else Reflect.deleteProperty(prototype, 'showModal');
    if (closeDescriptor) Object.defineProperty(prototype, 'close', closeDescriptor);
    else Reflect.deleteProperty(prototype, 'close');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    [0, 'assets/images/iniciante-paisagem.webp'],
    [1, 'assets/images/banner-modelagem-horizontal.webp'],
  ] as const)(
    'opens course %s with the current banner and closes through its close button',
    async (index, image) => {
      const fixture = TestBed.createComponent(CoursePreviewSection);
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelector('.course-product')).toBeNull();
      const card = root.querySelectorAll<HTMLButtonElement>('.course-card')[index];
      expect(card.querySelector('img')?.getAttribute('src')).toBe(
        index === 0 ? siteAssets.courses.beginnerCard : siteAssets.courses.modelingCard,
      );
      expect(card.querySelector('.course-card-image--trim-sides') !== null).toBe(index === 1);
      const cardImage = card.querySelector<HTMLImageElement>('img')!;
      expect(cardImage.getAttribute('srcset')).toContain('-640.webp 640w');
      expect(cardImage.getAttribute('srcset')).toContain(cardImage.getAttribute('src')!);
      expect(cardImage.getAttribute('sizes')).toContain('90vw');
      card.click();
      await fixture.whenStable();
      const dialog = root.querySelector<HTMLDialogElement>('dialog')!;
      expect(dialog.open).toBe(true);
      expect(dialog.querySelector('.course-modal-banner-image')?.getAttribute('src')).toBe(image);
      expect(dialog.querySelectorAll('.module-heading')).toHaveLength(index === 0 ? 7 : 8);
      expect(dialog.querySelector('.course-duration')).toBeNull();
      expect(dialog.querySelector('.course-introduction')).toBeNull();
      expect(dialog.querySelector('.provisional-note')).toBeNull();
      expect(dialog.querySelectorAll('.module-trigger')).toHaveLength(0);
      const enrollments = dialog.querySelectorAll<HTMLAnchorElement | HTMLButtonElement>(
        '.enrollment-button',
      );
      expect(enrollments).toHaveLength(2);
      for (const button of enrollments) {
        if (index === 1) {
          expect(button.tagName).toBe('A');
          expect(button.getAttribute('href')).toBe('https://pay.kiwify.com.br/PmrcGlx');
          expect(button.getAttribute('target')).toBe('_blank');
          expect(button.getAttribute('rel')).toContain('noopener');
          expect(button.getAttribute('rel')).toContain('noreferrer');
        } else {
          expect(button.tagName).toBe('A');
          expect(button.getAttribute('href')).toBe('https://pay.kiwify.com.br/aqztUSJ');
        }
      }

      dialog.querySelector<HTMLButtonElement>('.course-modal-close')!.click();
      await fixture.whenStable();
      expect(root.querySelector('dialog')).toBeNull();
      expect(root.querySelectorAll('.course-card')).toHaveLength(2);
      expect(root.querySelector('.course-card img')?.getAttribute('style') ?? '').not.toContain(
        'hidden',
      );
    },
  );

  it.each([0, 1])('closes course %s on native Back and reopens on Forward', async (index) => {
    const fixture = TestBed.createComponent(CoursePreviewSection);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelectorAll<HTMLButtonElement>('.course-card')[index].click();
    await fixture.whenStable();
    const modalState = window.history.state;
    expect(root.querySelector<HTMLDialogElement>('dialog')?.open).toBe(true);
    window.history.replaceState(null, '');
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    await fixture.whenStable();
    expect(root.querySelector('dialog')).toBeNull();
    expect(window.history.back).not.toHaveBeenCalled();
    window.history.replaceState(modalState, '');
    window.dispatchEvent(new PopStateEvent('popstate', { state: modalState }));
    await fixture.whenStable();
    expect(root.querySelector<HTMLDialogElement>('dialog')?.open).toBe(true);
    root.querySelector<HTMLButtonElement>('.course-modal-close')!.click();
    await fixture.whenStable();
    expect(window.history.back).toHaveBeenCalledOnce();
  });

  it('focuses the dialog without scrolling or marking the close button on opening', async () => {
    const fixture = TestBed.createComponent(CoursePreviewSection);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    try {
      root.querySelector<HTMLButtonElement>('.course-card')!.click();
      await fixture.whenStable();
      const dialog = root.querySelector<HTMLDialogElement>('dialog')!;
      expect(document.activeElement).toBe(dialog);
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
      expect(dialog.classList.contains('course-modal--keyboard')).toBe(false);
      expect(document.activeElement).not.toBe(dialog.querySelector('.course-modal-close'));
    } finally {
      focus.mockRestore();
    }
  });

  it('shows keyboard focus only after Tab and clears it on pointer input across child controls', async () => {
    const fixture = TestBed.createComponent(CoursePreviewSection);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelectorAll<HTMLButtonElement>('.course-card')[1].click();
    await fixture.whenStable();
    const dialog = root.querySelector<HTMLDialogElement>('dialog')!;
    const close = dialog.querySelector<HTMLButtonElement>('.course-modal-close')!;
    const enrollment = dialog.querySelector<HTMLAnchorElement>('.enrollment-button')!;
    for (const control of [close, enrollment]) {
      control.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }),
      );
      expect(dialog.classList.contains('course-modal--keyboard')).toBe(true);
      control.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      expect(dialog.classList.contains('course-modal--keyboard')).toBe(false);
    }
  });

  it.each([
    [0, siteAssets.courses.beginnerVideo],
    [1, siteAssets.courses.modelingVideo],
  ] as const)(
    'autoplays the selected course video %s inline with sound after opening',
    async (index, url) => {
      const fixture = TestBed.createComponent(CoursePreviewSection);
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      expect(root.querySelector('video')).toBeNull();
      root.querySelectorAll<HTMLButtonElement>('.course-card')[index].click();
      await fixture.whenStable();
      const video = root.querySelector<HTMLVideoElement>('video')!;
      expect(root.querySelectorAll('video')).toHaveLength(1);
      expect(video.getAttribute('src')).toBe(url);
      expect(video.preload).toBe('auto');
      expect(video.hasAttribute('playsinline')).toBe(true);
      expect(video.muted).toBe(false);
      expect(video.controls).toBe(true);
      expect(video.play).toHaveBeenCalledOnce();
      expect(video.classList.contains('course-modal-banner-video--visible')).toBe(false);
      video.dispatchEvent(new Event('playing'));
      await fixture.whenStable();
      expect(video.classList.contains('course-modal-banner-video--visible')).toBe(true);
      expect(video.hasAttribute('inert')).toBe(false);
      root.querySelector<HTMLButtonElement>('.course-modal-close')!.click();
      await fixture.whenStable();
      expect(video.pause).toHaveBeenCalledOnce();
      expect(video.getAttribute('src')).toBeNull();
      expect(video.load).toHaveBeenCalledOnce();
      expect(root.querySelector('video')).toBeNull();
    },
  );

  it('transfers the prepared player on opening without replacing its source', async () => {
    const fixture = TestBed.createComponent(CoursePreviewSection);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const create = vi.spyOn(document, 'createElement');
    const card = root.querySelector<HTMLButtonElement>('.course-card')!;
    card.dispatchEvent(new Event('pointerenter'));
    const prepared = create.mock.results.find((result) => result.value instanceof HTMLVideoElement)
      ?.value as HTMLVideoElement;
    expect(prepared).toBeDefined();
    expect(prepared.preload).toBe('auto');
    const src = vi.spyOn(prepared, 'setAttribute');
    card.click();
    await fixture.whenStable();
    expect(root.querySelector('video')).toBe(prepared);
    expect(src.mock.calls.some(([name]) => name === 'src')).toBe(false);
    const scope = root
      .querySelector('section')!
      .getAttributeNames()
      .find((name) => name.startsWith('_ngcontent-'))!;
    expect(prepared.hasAttribute(scope)).toBe(true);
  });

  it('retries muted when the browser denies autoplay with sound', async () => {
    const mutedStates: boolean[] = [];
    vi.mocked(HTMLMediaElement.prototype.play).mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      mutedStates.push(this.muted);
      return this.muted
        ? Promise.resolve()
        : Promise.reject(new DOMException('Blocked', 'NotAllowedError'));
    });
    const fixture = TestBed.createComponent(CoursePreviewSection);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.course-card')!.click();
    await fixture.whenStable();
    expect(mutedStates).toEqual([false, true]);
    const video = root.querySelector<HTMLVideoElement>('video')!;
    expect(video.muted).toBe(true);
    video.dispatchEvent(new Event('playing'));
    await fixture.whenStable();
    expect(video.classList.contains('course-modal-banner-video--visible')).toBe(true);
  });

  it('keeps the native poster and controls usable when autoplay is blocked', async () => {
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValue(
      new DOMException('Blocked', 'NotAllowedError'),
    );
    const fixture = TestBed.createComponent(CoursePreviewSection);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.course-card')!.click();
    await fixture.whenStable();
    const video = root.querySelector<HTMLVideoElement>('video')!;
    expect(video.controls).toBe(true);
    expect(video.getAttribute('poster')).toContain('iniciante-paisagem.webp');
    expect(video.classList.contains('course-modal-banner-video--visible')).toBe(true);
    expect(video.hasAttribute('inert')).toBe(false);
  });

  it('preserves the banner and reports a media error without an empty player', async () => {
    const fixture = TestBed.createComponent(CoursePreviewSection);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.course-card')!.click();
    await fixture.whenStable();
    const video = root.querySelector<HTMLVideoElement>('video')!;
    video.dispatchEvent(new Event('error'));
    await fixture.whenStable();
    expect(root.querySelector('.course-modal-banner-image')).not.toBeNull();
    expect(root.querySelector('[role="status"]')?.textContent).toContain('não pôde ser carregado');
    expect(video.classList.contains('course-modal-banner-video--visible')).toBe(false);
  });

  it('ignores a rejected play request from a previously closed modal', async () => {
    let reject!: (error: Error) => void;
    vi.mocked(HTMLMediaElement.prototype.play).mockImplementationOnce(
      () =>
        new Promise<void>((_, fail) => {
          reject = fail;
        }),
    );
    const fixture = TestBed.createComponent(CoursePreviewSection);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const cards = root.querySelectorAll<HTMLButtonElement>('.course-card');
    cards[0].click();
    await fixture.whenStable();
    root.querySelector<HTMLButtonElement>('.course-modal-close')!.click();
    await fixture.whenStable();
    cards[1].click();
    await fixture.whenStable();
    reject(new DOMException('Old request blocked', 'NotAllowedError'));
    await fixture.whenStable();
    const video = root.querySelector<HTMLVideoElement>('video')!;
    expect(video.getAttribute('src')).toBe(siteAssets.courses.modelingVideo);
    expect(video.classList.contains('course-modal-banner-video--visible')).toBe(false);
    fixture.destroy();
    expect(video.getAttribute('src')).toBeNull();
  });

  function mockPendingImages() {
    const images: { src: string; onerror: (() => void) | null }[] = [];
    vi.stubGlobal(
      'Image',
      class {
        src = '';
        currentSrc = '';
        onload = null;
        onerror: (() => void) | null = null;
        decode = () => new Promise<void>(() => {});
        constructor() {
          images.push(this);
        }
      },
    );
    return images;
  }

  it.each([0, 1])(
    'opens course %s immediately even on a pending first image download',
    async (index) => {
      const images = mockPendingImages();
      const fixture = TestBed.createComponent(CoursePreviewSection);
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      const card = root.querySelectorAll<HTMLButtonElement>('.course-card')[index];
      card.click();
      // No await: the modal must open during the click handler, before network/decode completes.
      expect(root.querySelector<HTMLDialogElement>('dialog')?.open).toBe(true);
      const panorama =
        index === 0
          ? 'assets/images/iniciante-paisagem.webp'
          : 'assets/images/banner-modelagem-horizontal.webp';
      expect(root.querySelector('.course-modal-banner-image')?.getAttribute('src')).toBe(panorama);
      expect(images).toHaveLength(1);
      root.querySelector<HTMLButtonElement>('.course-modal-close')!.click();
      await fixture.whenStable();
      card.click();
      expect(root.querySelector<HTMLDialogElement>('dialog')?.open).toBe(true);
      expect(images).toHaveLength(1);
    },
  );

  it('ignores an old course request failure and preserves fallback only for the selected course', async () => {
    const images = mockPendingImages();
    const fixture = TestBed.createComponent(CoursePreviewSection);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const cards = root.querySelectorAll<HTMLButtonElement>('.course-card');
    cards[1].click();
    root.querySelector<HTMLButtonElement>('.course-modal-close')!.click();
    await fixture.whenStable();
    cards[0].click();
    expect(images.map((image) => image.src)).toEqual([
      'assets/images/banner-modelagem-horizontal.webp',
      'assets/images/iniciante-paisagem.webp',
    ]);
    images[0].onerror?.();
    await Promise.resolve();
    await fixture.whenStable();
    expect(root.querySelector('.course-modal-banner-image')?.getAttribute('src')).toBe(
      'assets/images/iniciante-paisagem.webp',
    );
    images[1].onerror?.();
    await Promise.resolve();
    await fixture.whenStable();
    expect(root.querySelector('.course-modal-banner-image')?.getAttribute('src')).toBe(
      siteAssets.courses.beginner,
    );
  });

  it('preloads both banners near the course section and disconnects its observer', async () => {
    const images = mockPendingImages();
    let intersect!: (entries: { isIntersecting: boolean }[]) => void;
    const disconnect = vi.fn();
    const observe = vi.fn();
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: typeof intersect, options: IntersectionObserverInit) {
          intersect = callback;
          expect(options.rootMargin).toBe('600px 0px');
        }
        observe = observe;
        disconnect = disconnect;
      },
    );
    const fixture = TestBed.createComponent(CoursePreviewSection);
    await fixture.whenStable();
    expect(observe).toHaveBeenCalled();
    expect(images).toHaveLength(0);
    intersect([{ isIntersecting: false }]);
    expect(images).toHaveLength(0);
    intersect([{ isIntersecting: true }]);
    expect(images.map((image) => image.src)).toEqual([
      'assets/images/iniciante-paisagem.webp',
      'assets/images/banner-modelagem-horizontal.webp',
    ]);
    expect(disconnect).toHaveBeenCalled();
    fixture.destroy();
    expect(images.every((image) => image.src === '')).toBe(true);
  });

  function touch(type: string, count: number, target: EventTarget = document): Event {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'touches', { value: Array.from({ length: count }, () => ({})) });
    target.dispatchEvent(event);
    return event;
  }

  it.each([0, 1])(
    'blocks pinch in course %s while retaining one-finger scroll and releases on close',
    async (index) => {
      const fixture = TestBed.createComponent(CoursePreviewSection);
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      expect(touch('touchstart', 2).defaultPrevented).toBe(false);
      root.querySelectorAll<HTMLButtonElement>('.course-card')[index].click();
      await fixture.whenStable();
      const dialog = root.querySelector<HTMLDialogElement>('dialog')!;
      const scroll = dialog.querySelector('.course-modal-scroll')!;
      expect(touch('touchstart', 1, scroll).defaultPrevented).toBe(false);
      expect(touch('touchmove', 1, scroll).defaultPrevented).toBe(false);
      expect(touch('touchstart', 2, scroll).defaultPrevented).toBe(true);
      expect(touch('touchmove', 2, scroll).defaultPrevented).toBe(true);
      expect(touch('touchend', 1, scroll).defaultPrevented).toBe(true);
      expect(touch('touchmove', 1, scroll).defaultPrevented).toBe(true);
      touch('touchend', 0, scroll);
      expect(touch('touchstart', 1, scroll).defaultPrevented).toBe(false);
      expect(touch('touchmove', 1, scroll).defaultPrevented).toBe(false);
      for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
        const gesture = new Event(type, { bubbles: true, cancelable: true });
        scroll.dispatchEvent(gesture);
        expect(gesture.defaultPrevented).toBe(true);
      }
      dialog.querySelector<HTMLButtonElement>('.course-modal-close')!.click();
      await fixture.whenStable();
      expect(touch('touchstart', 2).defaultPrevented).toBe(false);
      const gesture = new Event('gesturestart', { cancelable: true });
      document.dispatchEvent(gesture);
      expect(gesture.defaultPrevented).toBe(false);
    },
  );

  it('removes pinch listeners when the modal component is destroyed', async () => {
    const fixture = TestBed.createComponent(CoursePreviewSection);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.course-card')!.click();
    await fixture.whenStable();
    expect(touch('touchstart', 2).defaultPrevented).toBe(true);
    fixture.destroy();
    expect(touch('touchstart', 2).defaultPrevented).toBe(false);
    const gesture = new Event('gesturechange', { cancelable: true });
    document.dispatchEvent(gesture);
    expect(gesture.defaultPrevented).toBe(false);
  });

  it.each([
    ['resolve', false],
    ['reject', false],
    ['resolve', true],
    ['reject', true],
  ] as const)(
    'preserves opening/closing on animation %s with media ready early: %s',
    async (outcome, mediaReady) => {
      vi.mocked(window.matchMedia).mockImplementation(() => ({ matches: false }) as MediaQueryList);
      let complete!: () => void;
      let fail!: (error: Error) => void;
      let pending = new Promise<void>((resolve, reject) => {
        complete = resolve;
        fail = reject;
      });
      const animateDescriptor = Object.getOwnPropertyDescriptor(Element.prototype, 'animate');
      Object.defineProperty(Element.prototype, 'animate', {
        configurable: true,
        value: () => ({ finished: pending }),
      });
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
        this: HTMLElement,
      ) {
        if (this.matches('.course-card img')) return new DOMRect(100, 200, 200, 219);
        if (this.matches('.course-modal-banner-image')) return new DOMRect(20, 20, 360, 203);
        return new DOMRect(0, 0, 800, 2400);
      });
      const initialPosition = document.body.style.position;
      const settle = async () => {
        if (outcome === 'resolve') complete();
        else fail(new Error('cancelled'));
        await Promise.resolve();
        await Promise.resolve();
      };
      try {
        const fixture = TestBed.createComponent(CoursePreviewSection);
        await fixture.whenStable();
        const root = fixture.nativeElement as HTMLElement;
        root.querySelector<HTMLButtonElement>('.course-card')!.click();
        // The first play must run synchronously inside the opening click.
        expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
        const video = root.querySelector<HTMLVideoElement>('video')!;
        expect(video.muted).toBe(false);
        if (mediaReady) {
          video.currentTime = 0.2;
          video.dispatchEvent(new Event('playing'));
          expect(video.pause).toHaveBeenCalledOnce();
          expect(video.currentTime).toBe(0);
          expect(video.classList.contains('course-modal-banner-video--visible')).toBe(false);
        }
        expect(touch('touchmove', 1).defaultPrevented).toBe(true);
        expect(document.body.style.position).toBe('fixed');
        expect(root.querySelector<HTMLElement>('.course-modal-scroll')?.style.overflow).toBe(
          'hidden',
        );
        await settle();
        await fixture.whenStable();
        expect(touch('touchmove', 1).defaultPrevented).toBe(false);
        expect(document.body.style.position).toBe('fixed');
        expect(root.querySelector<HTMLElement>('.course-modal-scroll')?.style.overflow).toBe('');
        expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(mediaReady ? 2 : 1);
        expect(video.muted).toBe(false);
        video.dispatchEvent(new Event('playing'));
        expect(video.classList.contains('course-modal-banner-video--visible')).toBe(true);
        pending = new Promise<void>((resolve, reject) => {
          complete = resolve;
          fail = reject;
        });
        root.querySelector<HTMLButtonElement>('.course-modal-close')!.click();
        expect(window.history.back).not.toHaveBeenCalled();
        expect(touch('touchmove', 1).defaultPrevented).toBe(true);
        expect(document.body.style.position).toBe('fixed');
        await settle();
        await fixture.whenStable();
        expect(touch('touchmove', 1).defaultPrevented).toBe(false);
        expect(document.body.style.position).toBe(initialPosition);
        expect(root.querySelector('dialog')).toBeNull();
        expect(document.querySelector('dialog[aria-hidden="true"]')).toBeNull();
        expect(window.history.back).toHaveBeenCalledOnce();
      } finally {
        if (animateDescriptor)
          Object.defineProperty(Element.prototype, 'animate', animateDescriptor);
        else Reflect.deleteProperty(Element.prototype, 'animate');
      }
    },
  );

  it.each(['cancel', 'click'])(
    'closes on native %s without leaving the course selected',
    async (type) => {
      const fixture = TestBed.createComponent(CoursePreviewSection);
      await fixture.whenStable();
      const root = fixture.nativeElement as HTMLElement;
      root.querySelector<HTMLButtonElement>('.course-card')!.click();
      await fixture.whenStable();
      const dialog = root.querySelector<HTMLDialogElement>('dialog')!;
      dialog.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
      await fixture.whenStable();
      expect(root.querySelector('dialog')).toBeNull();
      root.querySelector<HTMLButtonElement>('.course-card')!.click();
      await fixture.whenStable();
      expect(root.querySelector<HTMLDialogElement>('dialog')?.open).toBe(true);
    },
  );
});
