"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createProgram, getGL, prefersReduced } from "@/components/gl/gl";
import { compose } from "@/lib/rewind/compose";
import { defaultCrop, plainStyle } from "@/lib/rewind/edit";
import type { Engine } from "@/lib/rewind/engine";
import { getLook } from "@/lib/rewind/looks";
import { samplePhoto } from "@/lib/rewind/sample";

const ORDER = ["v2", "dream", "butter", "v7", "silver", "golden"];
const HOLD = 4200, MELT = 1500;

/** "Before / After" and a gentle version of "Liquid Chrome" from the Playground: left of the line is the plain photo, right of it one look melts into the next. */
const FRAG = `precision highp float; varying vec2 vUv; uniform sampler2D O,A,B; uniform float M,X;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){
  vec2 u=vec2(vUv.x,1.-vUv.y);
  float col=n(vec2(u.x*6.,3.1))*.6+n(u*3.)*.4, m=M*M*(3.-2.*M), th=m*1.5-.25, e=col*.5+u.y*.5;
  float k=smoothstep(th+.09,th-.09,e), w=k*(1.-k)*4.;
  vec2 d=vec2(n(u*5.+m*2.)-.5,(n(u*4.+9.)-.5)*1.4-.35)*w*.03;
  vec3 c=mix(texture2D(A,u+d).rgb,texture2D(B,u+d).rgb,k);
  gl_FragColor=vec4(mix(texture2D(O,u).rgb,c,step(X,u.x)),1.);
}`;

export default function Print({ engine, version }: { engine: Engine | null; version: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLButtonElement>(null);
  const next = useRef<() => void>(() => {});
  const redraw = useRef<() => void>(() => {});
  const x = useRef(100);
  const held = useRef(false);
  const touched = useRef(false);
  const [name, setName] = useState("");

  const setX = useCallback((v: number) => {
    x.current = Math.max(0, Math.min(100, v));
    box.current?.style.setProperty("--x", `${x.current}%`);
    knob.current?.setAttribute("aria-valuenow", String(Math.round(x.current)));
    redraw.current();
  }, []);

  useEffect(() => {
    if (!engine) return;
    const out = canvas.current!;
    const gl = getGL(out);
    let u: ReturnType<typeof createProgram>["u"] | null = null;
    if (gl) try { u = createProgram(gl, FRAG).u; } catch { /* handled below */ }
    if (!gl || !u) { box.current!.hidden = true; return; }
    const uni = u, still = prefersReduced();
    engine.setSource(samplePhoto());
    const scratch = document.createElement("canvas");
    const make = (id: string | null) => {
      const l = getLook(id);
      compose(engine, scratch, { ...plainStyle(), ...(l && { [l.kind]: l.id, stamp: !!l.stamp }), crop: defaultCrop() }, { maxPixels: 700_000 });
      return scratch;
    };
    const tex = [0, 1, 2].map(() => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    });
    const fill = (i: number, src: HTMLCanvasElement) => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    };
    let i = 0, a = 1, b = 2, melt = 1, raf = 0, timer = 0, sweep = 0;
    fill(0, make(null));
    out.width = scratch.width;
    out.height = scratch.height;
    gl.viewport(0, 0, out.width, out.height);
    fill(b, make(ORDER[0]));
    setName(getLook(ORDER[0])!.name);
    const draw = () => {
      ["O", "A", "B"].forEach((k, j) => {
        gl.activeTexture(gl.TEXTURE0 + j);
        gl.bindTexture(gl.TEXTURE_2D, tex[[0, melt < 1 ? a : b, b][j]]);
        gl.uniform1i(uni(k), j);
      });
      gl.uniform1f(uni("M"), melt);
      gl.uniform1f(uni("X"), x.current / 100);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    redraw.current = draw;
    const wait = () => { clearTimeout(timer); if (!still) timer = window.setTimeout(() => (held.current || touched.current || document.hidden ? wait() : next.current()), HOLD); };
    next.current = () => {
      if (melt < 1) return;
      i = (i + 1) % ORDER.length;
      [a, b] = [b, a];
      fill(b, make(ORDER[i]));
      setName(getLook(ORDER[i])!.name);
      if (still) { draw(); return; }
      const t0 = performance.now();
      const step = (now: number) => {
        melt = Math.min(1, Math.max(0, now - t0) / MELT);
        draw();
        if (melt < 1) raf = requestAnimationFrame(step); else wait();
      };
      melt = 0;
      raf = requestAnimationFrame(step);
    };
    // the line slides in once, to show that it moves
    if (still || touched.current) setX(touched.current ? x.current : 42);
    else {
      const t0 = performance.now();
      const step = (now: number) => {
        if (held.current || touched.current) return;
        const k = Math.min(1, Math.max(0, now - t0 - 400) / 1600);
        setX(100 - 58 * (1 - (1 - k) ** 3));
        if (k < 1) sweep = requestAnimationFrame(step);
      };
      setX(100);
      sweep = requestAnimationFrame(step);
    }
    wait();
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(sweep);
      clearTimeout(timer);
      redraw.current = next.current = () => {};
      tex.forEach((t) => gl.deleteTexture(t));
    };
  }, [engine, version, setX]);

  const at = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    setX(((e.clientX - r.left) / r.width) * 100);
  };
  return (
    <div className="rw-print" data-ready={!!name}>
      <div ref={box} className="rw-split"
        onPointerDown={(e) => { held.current = touched.current = true; e.currentTarget.setPointerCapture(e.pointerId); at(e); }}
        onPointerMove={(e) => held.current && at(e)}
        onPointerUp={() => { held.current = false; }} onPointerCancel={() => { held.current = false; }}>
        <canvas ref={canvas} width={900} height={1200} role="img" aria-label="Sample photo: plain on the left, with a vintage look on the right" />
        <div className="rw-line">
          <button ref={knob} type="button" className="rw-knob rw-glass" role="slider" aria-label="Compare before and after" aria-valuemin={0} aria-valuemax={100} aria-valuenow={42}
            onKeyDown={(e) => {
              const to = { ArrowLeft: x.current - 4, ArrowRight: x.current + 4, Home: 0, End: 100 }[e.key];
              if (to === undefined) return;
              e.preventDefault();
              touched.current = true;
              setX(to);
            }}>
            <svg viewBox="0 0 30 30" width="22" height="22" aria-hidden="true"><path d="M11 8l-6 7 6 7M19 8l6 7-6 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
      </div>
      <button type="button" className="rw-caption" onClick={() => { touched.current = true; next.current(); }} aria-label={`${name}. Show the next look`}>
        <span key={name}>{name}</span><i aria-hidden="true">Next look →</i>
      </button>
    </div>
  );
}
