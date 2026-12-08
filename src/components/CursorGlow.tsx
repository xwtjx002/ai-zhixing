import { useEffect, useRef } from 'react';

/** 跟随指针的霓虹光晕与十字准星，仅在精确指针设备上启用。 */
export function CursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(hover: none)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const glow = glowRef.current;
    const ring = ringRef.current;
    if (!glow || !ring) return;

    let frame = 0;
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let rx = x;
    let ry = y;
    let visible = false;

    const render = () => {
      rx += (x - rx) * 0.18;
      ry += (y - ry) * 0.18;
      glow.style.transform = `translate3d(${x - 220}px, ${y - 220}px, 0)`;
      ring.style.transform = `translate3d(${rx - 16}px, ${ry - 16}px, 0)`;
      frame = Math.abs(x - rx) > 0.4 || Math.abs(y - ry) > 0.4 ? requestAnimationFrame(render) : 0;
    };

    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      if (!visible) {
        visible = true;
        glow.classList.add('on');
        ring.classList.add('on');
      }
      const interactive = (event.target as HTMLElement | null)?.closest?.('a, button, input, [data-tilt]');
      ring.classList.toggle('locked', Boolean(interactive));
      if (!frame) frame = requestAnimationFrame(render);
    };

    const onLeave = () => {
      visible = false;
      glow.classList.remove('on');
      ring.classList.remove('on');
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <>
      <div className="cursor-glow" ref={glowRef} aria-hidden="true" />
      <div className="cursor-ring" ref={ringRef} aria-hidden="true"><i /><i /></div>
    </>
  );
}