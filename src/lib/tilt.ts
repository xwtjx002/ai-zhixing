/**
 * 全站 3D 倾斜交互：事件委托，任何带 data-tilt 的元素自动获得透视倾斜与全息高光。
 * 无需为每张卡片单独绑定监听，动态新增的卡片同样生效。
 */
export function initTilt() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  if (window.matchMedia('(hover: none)').matches) return () => {};

  let current: HTMLElement | null = null;
  let pending: { element: HTMLElement; x: number; y: number } | null = null;
  let frame = 0;

  const reset = (element: HTMLElement) => {
    element.style.setProperty('--tilt-x', '0');
    element.style.setProperty('--tilt-y', '0');
    element.style.setProperty('--tilt-lift', '0px');
    element.style.setProperty('--glare-o', '0');
    element.classList.remove('tilt-active');
  };

  const apply = () => {
    frame = 0;
    if (!pending) return;
    const { element, x, y } = pending;
    const strength = Number(element.dataset.tilt) || 8;
    element.style.setProperty('--tilt-x', x.toFixed(3));
    element.style.setProperty('--tilt-y', y.toFixed(3));
    element.style.setProperty('--tilt-lift', '6px');
    element.style.setProperty('--tilt-strength', `${strength}`);
    element.style.setProperty('--glare-x', `${(x + 0.5) * 100}%`);
    element.style.setProperty('--glare-y', `${(y + 0.5) * 100}%`);
    element.style.setProperty('--glare-o', '1');
    element.classList.add('tilt-active');
  };

  const onMove = (event: PointerEvent) => {
    const target = event.target as HTMLElement | null;
    const element = target?.closest?.('[data-tilt]') as HTMLElement | null;
    if (element !== current) {
      if (current) reset(current);
      current = element;
    }
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pending = {
      element,
      x: (event.clientX - rect.left) / rect.width - 0.5,
      y: (event.clientY - rect.top) / rect.height - 0.5,
    };
    if (!frame) frame = requestAnimationFrame(apply);
  };

  const onLeave = () => {
    if (current) reset(current);
    current = null;
    pending = null;
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onMove, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);
  window.addEventListener('scroll', onLeave, { passive: true });

  return () => {
    onLeave();
    cancelAnimationFrame(frame);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onMove);
    document.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
    window.removeEventListener('scroll', onLeave);
  };
}