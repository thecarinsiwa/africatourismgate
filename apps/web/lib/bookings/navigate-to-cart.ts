/**
 * Soft App Router navigation (`router.push`) is unreliable on some mobile
 * browsers (notably Samsung Internet on Galaxy S9). Prefer a hard navigation
 * on touch / small viewports; keep soft nav on desktop pointers.
 */
export function shouldUseHardBookingNavigation(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.matchMedia('(hover: none), (max-width: 1023px)').matches;
  } catch {
    return true;
  }
}

export function navigateToBookingCart(
  href: string,
  router: { push: (href: string) => void },
): void {
  if (shouldUseHardBookingNavigation()) {
    window.location.assign(href);
    return;
  }
  router.push(href);
}
