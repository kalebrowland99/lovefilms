'use client';

/* eslint-disable @next/next/no-img-element */

/**
 * Embedded area portfolio for the lead notes (call summary) pages.
 *
 * Renders an anonymous vendor portfolio (lib/vendor-portfolios.json)
 * directly on the page: the film as a poster + play block that plays
 * inline, then the full photo set in the same justified-grid + lightbox
 * style as the standalone /team-portfolio/<code> page, minus that page's
 * header / cover hero / footer chrome so it sits inside the notes page.
 *
 * Anonymous by design: only the entry label is rendered. No vendor
 * identity ever appears.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

type Props = {
  label: string;
  images: string[];
  film: string | null;
  poster: string | null;
};

type Dim = { w: number; h: number };

function useJustifiedRows(
  images: string[],
  width: number,
  targetHeight: number,
  gutter: number,
) {
  const [dims, setDims] = useState<Dim[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (images.length === 0) {
      setDims([]);
      return;
    }
    Promise.all(
      images.map(
        (src) =>
          new Promise<Dim>((resolve) => {
            const img = new Image();
            img.onload = () =>
              resolve({ w: img.naturalWidth || 3, h: img.naturalHeight || 2 });
            img.onerror = () => resolve({ w: 3, h: 2 });
            img.src = src;
          }),
      ),
    ).then((d) => {
      if (!cancelled) setDims(d);
    });
    return () => {
      cancelled = true;
    };
  }, [images]);

  if (!dims || width <= 0) return null;

  type Row = {
    height: number;
    items: { src: string; index: number; width: number }[];
  };
  const rows: Row[] = [];
  let current: { src: string; index: number; ar: number }[] = [];
  let arSum = 0;

  const flush = (fill: boolean) => {
    if (current.length === 0) return;
    const gaps = gutter * (current.length - 1);
    const height = fill ? (width - gaps) / arSum : targetHeight;
    rows.push({
      height,
      items: current.map((it) => ({
        src: it.src,
        index: it.index,
        width: it.ar * height,
      })),
    });
    current = [];
    arSum = 0;
  };

  images.forEach((src, i) => {
    const ar = dims[i].w / dims[i].h;
    current.push({ src, index: i, ar });
    arSum += ar;
    const rowWidth = arSum * targetHeight + gutter * (current.length - 1);
    if (rowWidth >= width) flush(true);
  });
  flush(false);

  return rows;
}

export function PortfolioEmbed({ label, images, film, poster }: Props) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [gridWidth, setGridWidth] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setGridWidth(el.clientWidth));
    ro.observe(el);
    setGridWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const targetHeight = gridWidth > 640 ? 250 : 160;
  const gutter = gridWidth > 640 ? 8 : 5;
  const rows = useJustifiedRows(images, gridWidth, targetHeight, gutter);

  const close = useCallback(() => setLightbox(null), []);
  const step = useCallback(
    (dir: 1 | -1) =>
      setLightbox((cur) =>
        cur === null ? cur : (cur + dir + images.length) % images.length,
      ),
    [images.length],
  );

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [lightbox, close, step]);

  if (images.length === 0 && !film) return null;

  return (
    <div>
      <style>{`
        .tp-embed-fade { animation: tp-embed-fade-in .5s ease both }
        @keyframes tp-embed-fade-in { from { opacity: 0 } to { opacity: 1 } }
      `}</style>

      {/* Film block, poster + play button, plays inline */}
      {film && (
        <div>
          {playing ? (
            <video
              controls
              autoPlay
              preload="metadata"
              poster={poster ?? undefined}
              style={{ width: '100%', display: 'block', background: '#000' }}
            >
              <source src={film} type="video/mp4" />
            </video>
          ) : (
            <button
              onClick={() => setPlaying(true)}
              aria-label="Play wedding film"
              style={{
                position: 'relative',
                display: 'block',
                width: '100%',
                padding: 0,
                border: 'none',
                background: '#000',
                cursor: 'pointer',
              }}
            >
              {poster && (
                <img
                  src={poster}
                  alt="Wedding film"
                  style={{ width: '100%', display: 'block' }}
                />
              )}
              <span
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'rgba(0,0,0,0.18)',
                }}
              >
                <span
                  style={{
                    width: 84,
                    height: 84,
                    borderRadius: '50%',
                    border: '1.5px solid rgba(255,255,255,0.9)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    fontSize: 26,
                    paddingLeft: 6,
                    background: 'rgba(0,0,0,0.22)',
                  }}
                >
                  &#9654;
                </span>
              </span>
            </button>
          )}
        </div>
      )}

      {/* Justified photo grid */}
      <div ref={gridRef} style={{ marginTop: film ? gutter : 0 }}>
        {rows?.map((row, ri) => (
          <div
            key={ri}
            style={{
              display: 'flex',
              gap: gutter,
              marginBottom: ri === rows.length - 1 ? 0 : gutter,
            }}
          >
            {row.items.map((it) => (
              <button
                key={it.src}
                onClick={() => setLightbox(it.index)}
                aria-label={`Open photo ${it.index + 1}`}
                style={{
                  padding: 0,
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  display: 'block',
                }}
              >
                <img
                  src={it.src}
                  alt={`Wedding photo by ${label}`}
                  loading={ri < 2 ? 'eager' : 'lazy'}
                  style={{
                    width: it.width,
                    height: row.height,
                    objectFit: 'cover',
                    display: 'block',
                  }}
                />
              </button>
            ))}
          </div>
        ))}
      </div>

      <p className="mt-4 text-center font-serif text-2xl">{label}</p>
      <p className="mt-1 text-center text-sm md:text-base tracking-wide text-[#070707]/50">
        Recent weddings from this member of your local team.
      </p>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="tp-embed-fade"
          onClick={close}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(10,10,10,0.96)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              position: 'absolute',
              top: 18,
              left: 22,
              color: 'rgba(255,255,255,0.85)',
              fontSize: 13,
              letterSpacing: '0.14em',
            }}
          >
            {lightbox + 1} / {images.length}
          </span>
          <button
            onClick={close}
            aria-label="Close"
            style={{
              position: 'absolute',
              top: 10,
              right: 16,
              background: 'none',
              border: 'none',
              color: '#fff',
              fontSize: 30,
              lineHeight: 1,
              cursor: 'pointer',
              padding: 8,
            }}
          >
            &times;
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              step(-1);
            }}
            aria-label="Previous photo"
            style={{
              position: 'absolute',
              left: 8,
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              color: 'rgba(255,255,255,0.85)',
              fontSize: 44,
              fontWeight: 200,
              cursor: 'pointer',
              padding: '12px 14px',
            }}
          >
            &#8249;
          </button>
          <img
            src={images[lightbox]}
            alt={`Wedding photo by ${label}`}
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '92vw',
              maxHeight: '90vh',
              objectFit: 'contain',
              display: 'block',
            }}
          />
          <button
            onClick={(e) => {
              e.stopPropagation();
              step(1);
            }}
            aria-label="Next photo"
            style={{
              position: 'absolute',
              right: 8,
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              color: 'rgba(255,255,255,0.85)',
              fontSize: 44,
              fontWeight: 200,
              cursor: 'pointer',
              padding: '12px 14px',
            }}
          >
            &#8250;
          </button>
        </div>
      )}
    </div>
  );
}
