import { handleModalBackSwipe } from './modal-back-swipe';
import { ModalHistory } from './modal-history';
import { lockModalBackground, lockModalTransition } from './modal-scroll-lock';
import { CourseVideoPreloader } from './course-video-preloader';
import { PanoramaPreloader } from './panorama-preloader';
import { guardModalPinch } from './modal-pinch-guard';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  Renderer2,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { siteAssets, imageSources } from '../../../../core/config/assets.config';
import { siteConfig } from '../../../../core/config/site.config';
import { CourseAccordion } from '../../../course/components/course-accordion/course-accordion';
import { CourseInfo } from '../../../course/components/course-info/course-info';
import { EnrollmentButton } from '../../../course/components/enrollment-button/enrollment-button';
import { courseCatalog } from '../../../course/data/course.data';

type CourseId = keyof typeof courseCatalog;
interface CourseCard {
  readonly id: CourseId;
  readonly label: string;
  readonly image: string;
  /** Optional landing artwork; modal fallback and panorama remain independent. */
  readonly cardImage?: {
    readonly src: string;
    readonly width: number;
    readonly height: number;
    readonly trimSides?: boolean;
  };
  readonly alt: string;
  readonly panorama: string;
  readonly video: string;
}

@Component({
  selector: 'app-course-preview-section',
  imports: [CourseInfo, CourseAccordion, EnrollmentButton],
  templateUrl: './course-preview-section.html',
  styleUrl: './course-preview-section.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoursePreviewSection {
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private readonly panoramaPreloader = new PanoramaPreloader();
  private readonly videoPreloader = new CourseVideoPreloader(
    this.host.nativeElement.ownerDocument,
    () => this.renderer.createElement('video') as HTMLVideoElement,
  );
  private removeVideoListeners: () => void = () => {};
  private readonly modalHistory = new ModalHistory(
    this.host.nativeElement.ownerDocument.defaultView!,
    (courseId) => this.navigateModalHistory(courseId),
  );
  private pendingHistoryNavigation: string | null | undefined;
  private openRequest = 0;
  private stopBackSwipe: () => void = () => {};
  private stopPinchGuard: () => void = () => {};
  private releaseBackgroundScroll: () => void = () => {};
  private releaseTransitionScroll: () => void = () => {};
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('courseDialog');
  private readonly modalBanner = viewChild<ElementRef<HTMLImageElement>>('modalBannerImage');
  private readonly modalVideoHost = viewChild<ElementRef<HTMLElement>>('modalVideoHost');
  private activeVideo: HTMLVideoElement | undefined;
  private videoPlaybackAllowed = false;
  private videoPausedForOpening = false;
  private videoControlsPending = false;
  private videoPlayRequest = 0;
  protected readonly videoUnavailable = signal(false);
  private originImage: HTMLImageElement | null = null;
  private isTransitioning = false;
  private readonly transitionDuration = 750;
  private readonly transitionEasing = 'cubic-bezier(0.22, 0.75, 0.25, 1)';

  protected readonly assets = siteAssets;
  protected readonly imageSources = imageSources;
  protected readonly config = siteConfig;
  protected readonly courses: readonly CourseCard[] = [
    {
      id: 'iniciante',
      label: 'o curso para iniciantes',
      image: siteAssets.courses.beginner,
      cardImage: { src: siteAssets.courses.beginnerCard, width: 1199, height: 1312 },
      alt: 'Banner do curso de impressão 3D para iniciantes',
      panorama: 'assets/images/iniciante-paisagem.webp',
      video: siteAssets.courses.beginnerVideo,
    },
    {
      id: 'modelagem',
      label: 'o curso de Personalizados',
      image: siteAssets.courses.modeling,
      cardImage: {
        src: siteAssets.courses.modelingCard,
        width: 1000,
        height: 1000,
        trimSides: true,
      },
      alt: 'Banner do curso de Personalizados',
      panorama: 'assets/images/banner-modelagem-horizontal.webp',
      video: siteAssets.courses.modelingVideo,
    },
  ];
  protected readonly selectedCourseId = signal<CourseId | null>(null);
  protected readonly panoramaSource = signal('');
  protected readonly selectedCourse = computed(() => {
    const id = this.selectedCourseId();
    return id ? courseCatalog[id] : null;
  });
  protected readonly enrollmentDestination = computed(() =>
    this.selectedCourseId() === 'modelagem'
      ? this.config.links.personalizedEnrollment
      : this.config.links.hotmart,
  );
  protected readonly selectedCourseImage = computed(
    () => this.courses.find((course) => course.id === this.selectedCourseId())?.image ?? '',
  );
  protected readonly selectedCourseAlt = computed(
    () => this.courses.find((course) => course.id === this.selectedCourseId())?.alt ?? '',
  );

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.stopCourseVideo();
      this.stopBackSwipe();
      this.modalHistory.dispose();
      this.releaseTransitionScroll();
      this.releaseBackgroundScroll();
      this.stopPinchGuard();
      this.panoramaPreloader.dispose();
      this.videoPreloader.dispose();
    });
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer.disconnect();
          for (const course of this.courses) {
            void this.panoramaPreloader.prepare(course.panorama);
            if (this.selectedCourseId() !== course.id) this.videoPreloader.prepare(course.video);
          }
        },
        { rootMargin: '600px 0px' },
      );
      observer.observe(this.host.nativeElement);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected preloadCourse(courseId: CourseId): void {
    const course = this.courses.find((item) => item.id === courseId);
    if (course) {
      void this.panoramaPreloader.prepare(course.panorama);
      if (this.selectedCourseId() !== courseId) this.videoPreloader.prepare(course.video, true);
    }
  }

  protected async openCourse(courseId: CourseId, event: MouseEvent): Promise<void> {
    if (this.isTransitioning || this.selectedCourseId() || this.destroyRef.destroyed) return;
    const course = this.courses.find((item) => item.id === courseId);
    if (!course) return;
    this.isTransitioning = true;
    this.stopCourseVideo();
    this.videoUnavailable.set(false);
    this.releaseBackgroundScroll();
    this.releaseBackgroundScroll = lockModalBackground(this.host.nativeElement.ownerDocument);
    const trigger = event.currentTarget;
    const source = trigger instanceof HTMLElement ? trigger.querySelector('img') : null;
    this.originImage = source;
    const sourceRect = source ? this.getRenderedImageRect(source) : null;
    const request = ++this.openRequest;
    const preparation = this.panoramaPreloader.prepare(course.panorama, 'high');
    // Open immediately. A cold image request must never hold the modal closed.
    this.panoramaSource.set(course.panorama);
    this.selectedCourseId.set(courseId);
    this.changeDetector.detectChanges();
    void preparation.then((loaded) => {
      if (
        !loaded &&
        !this.destroyRef.destroyed &&
        request === this.openRequest &&
        this.selectedCourseId() === courseId
      )
        this.panoramaSource.set(course.image);
    });

    const dialog = this.dialog()?.nativeElement;
    const destination = this.modalBanner()?.nativeElement;
    const videoHost = this.modalVideoHost()?.nativeElement;
    if (videoHost) {
      const video = this.videoPreloader.take(course.video);
      this.activeVideo = video;
      video.className = 'course-modal-banner-video';
      video.poster = this.panoramaSource() || course.image;
      video.setAttribute(
        'aria-label',
        'Apresentação: ' + courseCatalog[courseId].presentation.name,
      );
      video.setAttribute('aria-hidden', 'true');
      video.setAttribute('inert', '');
      video.tabIndex = -1;
      const onPlaying = (event: Event) => this.onCourseVideoPlaying(event);
      const onError = (event: Event) => this.onCourseVideoError(event);
      video.addEventListener('playing', onPlaying);
      video.addEventListener('error', onError);
      this.removeVideoListeners = () => {
        video.removeEventListener('playing', onPlaying);
        video.removeEventListener('error', onError);
      };
      videoHost.append(video);
    }
    if (!dialog || !destination) {
      this.stopCourseVideo();
      this.finishTransition();
      this.originImage = null;
      this.selectedCourseId.set(null);
      this.changeDetector.detectChanges();
      this.releaseBackgroundScroll();
      return;
    }

    this.releaseTransitionScroll();
    this.releaseTransitionScroll = lockModalTransition(dialog.ownerDocument);
    this.stopPinchGuard();
    this.stopPinchGuard = guardModalPinch(dialog.ownerDocument);
    this.stopBackSwipe();
    this.stopBackSwipe = handleModalBackSwipe(dialog, () => {
      void this.closeCourse();
    });
    dialog.showModal();
    this.modalHistory.open(courseId);
    dialog.focus({ preventScroll: true });
    this.changeDetector.detectChanges();
    // Request audible playback in the click's synchronous call stack, before
    // waiting for animations or media data. This preserves user activation.
    void this.playCourseVideo(true);
    const destinationRect = this.getRenderedImageRect(destination);
    if (
      !source ||
      !sourceRect ||
      this.reducedMotion() ||
      !this.validRect(sourceRect) ||
      !this.validRect(destinationRect)
    ) {
      this.releaseTransitionScroll();
      this.finishTransition();
      this.finishCourseVideoOpening();
      return;
    }

    const layer = this.createTransitionLayer(false);
    source.style.visibility = 'hidden';
    destination.style.opacity = '0';
    try {
      const original = this.createMovingImage(layer, source, sourceRect);
      const endOriginal = this.fitRect(sourceRect.width / sourceRect.height, destinationRect);
      const beginPanorama = this.fitRect(
        destinationRect.width / destinationRect.height,
        sourceRect,
      );
      const panoramic = this.createMovingImage(layer, destination, beginPanorama);
      panoramic.style.opacity = '0';
      layer.showModal();
      await Promise.all([
        this.animateRect(original, sourceRect, endOriginal, [1, 1, 0], [0, 0.25, 1]),
        this.animateRect(panoramic, beginPanorama, destinationRect, [0, 0, 1], [0, 0.25, 1]),
      ]);
    } catch {
      // Always reveal the definitive modal even if the animation is interrupted.
    } finally {
      if (layer.open) layer.close();
      layer.remove();
      source.style.visibility = '';
      destination.style.opacity = '';
      this.releaseTransitionScroll();
      this.finishTransition();
      this.finishCourseVideoOpening();
    }
  }

  protected async closeCourse(): Promise<void> {
    if (this.isTransitioning || !this.selectedCourseId()) return;
    this.isTransitioning = true;
    this.stopCourseVideo();
    this.changeDetector.detectChanges();
    this.stopBackSwipe();
    this.releaseTransitionScroll();
    this.releaseTransitionScroll = lockModalTransition(this.host.nativeElement.ownerDocument);
    const dialog = this.dialog()?.nativeElement;
    const destination = this.modalBanner()?.nativeElement;
    const source = this.originImage;
    const sourceRect = source ? this.getRenderedImageRect(source) : null;
    const destinationRect = destination ? this.getRenderedImageRect(destination) : null;
    const visibleSource =
      sourceRect &&
      sourceRect.bottom > 0 &&
      sourceRect.top < innerHeight &&
      sourceRect.right > 0 &&
      sourceRect.left < innerWidth;
    if (
      !dialog ||
      !destination ||
      !source ||
      !sourceRect ||
      !destinationRect ||
      !visibleSource ||
      this.reducedMotion() ||
      !this.validRect(sourceRect) ||
      !this.validRect(destinationRect)
    ) {
      dialog?.close();
      this.stopPinchGuard();
      this.selectedCourseId.set(null);
      this.panoramaSource.set('');
      this.changeDetector.detectChanges();
      this.originImage = null;
      this.releaseTransitionScroll();
      this.releaseBackgroundScroll();
      this.modalHistory.close();
      this.finishTransition();
      return;
    }

    const layer = this.createTransitionLayer(true);
    source.style.visibility = 'hidden';
    destination.style.opacity = '0';
    try {
      const panoramic = this.createMovingImage(layer, destination, destinationRect);
      const beginOriginal = this.fitRect(sourceRect.width / sourceRect.height, destinationRect);
      const original = this.createMovingImage(layer, source, beginOriginal);
      original.style.opacity = '0';
      layer.showModal();
      dialog.close();
      this.selectedCourseId.set(null);
      this.changeDetector.detectChanges();
      const endPanorama = this.fitRect(destinationRect.width / destinationRect.height, sourceRect);
      await Promise.all([
        this.animateRect(panoramic, destinationRect, endPanorama, [1, 0, 0], [0, 0.75, 1]),
        this.animateRect(original, beginOriginal, sourceRect, [0, 1, 1], [0, 0.75, 1]),
        layer.animate(
          [{ backgroundColor: 'rgba(0,0,0,.72)' }, { backgroundColor: 'rgba(0,0,0,0)' }],
          { duration: this.transitionDuration, easing: this.transitionEasing, fill: 'forwards' },
        ).finished,
      ]);
    } catch {
      // Restore visibility and state regardless of interruption.
    } finally {
      if (layer.open) layer.close();
      layer.remove();
      source.style.visibility = '';
      destination.style.opacity = '';
      this.originImage = null;
      this.panoramaSource.set('');
      this.stopPinchGuard();
      this.releaseTransitionScroll();
      this.releaseBackgroundScroll();
      this.modalHistory.close();
      this.finishTransition();
    }
  }

  private async playCourseVideo(fromOpeningClick = false): Promise<void> {
    const video = this.activeVideo;
    if (
      !video ||
      this.destroyRef.destroyed ||
      (this.isTransitioning && !fromOpeningClick) ||
      !this.selectedCourseId() ||
      this.videoUnavailable()
    )
      return;
    this.videoPlaybackAllowed = true;
    const request = ++this.videoPlayRequest;
    const isCurrent = () =>
      this.activeVideo === video &&
      request === this.videoPlayRequest &&
      this.videoPlaybackAllowed &&
      !this.destroyRef.destroyed &&
      !this.videoUnavailable();
    // A resume keeps the mute state selected by the policy fallback or visitor.
    if (fromOpeningClick) video.muted = false;
    try {
      await video.play();
    } catch (error: unknown) {
      if (!isCurrent()) return;
      if (
        error instanceof DOMException &&
        error.name === 'AbortError' &&
        this.videoPausedForOpening
      )
        return;
      if (error instanceof DOMException && error.name === 'NotAllowedError') {
        video.muted = true;
        try {
          await video.play();
          return;
        } catch {
          if (!isCurrent()) return;
        }
      }
      // Low-power modes/WebViews may also block muted autoplay. Keep the
      // native poster and controls usable for a manual start.
      this.showCourseVideo();
    }
  }

  private showCourseVideo(): void {
    const video = this.activeVideo;
    if (!video) return;
    if (this.isTransitioning) {
      this.videoControlsPending = true;
      return;
    }
    video.classList.add('course-modal-banner-video--visible');
    video.removeAttribute('aria-hidden');
    video.removeAttribute('inert');
    video.tabIndex = 0;
  }

  private finishCourseVideoOpening(): void {
    if (this.videoPausedForOpening) {
      this.videoPausedForOpening = false;
      void this.playCourseVideo();
    } else if (this.videoControlsPending) {
      this.videoControlsPending = false;
      this.showCourseVideo();
    }
    // A cold play request remains pending until data arrives; do not replace it.
  }

  protected onCourseVideoPlaying(event: Event): void {
    const video = this.activeVideo;
    if (event.currentTarget !== video || !video || !this.videoPlaybackAllowed) return;
    if (this.isTransitioning) {
      this.videoPausedForOpening = true;
      video.pause();
      video.currentTime = 0;
      return;
    }
    this.videoUnavailable.set(false);
    this.showCourseVideo();
  }

  protected onCourseVideoError(event: Event): void {
    if (event.currentTarget !== this.activeVideo || !this.selectedCourseId()) return;
    this.videoUnavailable.set(true);
    this.activeVideo?.classList.remove('course-modal-banner-video--visible');
  }

  private stopCourseVideo(): void {
    this.videoPlaybackAllowed = false;
    this.videoPausedForOpening = false;
    this.videoControlsPending = false;
    ++this.videoPlayRequest;
    const video = this.activeVideo;
    this.activeVideo = undefined;
    this.removeVideoListeners();
    this.removeVideoListeners = () => {};
    if (!video) return;
    video.pause();
    video.removeAttribute('src');
    // Abort outstanding range requests and release the decoder/buffer on close.
    video.load();
    video.remove();
  }

  private navigateModalHistory(courseId: string | null): void {
    if (this.destroyRef.destroyed) return;
    if (this.isTransitioning) {
      this.pendingHistoryNavigation = courseId;
      return;
    }
    if (courseId === null) {
      void this.closeCourse();
    } else if (!this.selectedCourseId()) {
      const index = this.courses.findIndex((course) => course.id === courseId);
      if (index >= 0)
        this.host.nativeElement.querySelectorAll<HTMLButtonElement>('.course-card')[index]?.click();
    }
  }

  private finishTransition(): void {
    this.isTransitioning = false;
    const pending = this.pendingHistoryNavigation;
    this.pendingHistoryNavigation = undefined;
    if (pending !== undefined) queueMicrotask(() => this.navigateModalHistory(pending));
  }

  private reducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private validRect(rect: DOMRect): boolean {
    return rect.width > 0 && rect.height > 0;
  }

  private fitRect(aspect: number, bounds: DOMRect): DOMRect {
    const width = Math.min(bounds.width, bounds.height * aspect);
    const height = width / aspect;
    return new DOMRect(
      bounds.left + (bounds.width - width) / 2,
      bounds.top + (bounds.height - height) / 2,
      width,
      height,
    );
  }

  private animateRect(
    image: HTMLImageElement,
    from: DOMRect,
    to: DOMRect,
    opacity: number[],
    offset: number[],
  ): Promise<Animation> {
    const animation = image.animate(
      [
        {
          transform: this.transformFrame(from.left, from.top, 1),
          opacity: opacity[0],
          offset: offset[0],
        },
        {
          transform: this.transformFrame(
            from.left + (to.left - from.left) * 0.25,
            from.top + (to.top - from.top) * 0.25,
            1 + (to.width / from.width - 1) * 0.25,
          ),
          opacity: opacity[1],
          offset: offset[1],
        },
        {
          transform: this.transformFrame(to.left, to.top, to.width / from.width),
          opacity: opacity[2],
          offset: offset[2],
        },
      ],
      { duration: this.transitionDuration, easing: this.transitionEasing, fill: 'forwards' },
    );
    return animation.finished;
  }

  protected onDialogKeydown(event: KeyboardEvent): void {
    if (event.key === 'Tab')
      (event.currentTarget as HTMLElement).classList.add('course-modal--keyboard');
  }

  protected onDialogPointerDown(event: PointerEvent): void {
    (event.currentTarget as HTMLElement).classList.remove('course-modal--keyboard');
  }

  protected onDialogClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) void this.closeCourse();
  }
  protected onDialogCancel(event: Event): void {
    event.preventDefault();
    void this.closeCourse();
  }

  private createTransitionLayer(withBackdrop: boolean): HTMLDialogElement {
    const layer = document.createElement('dialog');
    layer.setAttribute('aria-hidden', 'true');
    Object.assign(layer.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100dvh',
      maxWidth: 'none',
      maxHeight: 'none',
      margin: '0',
      padding: '0',
      border: '0',
      overflow: 'visible',
      pointerEvents: 'none',
      outline: 'none',
      touchAction: 'pan-x pan-y',
      backgroundColor: withBackdrop ? 'rgba(0, 0, 0, 0.72)' : 'transparent',
      backdropFilter: withBackdrop ? 'blur(8px)' : 'none',
    });
    document.body.append(layer);
    return layer;
  }

  /**
   * Measures the visible image pixels, not the potentially letterboxed <img> box.
   * This keeps the animated clone at the same aspect ratio in both endpoints.
   */
  private getRenderedImageRect(element: HTMLImageElement): DOMRect {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const naturalWidth = element.naturalWidth || Number(element.getAttribute('width')) || box.width;
    const naturalHeight =
      element.naturalHeight || Number(element.getAttribute('height')) || box.height;

    if (
      !box.width ||
      !box.height ||
      !naturalWidth ||
      !naturalHeight ||
      style.objectFit !== 'contain'
    ) {
      return box;
    }

    const fitScale = Math.min(box.width / naturalWidth, box.height / naturalHeight);
    const width = naturalWidth * fitScale;
    const height = naturalHeight * fitScale;

    // Both the card image and modal banner use centered object positioning.
    return new DOMRect(
      box.left + (box.width - width) / 2,
      box.top + (box.height - height) / 2,
      width,
      height,
    );
  }

  private createMovingImage(
    layer: HTMLDialogElement,
    reference: HTMLImageElement,
    rect: DOMRect,
  ): HTMLImageElement {
    const image = document.createElement('img');
    image.src = reference.currentSrc || reference.src;
    image.alt = '';
    image.setAttribute('aria-hidden', 'true');
    const referenceStyle = getComputedStyle(reference);
    Object.assign(image.style, {
      position: 'fixed',
      inset: '0 auto auto 0',
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      objectFit: referenceStyle.objectFit || 'fill',
      objectPosition: referenceStyle.objectPosition || 'center',
      margin: '0',
      padding: '0',
      border: '0',
      pointerEvents: 'none',
      zIndex: '1',
      transformOrigin: 'top left',
      willChange: 'transform',
      borderRadius: '0',
    });
    image.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0)`;
    layer.append(image);
    return image;
  }

  private transformFrame(x: number, y: number, scale: number): string {
    return `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
  }
}
