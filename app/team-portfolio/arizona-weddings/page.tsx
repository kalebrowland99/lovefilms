/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import { portfolioByCode } from '@/lib/vendor-portfolios';

export const metadata: Metadata = {
  title: 'Arizona Wedding Portfolio | The Love Team',
  description: 'A curated wedding photography collection from our Arizona-area portfolio.',
  robots: { index: false, follow: false, nocache: true },
  other: { 'X-Robots-Tag': 'noindex, nofollow, noarchive' },
};

export default async function ArizonaWeddingPortfolio({ searchParams }: { searchParams: Promise<{ for?: string | string[] }> }) {
  const params = await searchParams;
  const requestedName = typeof params.for === 'string' ? params.for.trim().slice(0, 60) : '';
  const name = /^[\p{L}\p{M}' -]+$/u.test(requestedName) ? requestedName : '';
  const photos = portfolioByCode('sedona-photo-1')?.images ?? [];
  return (
    <main className="az-portfolio">
      <style>{`
        .az-portfolio { background:#faf9f6; color:#282721; min-height:100vh; font-family:var(--font-sans),Arial,sans-serif; }
        .az-portfolio * { box-sizing:border-box; }
        .az-portfolio h1,.az-portfolio h2 { font-family:var(--font-serif-alt),Georgia,serif; font-weight:400; letter-spacing:-.035em; margin:0; }
        .az-brand { height:66px; display:grid; place-items:center; text-transform:uppercase; letter-spacing:.28em; font-size:11px; border-bottom:1px solid #e3dfd6; }
        .az-hero { max-width:1220px; margin:auto; display:grid; grid-template-columns:1fr 1fr; gap:0; padding:30px 26px; align-items:stretch; }
        .az-intro { display:flex; flex-direction:column; align-items:flex-start; justify-content:center; padding:clamp(26px,5vw,76px); background:#eeebe2; }
        .az-kicker { margin:0 0 20px; color:#60594c; text-transform:uppercase; letter-spacing:.18em; font-size:11px; }
        .az-intro h1 { font-size:clamp(48px,6.5vw,93px); line-height:.96; max-width:570px; }
        .az-intro p:not(.az-kicker) { font-size:15px; line-height:1.75; max-width:390px; color:#5b574d; margin:22px 0 26px; }
        .az-cta { display:inline-block; padding:13px 20px; border:1px solid #514d42; color:#292820; text-decoration:none; font-size:12px; letter-spacing:.08em; }
        .az-cta:hover,.az-cta:focus-visible { background:#292820; color:white; }
        .az-hero-photo { min-height:470px; position:relative; overflow:hidden; background:#ddd9cd; }
        .az-hero-photo img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center 50%; }
        .az-nav { display:flex; gap:26px; justify-content:center; align-items:center; padding:18px 12px; background:#faf9f6; border-top:1px solid #e3dfd6; border-bottom:1px solid #e3dfd6; position:sticky; top:0; z-index:2; }
        .az-nav a { text-decoration:none; text-transform:uppercase; letter-spacing:.12em; font-size:11px; color:#504d44; padding:4px 0; }
        .az-nav a:hover,.az-nav a:focus-visible { text-decoration:underline; text-underline-offset:5px; }
        .az-section { max-width:1220px; margin:0 auto; padding:60px 26px; scroll-margin-top:65px; }
        .az-heading { text-align:center; max-width:620px; margin:0 auto 35px; }
        .az-heading h2 { font-size:clamp(37px,5vw,60px); line-height:1.03; }
        .az-heading p { margin:15px auto 0; max-width:520px; color:#68635a; font-size:14px; line-height:1.7; }
        .az-gallery { column-count:3; column-gap:12px; }
        .az-gallery a { display:block; break-inside:avoid; margin:0 0 12px; overflow:hidden; background:#e9e6df; }
        .az-gallery img { display:block; width:100%; height:auto; transition:opacity .15s ease; }
        .az-gallery a:hover img { opacity:.86; }
        .az-film-section { border-top:1px solid #e3dfd6; padding-bottom:44px; }
        .az-pending { width: min(100%,560px); margin:0 auto; padding:22px 24px; border:1px solid #e3dfd6; color:#625e53; font-size:14px; line-height:1.6; text-align:center; }
        .az-footer { text-align:center; color:#696359; font-size:12px; line-height:1.7; padding:30px 24px 40px; border-top:1px solid #e3dfd6; }
        .az-footer p { max-width:580px; margin:0 auto 16px; }
        .az-footer small { text-transform:uppercase; letter-spacing:.2em; font-size:10px; }
        @media (max-width:720px) { .az-hero { grid-template-columns:1fr; padding:14px; } .az-intro { padding:38px 25px; } .az-hero-photo { min-height:330px; } .az-gallery { column-count:2; column-gap:8px; } .az-gallery a { margin-bottom:8px; } .az-section { padding:42px 14px; } .az-nav { gap:24px; } }
        @media (prefers-reduced-motion:reduce) { .az-gallery img { transition:none; } }
      `}</style>
      <header className="az-brand">The Love Team</header>
      <section className="az-hero">
        <div className="az-intro">
          <p className="az-kicker">{name ? `Curated for ${name}` : 'A curated collection'}</p>
          <h1>Love in<br />Arizona.</h1>
          <p>A little inspiration for your wedding day — beautiful portraits, meaningful moments, and the joy of celebrating with the people you love.</p>
          <a className="az-cta" href="#photography">Explore photography</a>
        </div>
        <div className="az-hero-photo">{photos[0] && <img src={photos[0]} alt="A wedding celebration in the Arizona desert" fetchPriority="high" />}</div>
      </section>
      <nav className="az-nav" aria-label="Portfolio sections">
        <a href="#photography">Photography</a>
        <a href="#films">Wedding films</a>
      </nav>
      <section id="photography" className="az-section">
        <div className="az-heading">
          <h2>Wedding photography</h2>
          <p>A selection from our Sedona-area photography portfolio.</p>
        </div>
        <div className="az-gallery">
          {photos.map((src, i) => (
            <a href={src} key={src} target="_blank" rel="noreferrer" aria-label={`View wedding photograph ${i + 1} in full size`}>
              <img src={src} alt={`Arizona wedding photograph ${i + 1}`} loading="lazy" />
            </a>
          ))}
        </div>
      </section>
      <section id="films" className="az-section az-film-section">
        <div className="az-heading">
          <h2>Wedding films</h2>
          <p>Full-length 5–7 minute highlight films, with an emphasis on the celebration, dancing, speeches and meaningful traditions.</p>
        </div>
        <div className="az-pending">Arizona highlight film examples are not yet available in this preview.</div>
      </section>
      <footer className="az-footer">
        <p>Portfolio examples illustrate styles of coverage; your wedding-day team will be confirmed separately.</p>
        <small>The Love Team</small>
      </footer>
    </main>
  );
}
