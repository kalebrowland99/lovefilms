'use client';

/* eslint-disable @next/next/no-img-element */

/**
 * Pixieset-style client gallery for anonymous vendor portfolios.
 *
 * Design matched to Pixieset's default client gallery:
 * - Slim white header bar, small letter-spaced sans wordmark
 * - Full-bleed cover hero, gallery title centered in an elegant serif,
 *   city/state subtitle in small letter-spaced caps above it
 * - White background, justified photo rows (natural aspect ratios,
 *   tight consistent gutters, square corners, no cards or shadows)
 * - Film shown as a full-width block in the flow, poster + play button,
 *   click to play inline
 * - Full-screen dark lightbox with arrows, close X, and image counter
 *
 * Anonymous by design: only the entry label, city, and state from
 * vendor-portfolios.json are ever rendered. No vendor identity.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

const SERIF = 'var(--font-serif-alt), "Cormorant Garamond", Georgia, serif';
const SANS = 'var(--font-sans), Inter, "Helvetica Neue", Arial, sans-serif';
const INK = '#2b2b2b';
const MUTED = '#8f8f8f';
const HAIRLINE = '#e9e9e9';

type Props = {
  label: string;
  city: string;
  state: string;
  images: string[];
  film: string | null;
  poster: string | null;
};

type Dim = { w: number; h: number };

function useJustifiedRows(images: string[], width: number, targetHeight: number, gutter: number) {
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

  type Row = { height: number; items: { src: string; index: number; width: number }[] };
  const rows: Row[] = [];
  let current: { src: string; index: number; ar: number }[] = [];
  let arSum = 0;

  const flush = (fill: boolean) => {
    if (current.length === 0) return;
    const gaps = gutter * (current.length - 1);
    const height = fill ? (width - gaps) / arSum : targetHeight;
    rows.push({
      height,
      items: current.map((it) => ({ src: it.src, index: it.index, width: it.ar * height })),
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

export default function PixiesetGallery({ label, city, state, images, film, poster }: Props) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [gridWidth, setGridWidth] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);

  const cover = images[0] ?? poster ?? undefined;
  const subtitle = `${city}, ${state}`.toUpperCase();

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setGridWidth(el.clientWidth));
    ro.observe(el);
    setGridWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const targetHeight = gridWidth > 1024 ? 340 : gridWidth > 640 ? 260 : 168;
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

  const scrollToGrid = () =>
    gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div style={{ background: '#fff', color: INK, fontFamily: SANS, minHeight: '100vh' }}>
      <style>{`
        @keyframes tp-scroll-cue { 0%,100% { transform: translateY(0); opacity:.9 } 50% { transform: translateY(8px); opacity:.5 } }
        .tp-fade { animation: tp-fade-in .5s ease both }
        @keyframes tp-fade-in { from { opacity: 0 } to { opacity: 1 } }
      `}</style>

      {/* Slim gallery header, Pixieset style */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: '#fff',
          borderBottom: `1px solid ${HAIRLINE}`,
          height: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 22px',
        }}
      >
        <span
          style={{
            fontSize: 12,
            letterSpacing: '0.32em',
            textTransform: 'uppercase',
            fontWeight: 500,
          }}
        >
          The Love Team
        </span>
        <span
          style={{
            fontSize: 11,
            letterSpacing: '0.22em',
            textTransform: 'uppercase',
            color: MUTED,
          }}
        >
          {label}
        </span>
      </header>

      {cover ? (
        /* Full-bleed cover hero */
        <section
          style={{ position: 'relative', height: 'calc(100svh - 56px)', minHeight: 460, overflow: 'hidden' }}
        >
          <img
            src={cover}
            alt={label}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(rgba(0,0,0,0.18), rgba(0,0,0,0.32))',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              padding: '0 24px',
              color: '#fff',
            }}
          >
            <p
              style={{
                fontSize: 12,
                letterSpacing: '0.38em',
                textTransform: 'uppercase',
                margin: '0 0 18px',
                textIndent: '0.38em',
              }}
            >
              {subtitle}
            </p>
            <h1
              style={{
                fontFamily: SERIF,
                fontWeight: 500,
                fontSize: 'clamp(42px, 6.5vw, 72px)',
                lineHeight: 1.08,
                margin: 0,
              }}
            >
              {label}
            </h1>
            <p
              style={{
                fontFamily: SERIF,
                fontStyle: 'italic',
                fontSize: 'clamp(17px, 2vw, 21px)',
                margin: '16px 0 0',
                opacity: 0.92,
              }}
            >
              Recent wedding work from this member of your local team.
            </p>
          </div>
          <button
            onClick={scrollToGrid}
            aria-label="View gallery"
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 26,
              transform: 'translateX(-50%)',
              background: 'none',
              border: 'none',
              color: '#fff',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
              fontFamily: SANS,
            }}
          >
            <span style={{ fontSize: 10, letterSpacing: '0.3em', textTransform: 'uppercase', textIndent: '0.3em' }}>
              View Gallery
            </span>
            <span style={{ fontSize: 18, lineHeight: 1, animation: 'tp-scroll-cue 2.2s ease-in-out infinite' }}>
              &#8964;
            </span>
          </button>
        </section>
      ) : (
        /* No cover image yet: plain title block on white, Pixieset text page style */
        <section style={{ textAlign: 'center', padding: '88px 24px 24px' }}>
          <p style={{ fontSize: 12, letterSpacing: '0.38em', textTransform: 'uppercase', color: MUTED, margin: '0 0 16px', textIndent: '0.38em' }}>
            {subtitle}
          </p>
          <h1 style={{ fontFamily: SERIF, fontWeight: 500, fontSize: 'clamp(38px, 5vw, 56px)', margin: 0, lineHeight: 1.1 }}>
            {label}
          </h1>
          <p style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 19, color: MUTED, margin: '14px 0 0' }}>
            Recent wedding work from this member of your local team.
          </p>
        </section>
      )}

      {/* Film block, full width in the gallery flow */}
      {film && (
        <div style={{ maxWidth: 1600, margin: '0 auto', padding: `${gutter}px ${gutter}px 0` }}>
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
              style={{ position: 'relative', display: 'block', width: '100%', padding: 0, border: 'none', background: '#000', cursor: 'pointer' }}
            >
              {poster && (
                <img src={poster} alt="Wedding film" style={{ width: '100%', display: 'block' }} />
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
      <main
        ref={gridRef}
        style={{ maxWidth: 1600, margin: '0 auto', padding: gutter, minHeight: images.length ? '50vh' : undefined }}
      >
        {images.length === 0 && !film && (
          <p style={{ textAlign: 'center', color: MUTED, fontFamily: SERIF, fontStyle: 'italic', fontSize: 19, padding: '32px 0 72px' }}>
            We are putting this team member&apos;s wedding portfolio together now. Check back soon.
          </p>
        )}
        {rows?.map((row, ri) => (
          <div key={ri} style={{ display: 'flex', gap: gutter, marginBottom: ri === rows.length - 1 ? 0 : gutter }}>
            {row.items.map((it) => (
              <button
                key={it.src}
                onClick={() => setLightbox(it.index)}
                aria-label={`Open photo ${it.index + 1}`}
                style={{ padding: 0, border: 'none', background: 'none', cursor: 'pointer', display: 'block' }}
              >
                <img
                  src={it.src}
                  alt={`Wedding photo by ${label}`}
                  loading={ri < 2 ? 'eager' : 'lazy'}
                  style={{ width: it.width, height: row.height, objectFit: 'cover', display: 'block' }}
                />
              </button>
            ))}
          </div>
        ))}
      </main>

      {/* Footer, Pixieset keeps this to one quiet line */}
      <footer style={{ textAlign: 'center', padding: '56px 20px 64px' }}>
        <p style={{ fontSize: 11, letterSpacing: '0.3em', textTransform: 'uppercase', color: MUTED, margin: 0, textIndent: '0.3em' }}>
          The Love Team &middot; {subtitle}
        </p>
      </footer>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="tp-fade"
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
              fontFamily: SANS,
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
            style={{ maxWidth: '92vw', maxHeight: '90vh', objectFit: 'contain', display: 'block' }}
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
