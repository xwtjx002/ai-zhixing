export type Vec3 = { x: number; y: number; z: number };
export type Edge = [number, number];
export interface Mesh { vertices: Vec3[]; edges: Edge[] }
export interface Projected { x: number; y: number; depth: number; scale: number }

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function rotate(point: Vec3, pitch: number, yaw: number, roll = 0): Vec3 {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = point.x * cosY - point.z * sinY;
  const z1 = point.x * sinY + point.z * cosY;

  const cosX = Math.cos(pitch);
  const sinX = Math.sin(pitch);
  const y2 = point.y * cosX - z1 * sinX;
  const z2 = point.y * sinX + z1 * cosX;

  if (roll === 0) return { x: x1, y: y2, z: z2 };
  const cosZ = Math.cos(roll);
  const sinZ = Math.sin(roll);
  return { x: x1 * cosZ - y2 * sinZ, y: x1 * sinZ + y2 * cosZ, z: z2 };
}

export function project(point: Vec3, cx: number, cy: number, focal: number, distance: number): Projected {
  const depth = point.z + distance;
  const scale = focal / Math.max(depth, 0.001);
  return { x: cx + point.x * scale, y: cy + point.y * scale, depth, scale };
}

export function icosahedron(radius: number): Mesh {
  const t = (1 + Math.sqrt(5)) / 2;
  const raw: Vec3[] = [
    { x: -1, y: t, z: 0 }, { x: 1, y: t, z: 0 }, { x: -1, y: -t, z: 0 }, { x: 1, y: -t, z: 0 },
    { x: 0, y: -1, z: t }, { x: 0, y: 1, z: t }, { x: 0, y: -1, z: -t }, { x: 0, y: 1, z: -t },
    { x: t, y: 0, z: -1 }, { x: t, y: 0, z: 1 }, { x: -t, y: 0, z: -1 }, { x: -t, y: 0, z: 1 },
  ];
  const norm = Math.hypot(1, t);
  const vertices = raw.map((v) => ({ x: (v.x / norm) * radius, y: (v.y / norm) * radius, z: (v.z / norm) * radius }));
  const edges: Edge[] = [];
  const target = (2 / norm) * radius;
  for (let i = 0; i < vertices.length; i += 1) {
    for (let j = i + 1; j < vertices.length; j += 1) {
      const d = Math.hypot(vertices[i].x - vertices[j].x, vertices[i].y - vertices[j].y, vertices[i].z - vertices[j].z);
      if (Math.abs(d - target) < radius * 0.02) edges.push([i, j]);
    }
  }
  return { vertices, edges };
}

export function octahedron(radius: number): Mesh {
  const vertices: Vec3[] = [
    { x: radius, y: 0, z: 0 }, { x: -radius, y: 0, z: 0 },
    { x: 0, y: radius, z: 0 }, { x: 0, y: -radius, z: 0 },
    { x: 0, y: 0, z: radius }, { x: 0, y: 0, z: -radius },
  ];
  const edges: Edge[] = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]];
  return { vertices, edges };
}

export function ring(radius: number, segments: number, tilt: number, phase: number): Vec3[] {
  const points: Vec3[] = [];
  for (let i = 0; i < segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2 + phase;
    const base = { x: Math.cos(angle) * radius, y: 0, z: Math.sin(angle) * radius };
    points.push(rotate(base, tilt, 0));
  }
  return points;
}

export function sizeCanvas(canvas: HTMLCanvasElement, maxRatio = 2) {
  const ratio = Math.min(window.devicePixelRatio || 1, maxRatio);
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width * ratio));
  const height = Math.max(1, Math.round(rect.height * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return { width: rect.width, height: rect.height, ratio };
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;