import { useEffect, useRef, useState } from 'react';
import { skillAxes } from '../data/content';
import type { SkillKey } from '../types';

interface SkillRadarProps { values: Record<SkillKey, number> }

const SIZE = 300;
const CENTER = SIZE / 2;
const RADIUS = 104;

function pointFor(index: number, ratio: number) {
  const angle = (index / skillAxes.length) * Math.PI * 2 - Math.PI / 2;
  return {
    x: CENTER + Math.cos(angle) * RADIUS * ratio,
    y: CENTER + Math.sin(angle) * RADIUS * ratio,
  };
}

const toPolygon = (ratios: number[]) => ratios.map((ratio, index) => {
  const p = pointFor(index, ratio);
  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
}).join(' ');

/** 六维能力雷达：随任务完成度实时插值动画。 */
export function SkillRadar({ values }: SkillRadarProps) {
  const target = skillAxes.map((axis) => Math.max(0.04, Math.min(1, values[axis.key] ?? 0)));
  const targetRef = useRef(target);
  targetRef.current = target;
  const [ratios, setRatios] = useState<number[]>(() => target.map(() => 0.04));
  const ratiosRef = useRef(ratios);
  ratiosRef.current = ratios;

  useEffect(() => {
    let frame = 0;
    let alive = true;
    const step = () => {
      if (!alive) return;
      const next = ratiosRef.current.map((value, index) => value + (targetRef.current[index] - value) * 0.14);
      const settled = next.every((value, index) => Math.abs(value - targetRef.current[index]) < 0.002);
      ratiosRef.current = settled ? [...targetRef.current] : next;
      setRatios(ratiosRef.current);
      if (!settled) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => { alive = false; cancelAnimationFrame(frame); };
  }, [values]);

  const average = Math.round((target.reduce((sum, value) => sum + value, 0) / target.length) * 100);

  return (
    <div className="skill-radar">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`能力雷达图，综合完成度 ${average}%`}>
        <defs>
          <radialGradient id="radar-fill" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(0,229,255,.55)" />
            <stop offset="70%" stopColor="rgba(255,46,136,.28)" />
            <stop offset="100%" stopColor="rgba(139,92,246,.12)" />
          </radialGradient>
          <filter id="radar-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((ring) => (
          <polygon key={ring} className="radar-ring" points={toPolygon(skillAxes.map(() => ring))} />
        ))}
        {skillAxes.map((axis, index) => {
          const outer = pointFor(index, 1);
          return <line key={axis.key} className="radar-axis" x1={CENTER} y1={CENTER} x2={outer.x} y2={outer.y} />;
        })}

        <polygon className="radar-area" points={toPolygon(ratios)} filter="url(#radar-glow)" />
        <polygon className="radar-outline" points={toPolygon(ratios)} />

        {ratios.map((ratio, index) => {
          const p = pointFor(index, ratio);
          return <circle key={skillAxes[index].key} className="radar-dot" cx={p.x} cy={p.y} r={3.4} />;
        })}

        {skillAxes.map((axis, index) => {
          const p = pointFor(index, 1.26);
          const anchor = Math.abs(p.x - CENTER) < 12 ? 'middle' : p.x > CENTER ? 'start' : 'end';
          return (
            <g key={axis.key}>
              <text className="radar-label" x={p.x} y={p.y - 2} textAnchor={anchor}>{axis.label}</text>
              <text className="radar-value" x={p.x} y={p.y + 12} textAnchor={anchor}>{Math.round(target[index] * 100)}</text>
            </g>
          );
        })}
        <text className="radar-center" x={CENTER} y={CENTER + 5} textAnchor="middle">{average}%</text>
      </svg>
      <ul className="radar-legend">
        {skillAxes.map((axis, index) => (
          <li key={axis.key}>
            <span className="radar-legend-code">{axis.short}</span>
            <span className="radar-legend-hint">{axis.hint}</span>
            <span className="radar-legend-bar"><i style={{ width: `${Math.round(target[index] * 100)}%` }} /></span>
          </li>
        ))}
      </ul>
    </div>
  );
}