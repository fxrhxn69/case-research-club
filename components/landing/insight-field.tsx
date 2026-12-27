"use client";
// Behaviour adapted from React Bits "Waves" (reactbits.dev): lines that spring away from the pointer. Rebuilt in 2D for the brand pattern.
import { useEffect, useRef } from "react";
import s from "./insight-field.module.css";

type Point = [number, number];
type Curve = [Point, Point, Point];
type Shape = { upper: Curve; lower: Curve };
type Shapes = { wide: Shape; narrow: Shape };

// Percentages of the box. The white band between the two curves is the insight, and on wide screens it holds the text.
const crossing: Shapes = {
  wide: { upper: [[46, 0], [82, 4], [100, 72]], lower: [[0, 70], [32, 70], [56, 100]] },
  narrow: { upper: [[8, 0], [60, 7], [100, 89]], lower: [[0, 17], [50, 17], [81, 100]] },
};
// Only the field above the curve, for use directly over the footer, which has its own stripe.
const none: Curve = [[0, 102], [30, 102], [60, 102]];
const single: Shapes = {
  wide: { upper: [[40, 0], [80, 6], [100, 100]], lower: none },
  narrow: { upper: [[0, 0], [62, 6], [100, 100]], lower: none },
};

const STEP = 14; // matches the CSS stripes that show before the script runs
const LINE = 11;
const ROW = 12;

const band = ({ upper: [a, b, c], lower: [d, e, f] }: Shape) =>
  `M-1 -1L${a[0]} -1L${a}Q${b} ${c}L101 ${c[1]}L101 101L${f[0]} 101L${f}Q${e} ${d}L-1 ${d[1]}Z`;

export function InsightField({ children, className = "", tail = true }: { children: React.ReactNode; className?: string; tail?: boolean }) {
  const { wide, narrow } = tail ? crossing : single;
  const root = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current, canvas = canvasRef.current, ctx = canvas?.getContext("2d");
    if (!el || !canvas || !ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const isWide = matchMedia("(min-width: 1000px)");

    let w = 0, h = 0, n = 0, rows = 0, raf = 0, last = 0, visible = false, played = false;
    let side = new Float32Array(0), speed = new Float32Array(0), xs = new Float32Array(0);
    let ghost = -1; // seconds into the opening pass, -1 when not running
    let ripple: { x: number; y: number; t: number } | null = null;
    const p = { x: 0, y: 0, tx: 0, ty: 0, on: 0, target: 0 };

    const resize = () => {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      if (!r.width) return;
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      n = Math.ceil(w / STEP) + 1; rows = Math.ceil(h / ROW) + 1;
      side = new Float32Array(n).map((_, i) => (i * STEP < p.x ? -1 : 1));
      speed = new Float32Array(n); xs = new Float32Array(n * rows);
      if (!reduced.matches) draw();
    };

    const draw = () => {
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < n; i++) {
        const x = i * STEP + LINE / 2, d = x - p.x;
        const push = side[i] * 58 * p.on * Math.exp(-((d / 125) ** 2));
        for (let j = 0; j < rows; j++) {
          const y = j * ROW;
          let v = x + push * Math.exp(-(((y - p.y) / 165) ** 2));
          if (ripple) {
            const rx = x - ripple.x, dist = Math.hypot(rx, y - ripple.y) || 1;
            v += (rx / dist) * 22 * Math.exp(-(((dist - ripple.t * 620) / 60) ** 2)) * Math.max(0, 1 - ripple.t / 1.6);
          }
          xs[i * rows + j] = v;
        }
      }
      // Each line narrows as its neighbours crowd it, so the white gaps never close up.
      const half = (i: number, j: number) => {
        const x = xs[i * rows + j];
        const left = i ? x - xs[(i - 1) * rows + j] : STEP, right = i < n - 1 ? xs[(i + 1) * rows + j] - x : STEP;
        return Math.max(1, Math.min(STEP, left, right) * (LINE / STEP)) / 2;
      };
      ctx.fillStyle = "#d72638"; ctx.beginPath();
      for (let i = 0; i < n; i++) {
        ctx.moveTo(xs[i * rows] - half(i, 0), 0);
        for (let j = 1; j < rows; j++) ctx.lineTo(xs[i * rows + j] - half(i, j), j * ROW);
        for (let j = rows - 1; j >= 0; j--) ctx.lineTo(xs[i * rows + j] + half(i, j), j * ROW);
        ctx.closePath();
      }
      ctx.fill();

      // The curve leans a little towards the pointer.
      const { upper: [a, b, c], lower: [d, e, f] } = isWide.matches ? wide : narrow;
      const X = (v: number) => (v / 100) * w, Y = (v: number) => (v / 100) * h;
      const lx = (p.x / w - 0.5) * 34 * p.on, ly = (p.y / h - 0.5) * 34 * p.on;
      ctx.fillStyle = "#fff"; ctx.beginPath();
      ctx.moveTo(-2, -2); ctx.lineTo(X(a[0]), -2); ctx.lineTo(X(a[0]), Y(a[1]));
      ctx.quadraticCurveTo(X(b[0]) + lx, Y(b[1]) + ly, X(c[0]), Y(c[1]));
      ctx.lineTo(w + 2, Y(c[1])); ctx.lineTo(w + 2, h + 2); ctx.lineTo(X(f[0]), h + 2); ctx.lineTo(X(f[0]), Y(f[1]));
      ctx.quadraticCurveTo(X(e[0]) + lx, Y(e[1]) + ly, X(d[0]), Y(d[1]));
      ctx.lineTo(-2, Y(d[1])); ctx.fill();
    };

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
      if (ghost >= 0) {
        ghost += dt;
        const t = Math.min(ghost / 3.2, 1), e = t * t * (3 - 2 * t);
        p.tx = w * (1.04 - e); p.ty = h * (isWide.matches ? 0.22 + 0.68 * e : 0.25 + 0.5 * e);
        p.target = t < 0.88 ? 1 : 0;
        if (t === 1) ghost = -1;
      }
      const ease = 1 - Math.exp(-dt * 14);
      p.x += (p.tx - p.x) * ease; p.y += (p.ty - p.y) * ease;
      p.on += (p.target - p.on) * (1 - Math.exp(-dt * (p.target ? 9 : 4)));
      let energy = Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) + Math.abs(p.target - p.on) * 50;
      // Every line is a spring that wants to sit on its own side of the pointer.
      for (let i = 0; i < n; i++) {
        const goal = i * STEP + LINE / 2 < p.x ? -1 : 1;
        speed[i] += ((goal - side[i]) * 260 - speed[i] * 17) * dt;
        side[i] += speed[i] * dt;
        energy += Math.abs(speed[i]) * p.on;
      }
      if (ripple && (ripple.t += dt) > 1.6) ripple = null;
      draw();
      // Nothing left to move: stop until the next input.
      raf = visible && (ghost >= 0 || ripple || energy > 0.05) ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
      if (raf || !visible || reduced.matches || !w) return;
      last = performance.now(); raf = requestAnimationFrame(frame);
    };

    const point = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      ghost = -1; p.tx = e.clientX - r.left; p.ty = e.clientY - r.top;
      if (p.on < 0.02) { p.x = p.tx; p.y = p.ty; for (let i = 0; i < n; i++) side[i] = i * STEP + LINE / 2 < p.x ? -1 : 1; }
      p.target = 1; wake();
    };
    const press = (e: PointerEvent) => {
      point(e);
      if (!(e.target as Element).closest("a, button")) ripple = { x: p.tx, y: p.ty, t: 0 };
    };
    const leave = () => { p.target = 0; wake(); };
    const lift = (e: PointerEvent) => { if (e.pointerType !== "mouse") leave(); };
    const motionChange = () => {
      canvas.hidden = reduced.matches;
      if (reduced.matches) { cancelAnimationFrame(raf); raf = 0; } else resize();
    };

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) { cancelAnimationFrame(raf); raf = 0; return; }
      if (!played) { played = true; ghost = 0; p.x = p.tx = w * 1.04; }
      wake();
    }, { threshold: 0.2 });

    motionChange();
    const size = new ResizeObserver(resize);
    size.observe(canvas); seen.observe(canvas);
    reduced.addEventListener("change", motionChange);
    el.addEventListener("pointermove", point); el.addEventListener("pointerdown", press);
    el.addEventListener("pointerleave", leave); el.addEventListener("pointerup", lift); el.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(raf); seen.disconnect(); size.disconnect();
      reduced.removeEventListener("change", motionChange);
      el.removeEventListener("pointermove", point); el.removeEventListener("pointerdown", press);
      el.removeEventListener("pointerleave", leave); el.removeEventListener("pointerup", lift); el.removeEventListener("pointercancel", leave);
    };
  }, [wide, narrow]);

  return (
    <section ref={root} className={`${s.root} ${className}`}>
      <div className={s.art} aria-hidden="true">
        <svg className={s.wide} viewBox="0 0 100 100" preserveAspectRatio="none"><path fill="#fff" d={band(wide)} /></svg>
        <svg className={s.narrow} viewBox="0 0 100 100" preserveAspectRatio="none"><path fill="#fff" d={band(narrow)} /></svg>
        <canvas ref={canvasRef} hidden />
      </div>
      <div className={`wrap ${s.content}`}>{children}</div>
    </section>
  );
}
