"use client";
import { useRef, useState } from "react";
import css from "./events.module.css";

/** Photo grid with a full-screen viewer. The native dialog traps focus, closes on Escape and returns focus to the photo. */
export function Gallery({ photos }: { photos: { url: string; alt: string }[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0);
  const move = (n: number) => setAt((i) => (i + n + photos.length) % photos.length);
  const many = photos.length > 1;
  return (
    <>
      <ul className={css.gallery}>
        {photos.map((p, i) => (
          <li key={i}>
            <button type="button" aria-label={`Open photo ${i + 1} of ${photos.length}${p.alt ? `: ${p.alt}` : ""}`} onClick={() => { setAt(i); dialog.current?.showModal(); }}>
              <img src={p.url} alt="" loading="lazy" />
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className={css.box} aria-label="Photos" onKeyDown={(e) => {
        if (!many) return;
        if (e.key === "ArrowRight") move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}>
        <div className={css.boxInner}>
          <div className={css.boxBar}>
            <span aria-live="polite">Photo {at + 1} of {photos.length}</span>
            <button type="button" onClick={() => dialog.current?.close()}>Close</button>
          </div>
          <div className={css.stage}><img src={photos[at].url} alt={photos[at].alt || `Event photo ${at + 1}`} /></div>
          <div className={css.boxBar}>
            <span>{photos[at].alt}</span>
            {many && <span className={css.boxMoves}><button type="button" onClick={() => move(-1)}>Previous</button><button type="button" onClick={() => move(1)}>Next</button></span>}
          </div>
        </div>
      </dialog>
    </>
  );
}
