"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./rewind.css";
import Camera from "./Camera";
import { Engine } from "@/lib/rewind/engine";
import { compose, MAX_PIXELS } from "@/lib/rewind/compose";
import { cropBox, defaultCrop, noAdjust, parseMixes, plainStyle, type Edit, type Mix, type Style } from "@/lib/rewind/edit";
import { ADJUST, EFFECTS, FILTERS, FRAMES, LENSES, OVERLAYS, RATIOS, getLook, type AdjustId, type Look } from "@/lib/rewind/looks";

const TABS = ["Filters", "Lens", "Adjust", "Overlays", "Effects", "Crop", "Mixes"] as const;
type Tab = (typeof TABS)[number];
const STORE = "rewind:mixes";
const firstStyle = (): Style => ({ ...plainStyle(), filter: "v2" });

/** A sunset used on the home screen and as the sample photo. */
function samplePhoto() {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 1200;
  const x = c.getContext("2d")!;
  const sky = x.createLinearGradient(0, 0, 0, 800);
  [["0", "#31548a"], [".45", "#8f89a8"], [".75", "#e8a183"], ["1", "#ffd79a"]].forEach(([p, k]) => sky.addColorStop(+p, k));
  x.fillStyle = sky;
  x.fillRect(0, 0, 900, 1200);
  const sun = x.createRadialGradient(610, 640, 20, 610, 640, 330);
  sun.addColorStop(0, "#fffdf0"); sun.addColorStop(0.22, "#ffeeb8"); sun.addColorStop(1, "rgba(255,190,120,0)");
  x.fillStyle = sun;
  x.fillRect(0, 0, 900, 1200);
  const ridge = (y: number, amp: number, f: number, color: string) => {
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(0, 1200);
    for (let i = 0; i <= 900; i += 6) x.lineTo(i, y + Math.sin(i * f) * amp + Math.sin(i * f * 2.7 + 2) * amp * 0.4);
    x.lineTo(900, 1200);
    x.fill();
  };
  ridge(790, 34, 0.007, "#8c7f98");
  ridge(870, 40, 0.0055, "#5d6b62");
  ridge(980, 26, 0.009, "#38533c");
  // a road, a red car and power lines
  x.fillStyle = "#4b4a50";
  x.beginPath(); x.moveTo(250, 1200); x.lineTo(520, 985); x.lineTo(560, 985); x.lineTo(720, 1200); x.fill();
  x.fillStyle = "#c22f35";
  x.beginPath(); x.roundRect(430, 1040, 150, 62, 14); x.fill();
  x.beginPath(); x.roundRect(456, 1004, 98, 52, 16); x.fill();
  x.fillStyle = "#27303a"; x.fillRect(468, 1014, 74, 26);
  x.fillStyle = "#fff3c9"; x.fillRect(438, 1056, 22, 12); x.fillRect(550, 1056, 22, 12);
  x.fillStyle = "#17181b"; x.fillRect(444, 1098, 26, 16); x.fillRect(540, 1098, 26, 16);
  x.strokeStyle = "#20242c";
  x.lineWidth = 9;
  x.beginPath(); x.moveTo(150, 1110); x.lineTo(150, 420); x.moveTo(85, 480); x.lineTo(215, 480); x.stroke();
  x.lineWidth = 2.5;
  for (const px of [90, 210]) { x.beginPath(); x.moveTo(px, 480); x.quadraticCurveTo(560, 640, 900, 400 + px / 2); x.stroke(); }
  return c;
}

async function loadPhoto(file: File) {
  let img: ImageBitmap | HTMLImageElement;
  const url = URL.createObjectURL(file);
  try {
    // an <img> applies the photo's rotation on every browser
    const el = new Image();
    el.src = url;
    await el.decode();
    img = el;
    const k = Math.min(1, Math.sqrt(MAX_PIXELS / (el.naturalWidth * el.naturalHeight)), 8192 / Math.max(el.naturalWidth, el.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(el.naturalWidth * k));
    c.height = Math.max(1, Math.round(el.naturalHeight * k));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Slider({ label, value, min = 0, onChange }: { label: string; value: number; min?: number; onChange: (v: number) => void }) {
  const zero = (-min / (100 - min)) * 100, at = ((value - min) / (100 - min)) * 100;
  return (
    <label className="rw-slider">
      <span>{label}</span>
      <input type="range" min={min} max={100} value={value} onChange={(e) => onChange(+e.target.value)}
        style={{ "--a": `${Math.min(zero, at)}%`, "--b": `${Math.max(zero, at)}%` } as React.CSSProperties} />
      <output>{value}</output>
    </label>
  );
}

export default function Rewind() {
  const [engine, setEngine] = useState<Engine | null>(null);
  const [screen, setScreen] = useState<"home" | "camera" | "edit">("home");
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [style, setStyle] = useState<Style>(firstStyle);
  const [crop, setCrop] = useState(defaultCrop);
  const [tab, setTab] = useState<Tab>("Filters");
  const [knob, setKnob] = useState<AdjustId>("exposure");
  const [comparing, setComparing] = useState(false);
  const [mixes, setMixes] = useState<Mix[]>([]);
  const [mixName, setMixName] = useState("");
  const [saved, setSaved] = useState<{ url: string; file: File; w: number; h: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const view = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLCanvasElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const thumbs = useRef(new Map<string, HTMLCanvasElement>());
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);

  useEffect(() => {
    let e: Engine | undefined, gone = false;
    Engine.create(() => setVersion((v) => v + 1)).then((made) => {
      if (gone) return made.dispose();
      e = made;
      setEngine(made);
    }).catch((err: Error) => !gone && setError(err.message));
    try { setMixes(parseMixes(localStorage.getItem(STORE))); } catch { /* storage blocked */ }
    return () => { gone = true; e?.dispose(); };
  }, []);

  const patch = useCallback((p: Partial<Style>) => setStyle((s) => ({ ...s, ...p })), []);
  const edit: Edit = useMemo(() => ({ ...style, crop }), [style, crop]);

  // home screen: the sample photo, developing into a new look every few seconds
  useEffect(() => {
    if (!engine || screen !== "home" || !hero.current) return;
    const out = hero.current;
    engine.setSource(samplePhoto());
    const order = ["v2", "dream", "r1", "v7", "golden", "r5"];
    let i = 0;
    const draw = () => {
      const l = getLook(order[i++ % order.length])!;
      compose(engine, out, { ...plainStyle(), [l.kind]: l.id, stamp: true, adjust: { ...noAdjust(), grain: 25 }, crop: defaultCrop() }, { maxPixels: 700_000 });
      out.dataset.look = l.name;
    };
    draw();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(draw, 2600);
    return () => clearInterval(id);
  }, [engine, screen, version]);

  useEffect(() => {
    if (engine && photo && screen === "edit") engine.setSource(photo);
  }, [engine, photo, screen]);

  useEffect(() => {
    if (!engine || !photo || screen !== "edit" || !view.current) return;
    const id = requestAnimationFrame(() => {
      if (view.current) compose(engine, view.current, comparing ? { ...plainStyle(), crop } : edit, { maxPixels: 1_600_000 });
    });
    return () => cancelAnimationFrame(id);
  }, [engine, photo, screen, edit, crop, comparing, version]);

  // look previews on the user's own photo
  useEffect(() => {
    if (!engine || !photo || screen !== "edit" || (tab !== "Filters" && tab !== "Lens")) return;
    const id = setTimeout(() => {
      for (const l of tab === "Filters" ? FILTERS : LENSES) {
        const c = thumbs.current.get(l.id);
        if (c) compose(engine, c, { ...plainStyle(), [l.kind]: l.id, crop: { ...crop, ratio: 4 / 5, zoom: 1 } }, { maxPixels: 40_000, tag: "thumb" });
      }
    }, 60);
    return () => clearTimeout(id);
  }, [engine, photo, screen, tab, crop, version]);

  const open = (c: HTMLCanvasElement) => {
    setPhoto(c);
    setCrop(defaultCrop());
    setError("");
    setTab("Filters");
    setScreen("edit");
  };
  const pick = async (f: File | undefined) => {
    if (!f) return;
    try { open(await loadPhoto(f)); } catch { setError("That file couldn't be opened. Try a JPG, PNG or a photo from your library."); }
  };

  const storeMixes = (m: Mix[]) => {
    setMixes(m);
    try { localStorage.setItem(STORE, JSON.stringify(m)); } catch { setError("This browser is blocking storage, so mixes won't be kept after you leave."); }
  };

  const save = async () => {
    if (!engine || busy) return;
    setBusy(true);
    setError("");
    await new Promise((r) => setTimeout(r, 40)); // let the button update before the heavy work
    const out = document.createElement("canvas");
    try {
      compose(engine, out, edit, { maxPixels: MAX_PIXELS, tag: "full" });
      const blob = await new Promise<Blob | null>((r) => out.toBlob(r, "image/jpeg", 0.95));
      if (!blob) throw new Error("empty");
      const file = new File([blob], `rewind-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.jpg`, { type: "image/jpeg" });
      setSaved({ url: URL.createObjectURL(blob), file, w: out.width, h: out.height });
    } catch {
      setError("This photo couldn't be saved at full size. Close other tabs and try again.");
    } finally {
      out.width = out.height = 1;
      engine.release("full");
      setBusy(false);
    }
  };
  const closeSaved = () => { if (saved) URL.revokeObjectURL(saved.url); setSaved(null); };
  const canShare = !!saved && typeof navigator.canShare === "function" && navigator.canShare({ files: [saved.file] });

  const chooseLook = (l: Look) => {
    if (l.kind === "filter") return patch({ filter: l.id });
    const was = getLook(style.lens);
    patch({
      lens: l.id,
      // a lens brings its own border and date, unless they were chosen by hand
      frame: l.frame ?? (style.frame === was?.frame ? "none" : style.frame),
      stamp: l.stamp ?? (was?.stamp ? false : style.stamp),
    });
  };
  const clearLens = () => { const was = getLook(style.lens); patch({ lens: null, frame: style.frame === was?.frame ? "none" : style.frame, stamp: was?.stamp ? false : style.stamp }); };

  const active: Record<Tab, boolean> = {
    Filters: !!style.filter, Lens: !!style.lens || style.frame !== "none" || style.stamp, Adjust: Object.values(style.adjust).some(Boolean),
    Overlays: !!style.overlay, Effects: !!style.effect, Crop: crop.rot !== 0 || crop.flip || crop.ratio !== 0 || crop.zoom !== 1, Mixes: false,
  };

  const lookRow = (list: Look[], value: string | null, clear: () => void) => (
    <div className="rw-row" role="group" aria-label="Looks">
      <button className="rw-look" aria-pressed={!value} onClick={clear}><span className="rw-none">None</span><b>Original</b></button>
      {list.map((l, i) => (
        <button key={l.id} className="rw-look" data-gap={i > 0 && list[i - 1].group !== l.group} aria-pressed={value === l.id} onClick={() => chooseLook(l)}>
          <canvas width={120} height={150} ref={(c) => { if (c) thumbs.current.set(l.id, c); else thumbs.current.delete(l.id); }} />
          <b>{l.name}</b>
        </button>
      ))}
    </div>
  );
  const chips = <T extends string>(label: string, list: readonly { id: T; name: string }[], value: T | null, onPick: (v: T | null) => void, none = true) => (
    <div className="rw-chips" role="group" aria-label={label}>
      {none && <button className="rw-chip" aria-pressed={!value} onClick={() => onPick(null)}>None</button>}
      {list.map((o) => <button key={o.id} className="rw-chip" aria-pressed={value === o.id} onClick={() => onPick(o.id)}>{o.name}</button>)}
    </div>
  );

  const input = <input ref={picker} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />;

  if (screen === "camera" && engine)
    return <main className="rw"><Camera engine={engine} style={style} onStyle={setStyle} onShot={open} onClose={() => setScreen(photo ? "edit" : "home")} /></main>;

  if (screen === "home" || !engine || !photo)
    return (
      <main className="rw rw-home" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (engine) pick(e.dataTransfer.files[0]); }}>
        {input}
        <div className="rw-print"><canvas ref={hero} width={900} height={1200} role="img" aria-label="Sample photo shown in changing vintage looks" /></div>
        <div className="rw-intro">
          <h1>Rewind</h1>
          <p>Make today&rsquo;s photo look like you found it in a drawer.</p>
          <div className="rw-actions">
            <button className="rw-main" disabled={!engine} onClick={() => picker.current?.click()}>Choose a photo</button>
            <button className="rw-second" disabled={!engine} onClick={() => setScreen("camera")}>Open camera</button>
          </div>
          <button className="rw-link" disabled={!engine} onClick={() => open(samplePhoto())}>Try it on the sample photo</button>
          {error ? <p className="rw-error" role="alert">{error}</p> : <p className="rw-small">Photos stay on your device.</p>}
        </div>
      </main>
    );

  return (
    <main className="rw rw-edit">
      {input}
      <header className="rw-bar">
        <button className="rw-icon" onClick={() => setScreen("home")} aria-label="Back to start">✕</button>
        <div className="rw-mid">
          <button onClick={() => picker.current?.click()}>New photo</button>
          <button onClick={() => setScreen("camera")}>Camera</button>
          <button onClick={() => { setStyle(plainStyle()); setCrop(defaultCrop()); }}>Reset</button>
        </div>
        <button className="rw-main rw-save" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </header>

      <div className="rw-stage">
        <canvas ref={view} className="rw-view" data-crop={tab === "Crop"} role="img" aria-label="Your photo with the current look"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (tab !== "Crop") return setComparing(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            const b = cropBox(crop, photo.width, photo.height);
            drag.current = { x: e.clientX, y: e.clientY, cx: b.cx, cy: b.cy };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const r = e.currentTarget.getBoundingClientRect(), b = cropBox(crop, photo.width, photo.height);
            const next = { ...crop, cx: d.cx - ((e.clientX - d.x) / r.width) * b.fw * (crop.flip ? -1 : 1), cy: d.cy - ((e.clientY - d.y) / r.height) * b.fh };
            const f = cropBox(next, photo.width, photo.height);
            setCrop({ ...next, cx: f.cx, cy: f.cy });
          }}
          onPointerUp={() => { setComparing(false); drag.current = null; }}
          onPointerCancel={() => { setComparing(false); drag.current = null; }}
          onPointerLeave={() => setComparing(false)} />
        <button className="rw-compare" aria-pressed={comparing} onPointerDown={() => setComparing(true)} onPointerUp={() => setComparing(false)} onPointerLeave={() => setComparing(false)} onPointerCancel={() => setComparing(false)}
          onKeyDown={(e) => (e.key === " " || e.key === "Enter") && setComparing(true)} onKeyUp={() => setComparing(false)} onContextMenu={(e) => e.preventDefault()}>
          {comparing ? "Before" : "Hold to compare"}
        </button>
      </div>
      {error && <p className="rw-error" role="alert">{error}</p>}

      <section className="rw-panel" aria-label={tab}>
        {tab === "Filters" && <>
          {style.filter ? <Slider label="Strength" value={style.filterAmt} onChange={(v) => patch({ filterAmt: v })} /> : <p className="rw-hint">Pick a filter to start.</p>}
          {lookRow(FILTERS, style.filter, () => patch({ filter: null }))}
        </>}
        {tab === "Lens" && <>
          {style.lens ? <Slider label="Strength" value={style.lensAmt} onChange={(v) => patch({ lensAmt: v })} /> : <p className="rw-hint">A lens adds glow, softness and grain. It stacks with a filter.</p>}
          {lookRow(LENSES, style.lens, clearLens)}
          <div className="rw-chips" role="group" aria-label="Border and date">
            <button className="rw-chip rw-date" aria-pressed={style.stamp} onClick={() => patch({ stamp: !style.stamp })}>Date stamp</button>
            {FRAMES.map((f) => <button key={f.id} className="rw-chip" aria-pressed={style.frame === f.id} onClick={() => patch({ frame: f.id })}>{f.id === "none" ? "No border" : f.name}</button>)}
          </div>
        </>}
        {tab === "Adjust" && <>
          <Slider label={ADJUST.find((a) => a.id === knob)!.name} min={ADJUST.find((a) => a.id === knob)!.min} value={style.adjust[knob]} onChange={(v) => patch({ adjust: { ...style.adjust, [knob]: v } })} />
          <div className="rw-chips" role="group" aria-label="Adjustment">
            {ADJUST.map((a) => <button key={a.id} className="rw-chip" data-set={style.adjust[a.id] !== 0} aria-pressed={knob === a.id} onClick={() => setKnob(a.id)}>{a.name}</button>)}
          </div>
        </>}
        {tab === "Overlays" && <>
          {style.overlay ? <Slider label="Strength" value={style.overlayAmt} onChange={(v) => patch({ overlayAmt: v })} /> : <p className="rw-hint">Dust, scratches and light leaks.</p>}
          {chips("Overlay", OVERLAYS, style.overlay, (v) => patch({ overlay: v }))}
        </>}
        {tab === "Effects" && <>
          {style.effect ? <Slider label="Strength" value={style.effectAmt} onChange={(v) => patch({ effectAmt: v })} /> : <p className="rw-hint">Paper, plastic sleeve and tape textures.</p>}
          {chips("Effect", EFFECTS, style.effect, (v) => patch({ effect: v }))}
        </>}
        {tab === "Crop" && <>
          <Slider label="Zoom" value={Math.round((crop.zoom - 1) * 50)} onChange={(v) => setCrop((c) => ({ ...c, zoom: 1 + v / 50 }))} />
          <div className="rw-chips" role="group" aria-label="Turn and shape">
            <button className="rw-chip" onClick={() => setCrop((c) => ({ ...c, rot: ((c.rot + 1) % 4) as 0 | 1 | 2 | 3, cx: 0.5, cy: 0.5 }))}>Rotate</button>
            <button className="rw-chip" aria-pressed={crop.flip} onClick={() => setCrop((c) => ({ ...c, flip: !c.flip }))}>Flip</button>
            {RATIOS.map(([n, r]) => <button key={n} className="rw-chip" aria-pressed={crop.ratio === r} onClick={() => setCrop((c) => ({ ...c, ratio: r, cx: 0.5, cy: 0.5 }))}>{n}</button>)}
          </div>
          <p className="rw-hint">Drag the photo to reposition it.</p>
        </>}
        {tab === "Mixes" && <>
          <form className="rw-mix" onSubmit={(e) => {
            e.preventDefault();
            storeMixes([{ id: crypto.randomUUID?.() ?? String(Date.now()), name: mixName.trim() || `Mix ${mixes.length + 1}`, style }, ...mixes]);
            setMixName("");
          }}>
            <input value={mixName} maxLength={40} onChange={(e) => setMixName(e.target.value)} placeholder="Name this look" aria-label="Mix name" />
            <button className="rw-second">Save mix</button>
          </form>
          {mixes.length ? (
            <ul className="rw-mixes">
              {mixes.map((m) => (
                <li key={m.id}>
                  <button className="rw-chip" onClick={() => setStyle(m.style)}>{m.name}</button>
                  <button className="rw-del" aria-label={`Delete ${m.name}`} onClick={() => storeMixes(mixes.filter((x) => x.id !== m.id))}>✕</button>
                </li>
              ))}
            </ul>
          ) : <p className="rw-hint">Save your current look here, then use it on any photo with one tap.</p>}
        </>}
      </section>

      <nav className="rw-tabs" aria-label="Tools">
        {TABS.map((t) => <button key={t} aria-current={tab === t} data-set={active[t]} onClick={() => setTab(t)}>{t}</button>)}
      </nav>

      {saved && (
        <div className="rw-sheet" role="dialog" aria-modal="true" aria-label="Photo ready" onKeyDown={(e) => e.key === "Escape" && closeSaved()}>
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob, long-press to save on iPhone */}
          <img src={saved.url} alt="Your finished photo" />
          <p className="rw-small">{saved.w} × {saved.h}</p>
          <div className="rw-actions">
            {canShare && <button autoFocus className="rw-main" onClick={() => navigator.share({ files: [saved.file] }).catch(() => {})}>Save or share</button>}
            <a className={canShare ? "rw-second" : "rw-main"} href={saved.url} download={saved.file.name}>Download</a>
            <button className="rw-second" onClick={closeSaved}>Keep editing</button>
          </div>
        </div>
      )}
    </main>
  );
}
