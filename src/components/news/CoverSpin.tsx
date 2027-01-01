"use client";

import { useEffect, useRef } from "react";

/**
 * Turns the 3D object on a cover as the pointer moves across it (or a finger is dragged).
 * It draws ready-made frames over the still cover, so the cover works without it.
 * People who ask for less motion or less data only see the still cover.
 */
export function CoverSpin({ folder, frames }: { folder: string; frames: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const area = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!canvas || !area || !ctx || connection?.saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const middle = (frames - 1) / 2;
    const images: HTMLImageElement[] = [];
    let stopped = false;
    let ready = false;
    let raf = 0;
    let now = middle;
    let target = middle;
    let swayStart = 0;

    const draw = () => {
      const low = Math.floor(now);
      const part = now - low;
      ctx.globalAlpha = 1;
      ctx.drawImage(images[low], 0, 0, canvas.width, canvas.height);
      if (part > 0.02 && images[low + 1]) {
        ctx.globalAlpha = part;
        ctx.drawImage(images[low + 1], 0, 0, canvas.width, canvas.height);
      }
    };
    const tick = (time: number) => {
      raf = 0;
      if (swayStart) {
        const t = (time - swayStart) / 2600;
        target = t < 1 ? middle + Math.sin(t * Math.PI * 2) * middle * 0.8 : middle;
        if (t >= 1) swayStart = 0;
      }
      now += (target - now) * 0.14;
      const settled = !swayStart && Math.abs(target - now) < 0.02;
      if (settled) now = target;
      draw();
      // Back in the middle, the sharper still cover takes over.
      canvas.style.opacity = settled && target === middle ? "0" : "1";
      if (!settled) raf = requestAnimationFrame(tick);
    };
    const run = () => {
      if (ready && !raf) raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      const box = area.getBoundingClientRect();
      swayStart = 0;
      // Whole frames only, so it never rests on a blend of two.
      target = Math.round(Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * (frames - 1));
      run();
    };
    const leave = () => {
      target = middle;
      run();
    };

    const load = async () => {
      for (let i = 0; i < frames; i++) {
        const img = new Image();
        img.src = `${folder}/${String(i).padStart(2, "0")}.webp`;
        images.push(img);
      }
      try {
        await Promise.all(images.map((img) => img.decode()));
      } catch {
        return; // The still cover stays.
      }
      if (stopped) return;
      ready = true;
      swayStart = performance.now(); // One gentle turn shows that it moves.
      run();
    };
    if (document.readyState === "complete") void load();
    else window.addEventListener("load", load, { once: true });

    area.addEventListener("pointermove", move);
    area.addEventListener("pointerleave", leave);
    area.addEventListener("pointercancel", leave);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("load", load);
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
      area.removeEventListener("pointercancel", leave);
    };
  }, [folder, frames]);

  return <canvas ref={ref} width={1280} height={720} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0" />;
}
