"use client";

import { useEffect, useRef } from "react";
import { createProgram, getGL, prefersReduced } from "@/components/gl/gl";

/** The slow drifting glow from the Playground's "Aura", in dim darkroom colours. */
const FRAG = `precision highp float; varying vec2 vUv; uniform vec2 R; uniform float T;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){
  vec2 q=vUv; q.x*=R.x/R.y; float t=T*.045;
  q+=(vec2(n(q*1.6+t),n(q*1.6-t+3.1))-.5)*.6;
  float a=n(q*1.2+vec2(t,-t)), b=n(q*1.4+vec2(-t*.7,t*1.3)+5.), c=n(q*.9+8.+t*.5);
  vec3 col=mix(vec3(.047,.039,.035),vec3(.25,.085,.04),smoothstep(.25,.85,a));
  col=mix(col,vec3(.20,.12,.045),smoothstep(.45,.95,b)*.7);
  col=mix(col,vec3(.075,.085,.10),smoothstep(.5,.95,c)*.8);
  col+=(h(gl_FragCoord.xy)-.5)*.022;
  gl_FragColor=vec4(col*(1.-.45*smoothstep(.3,.9,length(vUv-.5))),1.);
}`;

export default function Aura() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const gl = getGL(c);
    if (!gl) return; // the plain dark background stays
    let program: ReturnType<typeof createProgram>;
    try { program = createProgram(gl, FRAG); } catch { return; }
    const { u } = program;
    const still = prefersReduced();
    let raf = 0, last = -100;
    const draw = (now: number) => {
      const k = Math.min(devicePixelRatio, 1.5) * 0.5; // soft shapes don't need full resolution
      const w = Math.max(1, Math.round(c.clientWidth * k)), h = Math.max(1, Math.round(c.clientHeight * k));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(u("R"), w, h);
      gl.uniform1f(u("T"), 40 + now / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 48) return; // about 20 a second is plenty at this speed
      last = now;
      draw(now);
    };
    const once = () => draw(0);
    if (still) { once(); addEventListener("resize", once); } else raf = requestAnimationFrame(loop);
    const lost = () => { cancelAnimationFrame(raf); c.style.visibility = "hidden"; };
    c.addEventListener("webglcontextlost", lost);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", once); c.removeEventListener("webglcontextlost", lost); };
  }, []);
  return <canvas ref={ref} className="rw-aura" aria-hidden="true" />;
}
