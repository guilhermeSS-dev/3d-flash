import { TestBed } from '@angular/core/testing';
import { CoursePreviewSection } from './course-preview-section';
import { siteAssets } from '../../../../core/config/assets.config';

describe('Course banner modal', () => {
  const prototype = HTMLDialogElement.prototype;
  let showDescriptor: PropertyDescriptor | undefined;
  let closeDescriptor: PropertyDescriptor | undefined;

  beforeEach(() => {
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
    if (showDescriptor) Object.defineProperty(prototype, 'showModal', showDescriptor);
    else Reflect.deleteProperty(prototype, 'showModal');
    if (closeDescriptor) Object.defineProperty(prototype, 'close', closeDescriptor);
    else Reflect.deleteProperty(prototype, 'close');
    vi.unstubAllGlobals();
  });

  it.each([
    [0, siteAssets.courses.beginner],
    [1, siteAssets.courses.modeling],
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
      card.click();
      await fixture.whenStable();
      const dialog = root.querySelector<HTMLDialogElement>('dialog')!;
      expect(dialog.open).toBe(true);
      expect(dialog.querySelector('.course-modal-banner-image')?.getAttribute('src')).toBe(image);
      expect(dialog.querySelectorAll('.module-trigger')).toHaveLength(4);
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
          expect(button.tagName).toBe('BUTTON');
          expect((button as HTMLButtonElement).disabled).toBe(true);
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
    root.querySelector<HTMLButtonElement>('.course-card')!.click();
    await fixture.whenStable();
    const dialog = root.querySelector<HTMLDialogElement>('dialog')!;
    const close = dialog.querySelector<HTMLButtonElement>('.course-modal-close')!;
    const module = dialog.querySelector<HTMLButtonElement>('.module-trigger')!;
    for (const control of [close, module]) {
      control.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }),
      );
      expect(dialog.classList.contains('course-modal--keyboard')).toBe(true);
      control.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      expect(dialog.classList.contains('course-modal--keyboard')).toBe(false);
    }
    module.click();
    await fixture.whenStable();
    expect(module.getAttribute('aria-expanded')).toBe('true');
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
