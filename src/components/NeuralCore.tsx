import { useEffect, useRef, useState } from 'react';
import { clamp, icosahedron, octahedron, prefersReducedMotion, project, ring, rotate, sizeCanvas } from '../lib/engine3d';
import type { Vec3 } from '../lib/engine3d';

export interface CoreNode { id: string; label: string; hue: number }

const NODES: CoreNode[] = [
  { id: 'llm', label: 'LLM', hue: 186 },
  { id: 'rag', label: 'RAG', hue: 320 },
  { id: 'agent', label: 'AGENT', hue: 84 },
  { id: 'mcp', label: 'MCP', hue: 38 },
  { id: 'prompt', label: 'PROMPT', hue: 265 },
  { id: 'workflow', label: 'FLOW', hue: 186 },
];

interface NeuralCoreProps { onNodeSelect?: (termId: string) => void }

/** Hero 中的可拖拽 3D 神经核心：线框多面体 + 环绕技能节点，点击节点打开对应术语。 */
export function NeuralCore({ onNodeSelect }: NeuralCoreProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selectRef = useRef(onNodeSelect);
  selectRef.current = onNodeSelect;
  const [hint, setHint] = useState('拖拽旋转 · 点击节点查看术语');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const ctx = context;
    const surface = canvas;

    const reduced = prefersReducedMotion();
    const shell = icosahedron(1);
    const inner = octahedron(0.52);
    const rings = [ring(1.42, 64, 0.32, 0), ring(1.62, 64, -0.9, 1.1), ring(1.24, 64, 1.45, 2.2)];

    let frame = 0;
    let running = true;
    let width = 0;
    let height = 0;
    let ratio = 1;
    let yaw = 0.5;
    let pitch = -0.32;
    let velocityYaw = 0.0032;
    let velocityPitch = 0;
    let dragging = false;
    let moved = 0;
    let last = { x: 0, y: 0 };
    let hovered = -1;
    let pointerInside = false;
    const pointerPos = { x: -999, y: -999 };
    let nodeScreen: { x: number; y: number; depth: number }[] = [];

    const resize = () => {
      const size = sizeCanvas(canvas, 2);
      width = size.width;
      height = size.height;
      ratio = size.ratio;
    };

    const toLocal = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    const onDown = (event: PointerEvent) => {
      dragging = true;
      moved = 0;
      last = toLocal(event);
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add('is-grabbing');
    };

    const onMove = (event: PointerEvent) => {
      const pos = toLocal(event);
      pointerPos.x = pos.x;
      pointerPos.y = pos.y;
      pointerInside = true;
      if (!dragging) return;
      const dx = pos.x - last.x;
      const dy = pos.y - last.y;
      moved += Math.abs(dx) + Math.abs(dy);
      yaw += dx * 0.007;
      pitch = clamp(pitch + dy * 0.006, -1.2, 1.2);
      velocityYaw = dx * 0.0016;
      velocityPitch = dy * 0.0012;
      last = pos;
    };

    const onUp = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      canvas.classList.remove('is-grabbing');
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      if (moved < 6 && hovered >= 0) selectRef.current?.(NODES[hovered].id);
    };

    const onLeave = () => { pointerInside = false; pointerPos.x = -999; pointerPos.y = -999; };

    function drawMesh(vertices: Vec3[], edges: [number, number][], cx: number, cy: number, focal: number, distance: number, hue: number, baseAlpha: number, lineWidth: number) {
      const projected = vertices.map((v) => project(v, cx, cy, focal, distance));
      for (const [a, b] of edges) {
        const pa = projected[a];
        const pb = projected[b];
        const depth = (pa.depth + pb.depth) / 2;
        const fade = clamp(1 - (depth - (distance - 1.7)) / 3.4, 0.12, 1);
        ctx.strokeStyle = `hsla(${hue}, 100%, ${52 + fade * 22}%, ${baseAlpha * fade})`;
        ctx.lineWidth = lineWidth * (0.5 + fade * 0.9);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }
      return projected;
    }

    function draw(time: number) {
      if (!running) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (!dragging) {
        yaw += velocityYaw;
        pitch += velocityPitch;
        velocityYaw += (0.0032 - velocityYaw) * 0.02;
        velocityPitch *= 0.94;
        pitch = clamp(pitch, -1.15, 1.15);
      }

      const cx = width / 2;
      const cy = height / 2;
      const unit = Math.min(width, height) * 0.24;
      const focal = unit * 4.2;
      const distance = 4.6;
      const pulse = 1 + Math.sin(time / 900) * 0.028;

      ctx.lineCap = 'round';
      ctx.shadowBlur = 12;

      // 外层轨道环
      rings.forEach((points, index) => {
        const hue = [186, 320, 265][index];
        const spun = points.map((p) => rotate(p, pitch, yaw + time / (5200 + index * 1800)));
        const projected = spun.map((p) => project(p, cx, cy, focal, distance));
        ctx.shadowColor = `hsla(${hue}, 100%, 60%, .5)`;
        for (let i = 0; i < projected.length; i += 1) {
          const a = projected[i];
          const b = projected[(i + 1) % projected.length];
          const fade = clamp(1 - (a.depth - 2.9) / 3.4, 0.05, 1);
          ctx.strokeStyle = `hsla(${hue}, 100%, 62%, ${0.3 * fade})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      });

      // 外壳
      const shellVertices = shell.vertices.map((v) => rotate({ x: v.x * pulse, y: v.y * pulse, z: v.z * pulse }, pitch, yaw));
      ctx.shadowColor = 'hsla(186, 100%, 60%, .75)';
      const shellProjected = drawMesh(shellVertices, shell.edges, cx, cy, focal, distance, 186, 0.62, 1.25);

      // 内核（反向旋转）
      const innerVertices = inner.vertices.map((v) => rotate(v, -pitch * 1.4, -yaw * 1.9 + time / 2600));
      ctx.shadowColor = 'hsla(320, 100%, 62%, .8)';
      const innerProjected = drawMesh(innerVertices, inner.edges, cx, cy, focal, distance, 320, 0.78, 1.6);

      // 内核到外壳的能量线
      ctx.shadowBlur = 6;
      innerProjected.forEach((p, i) => {
        const target = shellProjected[(i * 2) % shellProjected.length];
        ctx.strokeStyle = 'hsla(265, 100%, 70%, .18)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(target.x, target.y);
        ctx.stroke();
      });

      // 顶点光点
      ctx.shadowBlur = 14;
      shellProjected.forEach((p) => {
        const fade = clamp(1 - (p.depth - 2.9) / 3.4, 0.15, 1);
        ctx.fillStyle = `hsla(186, 100%, 78%, ${0.75 * fade})`;
        ctx.shadowColor = 'hsla(186, 100%, 60%, .9)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8 * fade + 0.6, 0, Math.PI * 2);
        ctx.fill();
      });

      // 环绕技能节点
      nodeScreen = [];
      let nextHovered = -1;
      let bestDistance = 26;
      NODES.forEach((_node, index) => {
        const angle = (index / NODES.length) * Math.PI * 2 + time / 4200;
        const radius = 1.92;
        const base: Vec3 = { x: Math.cos(angle) * radius, y: Math.sin(angle * 1.6) * 0.55, z: Math.sin(angle) * radius };
        const spun = rotate(base, pitch * 0.65, yaw);
        const p = project(spun, cx, cy, focal, distance);
        nodeScreen.push({ x: p.x, y: p.y, depth: p.depth });
        if (pointerInside) {
          const d = Math.hypot(pointerPos.x - p.x, pointerPos.y - p.y);
          if (d < bestDistance) { bestDistance = d; nextHovered = index; }
        }
      });
      hovered = nextHovered;

      NODES.forEach((node, index) => {
        const p = nodeScreen[index];
        const fade = clamp(1 - (p.depth - 2.6) / 4, 0.2, 1);
        const active = index === hovered;
        const size = (active ? 7 : 4.4) * fade + 1.4;
        ctx.shadowBlur = active ? 22 : 12;
        ctx.shadowColor = `hsla(${node.hue}, 100%, 62%, .95)`;
        ctx.fillStyle = `hsla(${node.hue}, 100%, ${active ? 82 : 68}%, ${0.5 + fade * 0.5})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
        ctx.fill();

        if (active) {
          ctx.strokeStyle = `hsla(${node.hue}, 100%, 75%, .85)`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, size + 7 + Math.sin(time / 200) * 1.6, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.shadowBlur = 0;
        ctx.font = `${active ? 600 : 400} ${active ? 13 : 11}px "Share Tech Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = `hsla(${node.hue}, 100%, ${active ? 85 : 72}%, ${0.3 + fade * 0.65})`;
        ctx.fillText(node.label, p.x, p.y - size - 8);
      });

      ctx.shadowBlur = 0;
      surface.style.cursor = hovered >= 0 ? 'pointer' : dragging ? 'grabbing' : 'grab';
      frame = requestAnimationFrame(draw);
    }

    resize();
    if (reduced) { velocityYaw = 0; }
    frame = requestAnimationFrame(draw);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', onLeave);

    const onVisibility = () => {
      running = !document.hidden;
      if (running) frame = requestAnimationFrame(draw);
    };
    document.addEventListener('visibilitychange', onVisibility);

    const hintTimer = window.setTimeout(() => setHint('6 个核心概念在轨运行'), 4200);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.clearTimeout(hintTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div className="neural-core">
      <div className="neural-core-frame" aria-hidden="true">
        <span className="hud-corner tl" /><span className="hud-corner tr" />
        <span className="hud-corner bl" /><span className="hud-corner br" />
      </div>
      <canvas
        ref={canvasRef}
        className="neural-core-canvas"
        role="img"
        aria-label="AI 知识核心 3D 模型，可拖拽旋转，包含 LLM、RAG、AGENT、MCP、PROMPT、FLOW 六个概念节点"
      />
      <div className="neural-core-hud">
        <span className="hud-tag">KNOWLEDGE CORE / v2.0</span>
        <span className="hud-hint">{hint}</span>
      </div>
      <div className="neural-core-legend">
        {NODES.map((node) => (
          <button key={node.id} type="button" onClick={() => onNodeSelect?.(node.id)} style={{ '--node-hue': node.hue } as React.CSSProperties}>
            <i />{node.label}
          </button>
        ))}
      </div>
    </div>
  );
}