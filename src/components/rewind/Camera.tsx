"use client";

import { useEffect, useRef, useState } from "react";
import type { Engine } from "@/lib/rewind/engine";
import { compose, MAX_PIXELS } from "@/lib/rewind/compose";
import { defaultCrop, type Style } from "@/lib/rewind/edit";
import { FILTERS, LENSES } from "@/lib/rewind/looks";

type Props = { engine: Engine; style: Style; onStyle: (s: Style) => void; onShot: (c: HTMLCanvasElement) => void; onClose: () => void };

export default function Camera({ engine, style, onStyle, onShot, onClose }: Props) {
  const view = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const current = useRef(style);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState(false);
  useEffect(() => { current.current = style; }, [style]);

  useEffect(() => {
    let stream: MediaStream | undefined, raf = 0, gone = false;
    const v = video.current!;
    const crop = { ...defaultCrop(), ratio: 3 / 4, flip: facing === "user" };
    let frame = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (v.readyState < 2 || !v.videoWidth || !view.current) return;
      engine.setSource(v);
      compose(engine, view.current, { ...current.current, crop }, { maxPixels: 600_000, tag: "live", seed: (frame++ >> 2) % 60 });
    };
    (async () => {
      setReady(false);
      setError("");
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 2560 }, height: { ideal: 1920 } } });
        if (gone) return stream.getTracks().forEach((t) => t.stop());
        v.srcObject = stream;
        await v.play();
        if (gone) return;
        setReady(true);
        loop();
      } catch (err) {
        if (gone) return;
        const name = (err as Error).name;
        setError(name === "NotAllowedError" ? "Camera access is off. Allow it for this site in your browser settings, or choose a photo instead." : name === "NotFoundError" ? "No camera was found. Choose a photo instead." : "The camera couldn't start. Close other apps using it, or choose a photo instead.");
      }
    })();
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      v.srcObject = null;
      engine.release("live");
    };
  }, [engine, facing]);

  const shoot = () => {
    const v = video.current!;
    const k = Math.min(1, Math.sqrt(MAX_PIXELS / (v.videoWidth * v.videoHeight)));
    // keep the 3:4 area that was on screen, mirrored the same way
    const W = v.videoWidth * k, H = v.videoHeight * k;
    const w = Math.round(Math.min(W, H * 0.75)), h = Math.round(Math.min(H, W / 0.75));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d")!;
    if (facing === "user") { x.translate(w, 0); x.scale(-1, 1); }
    x.drawImage(v, (w - W) / 2, (h - H) / 2, W, H);
    setFlash(true);
    setTimeout(() => onShot(c), 140);
  };

  return (
    <section className="rw-camera" aria-label="Camera">
      <header className="rw-bar">
        <button className="rw-icon" onClick={onClose} aria-label="Close camera">✕</button>
        <span className="rw-rec" data-on={ready}>{ready ? "Live" : error ? "Off" : "Starting"}</span>
        <button className="rw-icon" onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))} aria-label="Switch camera">⟲</button>
      </header>
      <div className="rw-stage">
        {error ? <p className="rw-note" role="alert">{error}</p> : <canvas ref={view} className="rw-live" data-ready={ready} aria-label="Live camera preview" role="img" />}
        <video ref={video} playsInline muted className="rw-video" />
      </div>
      <div className="rw-chips" role="group" aria-label="Look">
        {[...LENSES, ...FILTERS].map((l) => {
          const on = style[l.kind] === l.id;
          return (
            <button key={l.id} className="rw-chip" aria-pressed={on} onClick={() => onStyle({ ...style, filter: null, lens: null, [l.kind]: on ? null : l.id, frame: on || l.kind === "filter" ? "none" : l.frame ?? "none", stamp: !on && !!l.stamp })}>
              {l.name}
            </button>
          );
        })}
      </div>
      <div className="rw-shutter"><button onClick={shoot} disabled={!ready} aria-label="Take photo" /></div>
      {flash && <div className="rw-flash" />}
    </section>
  );
}
