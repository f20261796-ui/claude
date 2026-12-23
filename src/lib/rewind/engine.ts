import { LOOKS, getLook, lookIndex } from "./looks";
import { cropMatrix, type Edit } from "./edit";

const N = 17;
const TABLE = N * N * N * 3;

const VERT = `#version 300 es
out vec2 uv;
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); uv = p; gl_Position = vec4(p*2.-1., 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float; precision highp sampler3D;
in vec2 uv; out vec4 o;
vec3 table(sampler3D t, vec3 c){ return texture(t, clamp(c,0.,1.)*${(N - 1).toFixed(1)}/${N.toFixed(1)} + ${(0.5 / N).toFixed(6)}).rgb; }
float luma(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
`;

// Working images are stored top row first, so uv.y = 0 is the top of the photo.
const GRADE = `${HEAD}
uniform sampler2D src; uniform sampler3D lut; uniform vec3 mx, my; uniform float amt;
uniform float exposure, brightness, contrast, highlights, shadows, warmth, saturation;
void main(){
  vec3 p = vec3(uv, 1.); vec3 c = texture(src, vec2(dot(mx,p), dot(my,p))).rgb;
  c *= exp2(exposure*1.5); c += brightness*.25;
  float l = luma(clamp(c,0.,1.));
  c += highlights*.35*smoothstep(.4,1.,l)*(highlights>0. ? 1.-l*.5 : l) + shadows*.35*(1.-smoothstep(0.,.55,l))*(shadows>0. ? .35+l : l*1.6);
  c = (c-.5)*(contrast>0. ? 1.+contrast*.9 : 1.+contrast*.6)+.5;
  c *= vec3(1.+warmth*.16, 1.+warmth*.02, 1.-warmth*.18);
  c = mix(vec3(luma(c)), c, 1.+saturation);
  c = clamp(c,0.,1.);
  o = vec4(mix(c, table(lut,c), amt), 1.);
}`;

const BLUR = `${HEAD}
uniform sampler2D src; uniform vec2 dir; uniform float sigma, cut;
vec3 get(vec2 p){ vec3 c = texture(src,p).rgb; return cut>0. ? clamp(c-cut,0.,1.)/(1.-cut) : c; }
void main(){
  int r = int(ceil(sigma*2.6)); vec3 s = get(uv); float w = 1.;
  for(int i=1;i<=r;i++){ float g = exp(-float(i*i)/(2.*sigma*sigma)); s += g*(get(uv+dir*float(i))+get(uv-dir*float(i))); w += 2.*g; }
  o = vec4(s/w, 1.);
}`;

const FINISH = `${HEAD}
uniform sampler2D img, softImg, glowImg; uniform sampler3D lut;
uniform float amt, glow, softness, fade, vignette, grain, speckle, fringe, aspect, seed, overlayAmt, effectAmt;
uniform int overlay, effect;
float hash(vec2 p){ p += seed*17.; vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
vec3 screen(vec3 a, vec3 b){ return 1.-(1.-a)*(1.-clamp(b,0.,1.)); }
// one fold across the sheet: a bright worn ridge with a shadow beside it
vec2 fold(vec2 q, float k, float bend){
  float an = hash(vec2(k,41.))*3.14159; vec2 n = vec2(cos(an),sin(an));
  float d = dot(q-vec2(hash(vec2(k,43.)),hash(vec2(k,47.))*aspect), n) + (noise(q*3.+k*5.)-.5)*bend;
  float wear = .25+.75*noise(q*26.+k*3.);
  return vec2(smoothstep(.0035,0.,abs(d))*wear, smoothstep(.05,0.,abs(d))*sign(d));
}
float specks(vec2 q, float cells, float keep){ vec2 g=q*cells, i=floor(g); float h=hash(i+3.); if(h>keep) return 0.; vec2 c=vec2(hash(i+11.),hash(i+23.))*.6+.2; vec2 d=fract(g)-c; d.x*=1.+2.*hash(i+31.); return smoothstep(.11*(.4+hash(i+5.)),0.,length(d)); }
void main(){
  vec2 q = vec2(uv.x, uv.y*aspect), c0 = uv-.5;
  vec2 at = uv;
  if(effect==4){ float row=floor(uv.y*240.*aspect); at.x += effectAmt*((hash(vec2(row,1.))-.5)*.004 + smoothstep(.93,1.,noise(vec2(uv.y*7.,2.)))*.03); }
  float fr = fringe*.012 + (effect==4 ? effectAmt*.005 : 0.);
  vec2 off = fringe>0. ? c0*fr*2. : vec2(fr,0.);
  vec3 c = vec3(texture(img,at+off).r, texture(img,at).g, texture(img,at-off).b);
  c = mix(c, texture(softImg,at).rgb, softness);
  c = screen(c, texture(glowImg,at).rgb*glow);
  c = mix(c, table(lut,c), amt);
  if(overlay==1){ float d = specks(q,14.,.16)+specks(q+4.,38.,.10)+specks(q+9.,80.,.06); c = screen(c, vec3(d*overlayAmt*.9)); }
  if(overlay==2){
    float s=0.; for(int i=0;i<9;i++){ float k=float(i); float x=hash(vec2(k,4.)); float y0=hash(vec2(k,8.))*aspect; float len=.15+hash(vec2(k,2.))*.8;
      float d=abs(q.x-x-(q.y-y0)*(hash(vec2(k,6.))-.5)*.25-(noise(vec2(q.y*9.,k))-.5)*.012);
      s += smoothstep(.0016,.0002,d)*smoothstep(len,len*.6,abs(q.y-y0))*(.35+.65*noise(vec2(q.y*60.,k*9.))); }
    c = screen(c, vec3(s*overlayAmt*.8)); }
  if(overlay==3){ float d=length((uv-vec2(1.05,.1))*vec2(1.,.8)); float a=smoothstep(.85,0.,d+.25*(fbm(q*2.5)-.5)); c = screen(c, vec3(1.,.42,.1)*a*overlayAmt*1.1+vec3(.5,.35,.1)*a*a*overlayAmt); }
  if(overlay==4){ float x=uv.x+.25*(fbm(q*1.8+3.)-.5)+uv.y*.25; float a=smoothstep(.38,0.,x)+.7*smoothstep(.2,0.,abs(x-1.12)); c = screen(c, vec3(1.,.22,.42)*a*overlayAmt); }
  if(overlay==5){ float n=.12*(fbm(vec2(uv.y*3.,1.))-.4); float a=smoothstep(.34+n,0.,uv.x); c = screen(c, mix(vec3(1.,.18,.03),vec3(1.,.85,.5),a*a)*a*overlayAmt*1.25); }
  if(effect==1){ float g=fbm(q*vec2(90.,70.))*.6+fbm(q*14.)*.4; c = mix(c, c*(.72+.52*g)+vec3(.05,.04,.02), effectAmt); }
  if(effect==2){ vec2 f=vec2(0.); for(int i=0;i<7;i++) f += fold(q, float(i), .035); c = mix(c, screen(c*(1.+f.y*.1), vec3(f.x*.6)), effectAmt); }
  if(effect==3){ // cling film: long stretched highlights fanning out from two corners
    float s=0.; for(int i=0;i<2;i++){ vec2 v=q-(i==0 ? vec2(-.15,-.1) : vec2(1.2,aspect+.15)); float an=atan(v.y,v.x), r=length(v);
      float n=fbm(vec2(an*11.+fbm(q*2.+float(i)*9.)*1.6, r*1.3+float(i)*20.)); s += pow(smoothstep(.5,.82,n),1.6)*(.35+.65*noise(vec2(an*60.,r*5.)))*smoothstep(1.35,.2,r); }
    c = screen(c, vec3(.93,.97,1.)*s*effectAmt*.95); }
  if(effect==4){ float s=.5+.5*sin(uv.y*aspect*1500.); c *= 1.-effectAmt*.16*s; c += effectAmt*(noise(vec2(uv.x*220.,floor(uv.y*240.*aspect)))-.5)*.1; }
  c = mix(c, c*.82+vec3(.115,.105,.1), fade);
  c *= 1.-vignette*.85*smoothstep(.25,.85,length(c0*vec2(1.,1.05)));
  float g = noise(q*1050.)*.6+noise(q*560.+31.)*.4-.5; float l=luma(c);
  c += g*grain*.42*(1.-.65*l);
  if(speckle>0.){ vec2 k=q*270.; vec3 n=vec3(noise(k+7.),noise(k+61.),noise(k+127.))-.5; float sh=noise(k+211.)-.5;
    c += (n*.8+sh*.6)*speckle*.27*(.25+.75*smoothstep(.25,.85,l)); }
  o = vec4(clamp(c,0.,1.), 1.);
}`;

type Target = { tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number; mip: boolean };
export type Source = HTMLCanvasElement | HTMLVideoElement;

/** One WebGL canvas that renders a photo or a camera frame with an edit applied. */
export class Engine {
  readonly canvas = document.createElement("canvas");
  private gl!: WebGL2RenderingContext;
  private progs = {} as Record<"grade" | "blur" | "finish", { p: WebGLProgram; u: Map<string, WebGLUniformLocation | null> }>;
  private luts: WebGLTexture[] = [];
  private src!: WebGLTexture;
  private targets = new Map<string, Target>();
  private source: Source | null = null;
  private sw = 1;
  private sh = 1;

  private constructor(private tables: Uint8Array) {
    const gl = this.canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("This browser doesn't support the graphics this editor needs. Try updating it.");
    this.gl = gl;
    this.init();
  }

  static async create(onRestored: () => void) {
    const res = await fetch("/rewind/looks.bin");
    const tables = new Uint8Array(res.ok ? await res.arrayBuffer() : new ArrayBuffer(0));
    if (tables.length !== TABLE * LOOKS.length) throw new Error("The looks didn't load. Check your connection and reload.");
    const e = new Engine(tables);
    // phones drop the graphics context when the app is in the background
    e.canvas.addEventListener("webglcontextlost", (ev) => ev.preventDefault());
    e.canvas.addEventListener("webglcontextrestored", () => {
      e.targets.clear();
      e.init();
      if (e.source) e.setSource(e.source);
      onRestored();
    });
    return e;
  }

  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  private init() {
    const gl = this.gl;
    const shader = (type: number, code: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    for (const [name, code] of [["grade", GRADE], ["blur", BLUR], ["finish", FINISH]] as const) {
      const p = gl.createProgram()!;
      gl.attachShader(p, shader(gl.VERTEX_SHADER, VERT));
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, code));
      gl.linkProgram(p);
      this.progs[name] = { p, u: new Map() };
    }
    gl.bindVertexArray(gl.createVertexArray());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.luts = LOOKS.map((_, i) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_3D, t);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB8, N, N, N, 0, gl.RGB, gl.UNSIGNED_BYTE, this.tables.subarray(i * TABLE, (i + 1) * TABLE));
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return t;
    });
    this.src = this.texture(false);
  }

  private texture(mip: boolean) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    return t;
  }

  private target(name: string, w: number, h: number, mip = false): Target {
    const gl = this.gl;
    const old = this.targets.get(name);
    if (old && old.w === w && old.h === h) return old;
    if (old) { gl.deleteTexture(old.tex); gl.deleteFramebuffer(old.fbo); }
    const tex = this.texture(mip);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const t = { tex, fbo, w, h, mip };
    this.targets.set(name, t);
    return t;
  }

  get maxSide() { return this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number; }

  setSource(s: Source) {
    const gl = this.gl;
    const video = s instanceof HTMLVideoElement;
    this.source = s;
    this.sw = video ? s.videoWidth : s.width;
    this.sh = video ? s.videoHeight : s.height;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.src);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, s);
    if (!video) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, video ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
  }

  private pass(name: "grade" | "blur" | "finish", to: Target | null, tex: Record<string, WebGLTexture>, lut: number, uniforms: Record<string, number | number[]>, ints: Record<string, number> = {}) {
    const gl = this.gl;
    const { p, u } = this.progs[name];
    const loc = (k: string) => { if (!u.has(k)) u.set(k, gl.getUniformLocation(p, k)); return u.get(k)!; };
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fbo ?? null);
    gl.viewport(0, 0, to?.w ?? this.canvas.width, to?.h ?? this.canvas.height);
    let unit = 0;
    for (const [k, t] of Object.entries(tex)) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(loc(k), unit++);
    }
    if (name !== "blur") {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_3D, this.luts[Math.max(0, lut)]);
      gl.uniform1i(loc("lut"), unit);
    }
    for (const [k, v] of Object.entries(uniforms)) {
      if (typeof v === "number") gl.uniform1f(loc(k), v);
      else if (v.length === 2) gl.uniform2fv(loc(k), v);
      else gl.uniform3fv(loc(k), v);
    }
    for (const [k, v] of Object.entries(ints)) gl.uniform1i(loc(k), v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (to?.mip) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, to.tex);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
  }

  /** Renders into `this.canvas`, bottom row first; draw it with `drawTo`. */
  private render(e: Edit, w: number, h: number, seed: number, tag: string) {
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    const a = (k: keyof Edit["adjust"]) => e.adjust[k] / 100;
    const lens = getLook(e.lens), filter = getLook(e.filter);
    const lensAmt = lens ? e.lensAmt / 100 : 0, filterAmt = filter ? e.filterAmt / 100 : 0;
    const m = cropMatrix(e.crop, this.sw, this.sh);

    const A = this.target(tag + "a", w, h, true);
    this.pass("grade", A, { src: this.src }, lookIndex(e.filter), {
      mx: m.slice(0, 3), my: m.slice(3), amt: filterAmt,
      exposure: a("exposure"), brightness: a("brightness"), contrast: a("contrast"), highlights: a("highlights"),
      shadows: a("shadows"), warmth: a("warmth"), saturation: a("saturation"),
    });

    const [size, strength, soft] = lens?.glow ?? [0.03, 0, 0];
    const glow = strength * lensAmt + a("glow") * 1.1;
    const softness = Math.min(1, soft * lensAmt + a("soft"));
    // glow and softness are always computed at the same size, so preview and saved photo match
    const blur = (name: string, bw: number, sigma: number, cut: number) => {
      const bh = Math.max(1, Math.round((bw * h) / w));
      const x = this.target(tag + name + "1", bw, bh), y = this.target(tag + name + "2", bw, bh);
      this.pass("blur", x, { src: A.tex }, -1, { dir: [1 / bw, 0], sigma, cut });
      this.pass("blur", y, { src: x.tex }, -1, { dir: [0, 1 / bh], sigma, cut: 0 });
      return y.tex;
    };
    const glowTex = glow > 0 ? blur("g", 256, size * 256, 0.45) : A.tex;
    const softTex = softness > 0 ? blur("s", 512, 0.006 * 512 * (1 + a("soft") * 1.5), 0) : A.tex;

    const overlays = ["dust", "scratches", "leakWarm", "leakPink", "leakSide"], effects = ["paper", "creased", "plastic", "tape"];
    this.pass("finish", null, { img: A.tex, softImg: softTex, glowImg: glowTex }, lookIndex(e.lens), {
      amt: lensAmt * (1 - (lens?.ease ?? 0) * filterAmt),
      speckle: (lens?.speckle ?? 0) * lensAmt,
      glow, softness, fade: a("fade"), fringe: a("fringe"), aspect: h / w, seed,
      vignette: Math.min(1, a("vignette") + (lens?.vignette ?? 0) * lensAmt),
      grain: Math.min(1, a("grain") + Math.max((lens?.grain ?? 0) * lensAmt, (filter?.grain ?? 0) * filterAmt)),
      overlayAmt: e.overlayAmt / 100, effectAmt: e.effectAmt / 100,
    }, { overlay: overlays.indexOf(e.overlay ?? "") + 1, effect: effects.indexOf(e.effect ?? "") + 1 });
  }

  /** Renders the edit and draws it upright at the given place on a 2D canvas. */
  drawTo(ctx: CanvasRenderingContext2D, e: Edit, x: number, y: number, w: number, h: number, opts: { seed?: number; tag?: string } = {}) {
    this.render(e, w, h, opts.seed ?? 1, opts.tag ?? "main");
    ctx.save();
    ctx.translate(x, y + h);
    ctx.scale(1, -1);
    ctx.drawImage(this.canvas, 0, 0, w, h);
    ctx.restore();
  }

  /** Frees the large buffers used for a full-size save. */
  release(tag: string) {
    for (const [k, t] of this.targets) if (k.startsWith(tag)) {
      this.gl.deleteTexture(t.tex);
      this.gl.deleteFramebuffer(t.fbo);
      this.targets.delete(k);
    }
    this.canvas.width = this.canvas.height = 1;
  }

  get size(): [number, number] { return [this.sw, this.sh]; }
}
