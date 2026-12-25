const getNavOffset = () => {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(
    "--nav-height"
  );
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed + 16 : 0;
};

let cancelActiveScroll: (() => void) | undefined;

const smoothScrollToId = (id: string) => {
  cancelActiveScroll?.();
  const target = document.getElementById(id);
  if (!target) {
    return;
  }

  const startY = window.scrollY;
  const targetY = Math.max(0, target.getBoundingClientRect().top + startY - getNavOffset());
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo({ top: targetY, behavior: "instant" });
    return;
  }

  // Keep the existing eased motion, but cap long section jumps at 420 ms.
  const distance = targetY - startY;
  const duration = Math.min(420, Math.max(180, Math.abs(distance) * 0.25));
  const startedAt = performance.now();
  let frameId = 0;
  const cancel = () => {
    cancelAnimationFrame(frameId);
    window.removeEventListener("wheel", cancel);
    window.removeEventListener("touchstart", cancel);
    window.removeEventListener("keydown", cancel);
    window.removeEventListener("pointerdown", cancel);
    cancelActiveScroll = undefined;
  };
  cancelActiveScroll = cancel;
  window.addEventListener("wheel", cancel, { passive: true });
  window.addEventListener("touchstart", cancel, { passive: true });
  window.addEventListener("keydown", cancel);
  window.addEventListener("pointerdown", cancel, { passive: true });

  const step = (now: number) => {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    window.scrollTo({ top: startY + distance * eased, behavior: "instant" });
    if (progress < 1) {
      frameId = requestAnimationFrame(step);
    } else {
      // Lazy sections can acquire their final height during the animation.
      window.scrollTo({
        top: Math.max(0, target.getBoundingClientRect().top + window.scrollY - getNavOffset()),
        behavior: "instant",
      });
      cancel();
    }
  };
  frameId = requestAnimationFrame(step);
};

export default smoothScrollToId;
