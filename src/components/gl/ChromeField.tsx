"use client";

import { useEffect, useRef } from "react";
import { createProgram, getGL, isCoarse, NOISE, prefersReduced, scrollState } from "./gl";

/**
 * Liquid chrome. A slow, domain-warped metal surface lit like a photo studio
 * (softbox bands + a hot key light). The pointer presses a dent into it, a tap
 * sends ripples, and grazing angles pick up a holographic thin-film sheen.
 */
const FRAG = (octaves: number) => /* glsl */ `
precision highp float;
#define OCTAVES ${octaves}
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime, uMouseAmt, uMelt, uVel, uVignette;
uniform vec2 uMouse;
uniform vec3 uRipples[6];
uniform vec3 uInk;   // accent (rim of the dent)
uniform vec3 uBase;  // darkest metal
uniform vec3 uLine;  // unused, kept for API parity
${NOISE}

float height(vec2 p, float t) {
  vec2 q = vec2(fbm(p * 0.45 + vec2(0.0, t * 0.04)), fbm(p * 0.45 + vec2(3.1, 1.7) - t * 0.035));
  float h = fbm(p * 0.6 + q * 1.6 + vec2(t * 0.015, 0.0));
  h += 0.12 * sin(p.x * 1.3 + p.y * 0.7 + q.y * 4.0 + t * 0.2);
  // scroll melts the metal downward
  h += uMelt * 0.35 * fbm(vec2(p.x * 2.0, p.y * 0.35 + t * 0.2));
  // pointer dent: a soft pool pressed into the surface
  vec2 m = (uMouse - 0.5) * vec2(uRes.x / uRes.y, 1.0) * 2.0;
  float d = length(p - m);
  h -= uMouseAmt * 0.32 * exp(-d * d * 7.0);
  h += uMouseAmt * 0.05 * exp(-pow((d - 0.42) * 6.0, 2.0));
  // tap ripples
  for (int i = 0; i < 6; i++) {
    vec3 r = uRipples[i];
    vec2 rp = (r.xy - 0.5) * vec2(uRes.x / uRes.y, 1.0) * 2.0;
    float age = t - r.z;
    if (age > 0.0 && age < 6.0) {
      float rd = length(p - rp);
      h += sin(rd * 26.0 - age * 9.0) * exp(-age * 0.9) * exp(-rd * 2.2) * 0.045 * smoothstep(0.0, 0.15, age * 3.0 - rd);
    }
  }
  return h;
}

vec3 env(vec3 r) {
  // photo-studio environment: two long softboxes, a side strip, a faint floor bounce
  float top = smoothstep(0.30, 0.345, r.y) * (1.0 - smoothstep(0.6, 0.66, r.y));
  float top2 = smoothstep(0.02, 0.05, r.y) * (1.0 - smoothstep(0.1, 0.13, r.y));
  float strip = smoothstep(0.42, 0.47, r.x) * (1.0 - smoothstep(0.6, 0.66, r.x)) * smoothstep(-0.4, 0.4, r.y);
  float strip2 = exp(-pow((r.x + 0.7) * 7.0, 2.0)) * 0.5;
  float floorb = smoothstep(-0.2, -0.8, r.y) * 0.12;
  float sky = smoothstep(-1.0, 1.0, r.y);
  vec3 c = uBase + vec3(0.10, 0.105, 0.12) * sky * sky
    + vec3(0.95, 0.96, 1.0) * top * 1.25 + vec3(0.8) * top2 * 0.35 + vec3(0.75, 0.8, 0.9) * strip * 0.5 + vec3(0.6) * strip2 * 0.3 + vec3(0.5, 0.52, 0.6) * floorb;
  return c;
}

void main() {
  float a = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(a, 1.0) * 2.0;
  float t = uTime;
  vec2 e = vec2(1.5 / uRes.y, 0.0) * 2.0;
  float h = height(p, t);
  float hx = (height(p + e.xy, t) - h) * 2.0;
  float hy = (height(p + e.yx, t) - h) * 2.0;
  float k = 0.9 / e.x;
  vec3 n = normalize(vec3(-hx * k * 0.055, -hy * k * 0.055, 1.0));
  vec3 v = vec3(0.0, 0.0, -1.0);
  vec3 r = reflect(v, n);
  r.y += 0.25;
  vec3 col = env(normalize(r));
  // hot key light
  vec3 L = normalize(vec3(0.5, 0.65, 0.6));
  col += pow(max(dot(normalize(r), L), 0.0), 90.0) * 1.6;
  // holographic thin film at grazing angles
  float f = smoothstep(0.06, 0.55, length(n.xy));
  vec3 iri = 0.5 + 0.5 * cos(6.2831 * (f * 3.0 + h * 1.4 + vec3(0.0, 0.33, 0.67)));
  col += iri * f * 0.45 * (0.35 + col);
  // accent rim where the pointer presses the metal
  vec2 m = (uMouse - 0.5) * vec2(a, 1.0) * 2.0;
  float rim = exp(-pow((length(p - m) - 0.22) * 14.0, 2.0)) * uMouseAmt;
  col += uInk * rim * 0.35 * (0.6 + 0.4 * f);
  // speed streaks while scrolling
  col += vec3(0.8, 0.85, 1.0) * smoothstep(0.9, 1.0, vnoise(vec2(p.x * 40.0, p.y * 0.6 - t))) * min(uVel, 30.0) * 0.004;
  // vignette + grain
  vec2 vv = vUv - 0.5;
  col = mix(col, col * (1.0 - dot(vv, vv) * 1.3), uVignette);
  col += (hash21(vUv * uRes + fract(t) * 100.0) - 0.5) * 0.035;
  gl_FragColor = vec4(col, 1.0);
}`;

const rgb = (h: string): [number, number, number] => {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export default function ChromeField({
  melt,
  className = "",
  ink = "#d4ff3a",
  base = "#07070a",
  line = "#050404",
  vignette = 1,
}: {
  melt?: { current: number };
  className?: string;
  ink?: string;
  base?: string;
  line?: string;
  vignette?: number;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const fallback = useRef(0);
  const meltRef = melt ?? fallback;

  useEffect(() => {
    // fresh canvas per effect run: a context lost in cleanup can never be re-acquired
    const host = hostRef.current!;
    const canvas = document.createElement("canvas");
    canvas.className = "block h-full w-full";
    host.appendChild(canvas);
    const gl = getGL(canvas);
    if (!gl) {
      host.style.background = "radial-gradient(120% 80% at 70% 30%, #3b3d46, #060607 60%)";
      return () => canvas.remove();
    }
    const coarse = isCoarse();
    const reduced = prefersReduced();
    let prog: ReturnType<typeof createProgram>;
    try {
      prog = createProgram(gl, FRAG(coarse ? 3 : 4));
    } catch (e) {
      console.warn(e);
      host.style.background = "radial-gradient(120% 80% at 70% 30%, #3b3d46, #060607 60%)";
      return () => canvas.remove();
    }
    const { u } = prog;
    const scale = coarse ? 0.5 : Math.min(window.devicePixelRatio, 1.5) * 0.75;
    const ripples = new Float32Array(18).fill(-100);
    let rippleIdx = 0;
    const mouse = { x: 0.65, y: 0.5, tx: 0.65, ty: 0.5, amt: 0, tamt: coarse ? 0.0 : 0.0 };
    let visible = true;
    let raf = 0;
    const start = performance.now();
    let melt = meltRef.current;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(r.width * scale));
      canvas.height = Math.max(1, Math.floor(r.height * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const toLocal = (cx: number, cy: number) => {
      const r = canvas.getBoundingClientRect();
      return { x: (cx - r.left) / r.width, y: 1 - (cy - r.top) / r.height };
    };
    const onMove = (e: PointerEvent) => {
      const p = toLocal(e.clientX, e.clientY);
      mouse.tx = p.x;
      mouse.ty = p.y;
      mouse.tamt = p.y >= 0 && p.y <= 1 ? 1 : 0;
    };
    const spawn = (x: number, y: number) => {
      const t = (performance.now() - start) / 1000;
      ripples.set([x, y, t], rippleIdx * 3);
      rippleIdx = (rippleIdx + 1) % 6;
    };
    const onDown = (e: PointerEvent) => {
      const p = toLocal(e.clientX, e.clientY);
      if (p.y >= 0 && p.y <= 1) spawn(p.x, p.y);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    const leave = () => (mouse.tamt = 0);
    document.addEventListener("pointerleave", leave);

    // ambient drips on touch devices so the scene still feels alive
    const ambient = coarse
      ? window.setInterval(() => visible && spawn(0.2 + Math.random() * 0.6, 0.25 + Math.random() * 0.5), 2600)
      : 0;

    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting), { threshold: 0 });
    io.observe(canvas);

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      const t = (performance.now() - start) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.08;
      mouse.y += (mouse.ty - mouse.y) * 0.08;
      mouse.amt += (mouse.tamt - mouse.amt) * 0.05;
      melt += (meltRef.current - melt) * 0.12;
      gl.uniform1f(u("uTime"), reduced ? 4.0 : t);
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      gl.uniform2f(u("uMouse"), mouse.x, mouse.y);
      gl.uniform1f(u("uMouseAmt"), reduced ? 0 : mouse.amt);
      gl.uniform1f(u("uMelt"), melt);
      gl.uniform1f(u("uVel"), reduced ? 0 : Math.min(40, scrollState.velocity));
      gl.uniform3fv(u("uRipples"), ripples);
      gl.uniform3f(u("uInk"), ...rgb(ink));
      gl.uniform3f(u("uBase"), ...rgb(base));
      gl.uniform3f(u("uLine"), ...rgb(line));
      gl.uniform1f(u("uVignette"), vignette);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (reduced) cancelAnimationFrame(raf);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(ambient);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", leave);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={hostRef} aria-hidden className={`h-full w-full ${className}`} />;
}
