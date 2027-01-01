/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import { portfolioByCode } from '@/lib/vendor-portfolios';

export const metadata: Metadata = {
  title: 'New York-area Wedding Portfolio | The Love Team',
  description: 'Wedding photography and film selections from New York City, North Jersey and the Hudson Valley vendor portfolios.',
  robots: { index: false, follow: false, nocache: true },
  other: { 'X-Robots-Tag': 'noindex, nofollow, noarchive' },
};

const collections = [
  { code: 'new-york-city-photo-1', title: 'New York City', order: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  { code: 'newark-north-jersey-photo-video-1', title: 'North Jersey', order: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  { code: 'hudson-valley-team-1', title: 'Hudson Valley', order: Array.from({length: 22}, (_, i) => i + 1) },
];

const films = [
  { name: 'Hudson Valley wedding team', code: 'hudson-valley-team-1' },
  { name: 'New York City portfolio', code: 'new-york-city-photo-1' },
];

export default function NewYorkWeddingPortfolio() {
  return (
    <div className="ny-portfolio">
      <style>{`
        .ny-portfolio { background:#faf9f6; color:#24231f; min-height:100vh; font-family:var(--font-sans),Arial,sans-serif; }
        .ny-portfolio * { box-sizing:border-box; }
        .ny-portfolio header { display:flex; justify-content:center; align-items:center; height:65px; text-transform:uppercase; letter-spacing:.28em; font-size:11px; background:#faf9f6; }
        .ny-hero { min-height:420px; height:clamp(420px,60vh,660px); position:relative; display:grid; place-items:center; text-align:center; isolation:isolate; background:#4c514b; color:white; overflow:hidden; padding:28px; }
        .ny-hero img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center 45%; z-index:-2; }
        .ny-hero:after { content:''; position:absolute; inset:0; z-index:-1; background:linear-gradient(0deg,rgba(0,0,0,.47),rgba(0,0,0,.32)); }
        .ny-portfolio h1,.ny-portfolio h2,.ny-portfolio h3 { font-family:var(--font-serif-alt),Georgia,serif; font-weight:400; margin:0; }
        .ny-hero h1 { font-size:clamp(46px,7.5vw,90px); letter-spacing:-.035em; line-height:.96; text-shadow:0 2px 18px #0004; }
        .ny-hero p { font-size:11px; letter-spacing:.24em; text-transform:uppercase; margin:0 0 20px; }
        .ny-nav { display:flex; align-items:center; justify-content:center; gap:36px; border-bottom:1px solid #dedbd3; background:#faf9f6; position:sticky; top:0; z-index:10; padding:18px 10px; }
        .ny-nav a { color:#3b3b35; font-size:12px; letter-spacing:.11em; text-transform:uppercase; text-decoration:none; padding:4px; }
        .ny-nav a:hover,.ny-nav a:focus-visible { text-decoration:underline; text-underline-offset:6px; }
        .ny-section { max-width:1280px; margin:auto; padding:58px 24px; scroll-margin-top:65px; }
        .ny-heading { text-align:center; max-width:650px; margin:0 auto 36px; }
        .ny-heading h2 { font-size:clamp(38px,5vw,60px); line-height:1.06; }
        .ny-heading p { color:#626056; font-size:14px; line-height:1.7; margin:12px 0 0; }
        .ny-collection { margin:0 0 48px; }
        .ny-collection:last-child { margin:0; }
        .ny-collection h3 { font-size:30px; line-height:1.1; margin-bottom:14px; }
        .ny-grid { columns:3; column-gap:10px; }
        .ny-grid a { display:block; break-inside:avoid; margin:0 0 10px; background:#e8e5de; overflow:hidden; }
        .ny-grid img { width:100%; height:auto; display:block; transition:opacity .2s ease; }
        .ny-grid a:hover img { opacity:.87; }
        .ny-films { border-top:1px solid #dedbd3; }
        .ny-film-grid { display:grid; grid-template-columns:minmax(0,1fr); gap:40px; max-width:1000px; margin:0 auto; }
        .ny-film-grid article { min-width:0; }
        .ny-player { position:relative; width:100%; aspect-ratio:16/9; background:#000; overflow:hidden; isolation:isolate; }
        .ny-player video { position:absolute; inset:0; display:block; width:100%; height:100%; max-width:none; max-height:none; border:0; background:#000; object-fit:contain; }
        .ny-view-film { display:inline-block; font-size:12px; line-height:1.4; color:#39382f; text-decoration:underline; text-underline-offset:4px; margin-top:13px; padding:9px 0; }
        .ny-film-grid h3 { font-size:27px; margin:13px 0 4px; }
        .ny-film-grid p { margin:0; color:#626056; font-size:12px; }
        .ny-footer { border-top:1px solid #dedbd3; text-align:center; padding:38px 24px 48px; color:#626056; font-size:13px; line-height:1.7; }
        .ny-footer p { max-width:570px; margin:0 auto 18px; }
        .ny-footer small { text-transform:uppercase; letter-spacing:.2em; font-size:10px; }
        @media(max-width:700px) {
          .ny-hero { min-height:370px; height:53svh; }
          .ny-hero img { object-position:58% 50%; }
          .ny-section { padding:38px 12px; }
          .ny-grid { columns:2; column-gap:6px; }
          .ny-grid a { margin-bottom:6px; }
          .ny-collection { margin-bottom:32px; }
          .ny-collection h3 { font-size:27px; margin-bottom:10px; }
          .ny-film-grid { grid-template-columns:1fr; gap:28px; }
          .ny-heading { padding:0 8px; margin-bottom:25px; }
          .ny-nav { gap:14px; padding:14px 4px; }
          .ny-nav a { font-size:10px; letter-spacing:.07em; }
          .ny-film-grid { gap:32px; }
          .ny-player { min-height:0; }
        }
        @media(prefers-reduced-motion:reduce) { .ny-grid img { transition:none; } }
      `}</style>
      <header>The Love Team</header>
      <section className="ny-hero">
        <img src="/team-portfolios/new-york-city-photo-1/img-01.jpg" alt="Newlyweds beside a classic car" fetchPriority="high" />
        <div><p>New York-area wedding portfolio</p><h1>Wedding photography &amp; films</h1></div>
      </section>
      <nav className="ny-nav" aria-label="Portfolio sections">
        <a href="#photography">Wedding photos</a>
        <a href="#films">Wedding films</a>
      </nav>
      <main>
        <section id="photography" className="ny-section">
          <div className="ny-heading">
            <h2>Wedding photography</h2>
            <p>A selection of real wedding photographs from our team in New York City, North Jersey and the Hudson Valley. Explore portraits, candid moments, celebrations and wedding details.</p>
          </div>
          {collections.map((collection) => {
            const portfolio = portfolioByCode(collection.code);
            const photos = collection.order.flatMap((number) => portfolio?.images[number - 1] ? [portfolio.images[number - 1]] : []);
            if (!photos.length) return null;
            return <section className="ny-collection" key={collection.code}>
              <h3>{collection.title}</h3>
              <div className="ny-grid">
                {photos.map((src, i) => <a key={src} href={src} target="_blank" rel="noopener noreferrer" aria-label={`View ${collection.title} photo ${i + 1} in full size`}>
                  <img src={src} alt={`Wedding portfolio selection from the ${collection.title} photographer, photo ${i + 1}`} loading="lazy" decoding="async" />
                </a>)}
              </div>
            </section>;
          })}
        </section>
        <section id="films" className="ny-section ny-films">
          <div className="ny-heading">
            <h2>Wedding highlight films</h2>
            <p>Wedding films from our team in the region.</p>
          </div>
          <div className="ny-film-grid">
            {films.map((film) => {
              const portfolio = portfolioByCode(film.code);
              if (!portfolio?.film) return null;
              return <article key={film.code}>
                <div className="ny-player"><video controls playsInline preload="none" poster={portfolio.poster || undefined} src={portfolio.film} aria-label={film.name + ' wedding film'} /></div>
                <h3>{film.name}</h3>
              </article>;
            })}
          </div>
        </section>
      </main>
      <footer className="ny-footer">
        <p>These are examples of work from our team in the region. Your specific photographer and videographer&apos;s portfolios can be reviewed once your wedding team is confirmed.</p>
        <small>The Love Team</small>
      </footer>
    </div>
  );
}
