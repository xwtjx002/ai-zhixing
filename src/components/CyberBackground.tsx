import { useEffect, useRef } from 'react';
import { clamp, prefersReducedMotion, sizeCanvas } from '../lib/engine3d';

interface Particle { x: number; y: number; z: number; speed: number; hue: number }
interface Stream { x: number; y: number; length: number; speed: number; hue: number }

const PARTICLE_COUNT = 150;
const STREAM_COUNT = 14;

/** 全屏赛博背景：透视网格地平线 + 景深粒子 + 数据流。零依赖，纯 Canvas 投影。 */
export function CyberBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d', { alpha: true });
    if (!context) return;
    const ctx = context;

    const reduced = prefersReducedMotion();
    let frame = 0;
    let running = true;
    let width = 0;
    let height = 0;
    let ratio = 1;
    let gridOffset = 0;
    let scrollVelocity = 0;
    let lastScroll = window.scrollY;
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    const particles: Particle[] = Array.from({ length: PARTICLE_COUNT }, () => ({
      x: (Math.random() - 0.5) * 2600,
      y: (Math.random() - 0.5) * 1600,
      z: Math.random() * 1800 + 60,
      speed: Math.random() * 1.6 + 0.35,
      hue: Math.random() > 0.72 ? 320 : 186,
    }));

    const streams: Stream[] = Array.from({ length: STREAM_COUNT }, () => ({
      x: Math.random(),
      y: Math.random() * -1,
      length: Math.random() * 0.18 + 0.06,
      speed: Math.random() * 0.0022 + 0.0007,
      hue: Math.random() > 0.6 ? 320 : 186,
    }));

    const resize = () => {
      const size = sizeCanvas(canvas, 1.75);
      width = size.width;
      height = size.height;
      ratio = size.ratio;
    };

    const onPointer = (event: PointerEvent) => {
      pointer.tx = event.clientX / window.innerWidth;
      pointer.ty = event.clientY / window.innerHeight;
    };

    const onScroll = () => {
      const current = window.scrollY;
      scrollVelocity = clamp((current - lastScroll) * 0.06, -6, 6);
      lastScroll = current;
    };

    const onVisibility = () => {
      running = !document.hidden;
      if (running) { frame = requestAnimationFrame(draw); }
    };

    function drawGrid(time: number) {
      const horizon = height * 0.58 + (pointer.y - 0.5) * 40;
      const vanishX = width * (0.5 + (pointer.x - 0.5) * 0.14);
      const focal = height * 0.9;
      const camHeight = 190;

      ctx.lineWidth = 1;
      for (let i = 1; i <= 26; i += 1) {
        const z = i * 78 - (gridOffset % 78);
        if (z <= 12) continue;
        const y = horizon + (camHeight * focal) / z / 6;
        if (y > height + 40) continue;
        const fade = clamp(1 - z / 2100, 0, 1);
        ctx.strokeStyle = `hsla(186, 100%, 60%, ${0.16 * fade})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      for (let i = -16; i <= 16; i += 1) {
        const worldX = i * 150;
        const nearZ = 60;
        const farZ = 2000;
        const x1 = vanishX + (worldX * focal) / nearZ / 6;
        const y1 = horizon + (camHeight * focal) / nearZ / 6;
        const x2 = vanishX + (worldX * focal) / farZ / 6;
        const y2 = horizon + (camHeight * focal) / farZ / 6;
        const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
        gradient.addColorStop(0, 'hsla(186, 100%, 60%, 0.15)');
        gradient.addColorStop(1, 'hsla(280, 100%, 65%, 0)');
        ctx.strokeStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(x1, Math.min(y1, height + 60));
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      const glow = ctx.createLinearGradient(0, horizon - 90, 0, horizon + 30);
      glow.addColorStop(0, 'hsla(320, 100%, 60%, 0)');
      glow.addColorStop(0.72, `hsla(320, 100%, 62%, ${0.07 + Math.sin(time / 1400) * 0.02})`);
      glow.addColorStop(1, 'hsla(186, 100%, 60%, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, horizon - 90, width, 120);
    }

    function drawParticles() {
      const cx = width * (0.5 + (pointer.x - 0.5) * 0.05);
      const cy = height * (0.42 + (pointer.y - 0.5) * 0.05);
      for (const p of particles) {
        const scale = 620 / p.z;
        const x = cx + p.x * scale;
        const y = cy + p.y * scale;
        if (x < -60 || x > width + 60 || y < -60 || y > height + 60) continue;
        const alpha = clamp((1 - p.z / 1900) * 0.55, 0, 0.55);
        const radius = clamp(scale * 1.6, 0.4, 2.4);
        ctx.fillStyle = `hsla(${p.hue}, 100%, ${p.hue > 200 ? 68 : 62}%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawStreams() {
      for (const s of streams) {
        const x = s.x * width;
        const top = s.y * height;
        const len = s.length * height;
        const gradient = ctx.createLinearGradient(x, top, x, top + len);
        gradient.addColorStop(0, `hsla(${s.hue}, 100%, 65%, 0)`);
        gradient.addColorStop(0.85, `hsla(${s.hue}, 100%, 68%, 0.22)`);
        gradient.addColorStop(1, `hsla(${s.hue}, 100%, 82%, 0.5)`);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, top + len);
        ctx.stroke();
      }
    }

    function draw(time: number) {
      if (!running) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);

      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;
      scrollVelocity *= 0.92;
      gridOffset += 0.55 + scrollVelocity;

      drawGrid(time);
      drawParticles();
      drawStreams();

      if (!reduced) {
        for (const p of particles) {
          p.z -= p.speed + Math.abs(scrollVelocity) * 0.5;
          if (p.z < 40) {
            p.z = 1850;
            p.x = (Math.random() - 0.5) * 2600;
            p.y = (Math.random() - 0.5) * 1600;
          }
        }
        for (const s of streams) {
          s.y += s.speed;
          if (s.y > 1.1) { s.y = -0.3; s.x = Math.random(); }
        }
      }

      frame = requestAnimationFrame(draw);
    }

    resize();
    frame = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div className="cyber-bg" aria-hidden="true">
      <canvas ref={canvasRef} className="cyber-bg-canvas" />
      <div className="cyber-bg-scanlines" />
      <div className="cyber-bg-noise" />
      <div className="cyber-bg-vignette" />
    </div>
  );
}