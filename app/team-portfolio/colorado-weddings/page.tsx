/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import { portfolioByCode } from '@/lib/vendor-portfolios';
import { GALLERIES } from '@/lib/galleries';
import Image from 'next/image';

export const metadata: Metadata = {
  title: 'Colorado-area Wedding Portfolio | The Love Team',
  description: 'Wedding photography selections from photographers serving Colorado and finished Love Team wedding highlights.',
  robots: { index: false, follow: false, nocache: true },
  other: { 'X-Robots-Tag': 'noindex, nofollow, noarchive' },
};

const collections = [
  { code: 'boulder-photo-1', title: 'Boulder area', order: [9, 5, 1, 3, 4, 6, 7, 8, 10, 11, 12, 2] },
  { code: 'colorado-springs-photo-1', title: 'Colorado Springs area', order: [3, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16] },
  { code: 'aspen-vail-photo-1', title: 'Aspen & Vail area', order: [3, 9, 11, 12] },
  { code: 'denver-photo-1', title: 'Denver area', order: [7, 8, 9, 10, 11, 12, 3, 5] },
];

const additionalGalleries = [
  { slug: 'noelle-and-grant', title: 'After dark' },
  { slug: 'sienna-and-callum', title: 'Open sky' },
];

function GalleryGrid({ photos, label, offset = 0 }: { photos: string[]; label: string; offset?: number }) {
  return <div className="co-grid">{photos.map((src, i) => <a key={src} href={src} target="_blank" rel="noopener noreferrer" aria-label={`${label}, view photo ${i + offset + 1} in full size`}>
    <Image src={src} alt={`${label}, photograph ${i + offset + 1}`} width={1600} height={2400} sizes="(max-width: 700px) 50vw, (max-width: 1280px) 33vw, 420px" loading="lazy" />
  </a>)}</div>;
}

const films = [
  { name: 'Nelly & Jeremiah', id: '1X3-8OmVdMGG-AAzVnapd2IhE8lokXFeB' },
  { name: 'Rebecca & David', id: '1UiYb1t-FMJlyc5J8Ib7jffmWcbTFfQBb' },
];

export default function ColoradoWeddingPortfolio() {
  return (
    <div className="co-portfolio">
      <style>{`
        .co-portfolio { background:#faf9f6; color:#24231f; min-height:100vh; font-family:var(--font-sans),Arial,sans-serif; }
        .co-portfolio * { box-sizing:border-box; }
        .co-portfolio header { display:flex; justify-content:center; align-items:center; height:65px; text-transform:uppercase; letter-spacing:.28em; font-size:11px; background:#faf9f6; }
        .co-hero { min-height:420px; height:clamp(420px,60vh,660px); position:relative; display:grid; place-items:center; text-align:center; isolation:isolate; background:#4c514b; color:white; overflow:hidden; padding:28px; }
        .co-hero img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center 45%; z-index:-2; }
        .co-hero:after { content:''; position:absolute; inset:0; z-index:-1; background:linear-gradient(0deg,rgba(0,0,0,.46),rgba(0,0,0,.20)); }
        .co-portfolio h1,.co-portfolio h2,.co-portfolio h3 { font-family:var(--font-serif-alt),Georgia,serif; font-weight:400; margin:0; }
        .co-hero h1 { font-size:clamp(46px,7.5vw,90px); letter-spacing:-.035em; line-height:.96; text-shadow:0 2px 18px #0004; }
        .co-hero p { font-size:11px; letter-spacing:.24em; text-transform:uppercase; margin:0 0 20px; }
        .co-nav { display:flex; align-items:center; justify-content:center; gap:36px; border-bottom:1px solid #dedbd3; background:#faf9f6; position:sticky; top:0; z-index:10; padding:18px 10px; }
        .co-nav a { color:#3b3b35; font-size:12px; letter-spacing:.11em; text-transform:uppercase; text-decoration:none; padding:4px; }
        .co-nav a:hover,.co-nav a:focus-visible { text-decoration:underline; text-underline-offset:6px; }
        .co-section { max-width:1280px; margin:auto; padding:58px 24px; scroll-margin-top:65px; }
        .co-heading { text-align:center; max-width:650px; margin:0 auto 36px; }
        .co-heading h2 { font-size:clamp(38px,5vw,60px); line-height:1.06; }
        .co-heading p { color:#626056; font-size:14px; line-height:1.7; margin:12px 0 0; }
        .co-collection { margin:0 0 48px; }
        .co-collection:last-child { margin:0; }
        .co-collection h3 { font-size:30px; line-height:1.1; margin-bottom:14px; }
        .co-grid { columns:3; column-gap:10px; }
        .co-grid a { display:block; break-inside:avoid; margin:0 0 10px; background:#e8e5de; overflow:hidden; }
        .co-grid img { width:100%; height:auto; display:block; transition:opacity .2s ease; }
        .co-grid a:hover img { opacity:.87; }
        .co-films { border-top:1px solid #dedbd3; }
        .co-film-grid { display:grid; grid-template-columns:minmax(0,1fr); gap:40px; max-width:1000px; margin:0 auto; }
        .co-film-grid article { min-width:0; }
        .co-player { position:relative; width:100%; aspect-ratio:16/9; background:#000; overflow:hidden; isolation:isolate; }
        .co-player iframe { position:absolute; inset:0; display:block; width:100%; height:100%; max-width:none; max-height:none; border:0; background:#000; }
        .co-view-film { display:inline-block; font-size:12px; line-height:1.4; color:#39382f; text-decoration:underline; text-underline-offset:4px; margin-top:13px; padding:9px 0; }
        .co-extra { border-top:1px solid #dedbd3; }
        .co-collection .co-count { color:#626056; font-size:13px; margin:0 0 14px; }
        .co-expand { margin:12px 0 0; }
        .co-expand summary { width:fit-content; font-size:12px; cursor:pointer; padding:12px 18px; border:1px solid #aaa59a; margin:0 auto 18px; color:#303026; }
        .co-expand .co-close-copy { display:none; }
        .co-expand[open] .co-close-copy { display:inline; }
        .co-expand[open] .co-open-copy { display:none; }
        .co-grid img { aspect-ratio:auto; }
        .co-film-grid h3 { font-size:27px; margin:13px 0 4px; }
        .co-film-grid p { margin:0; color:#626056; font-size:12px; }
        .co-footer { border-top:1px solid #dedbd3; text-align:center; padding:38px 24px 48px; color:#626056; font-size:13px; line-height:1.7; }
        .co-footer p { max-width:570px; margin:0 auto 18px; }
        .co-footer small { text-transform:uppercase; letter-spacing:.2em; font-size:10px; }
        @media(max-width:700px) {
          .co-hero { min-height:370px; height:53svh; }
          .co-hero img { object-position:58% 50%; }
          .co-section { padding:38px 12px; }
          .co-grid { columns:2; column-gap:6px; }
          .co-grid a { margin-bottom:6px; }
          .co-collection { margin-bottom:32px; }
          .co-collection h3 { font-size:27px; margin-bottom:10px; }
          .co-film-grid { grid-template-columns:1fr; gap:28px; }
          .co-heading { padding:0 8px; margin-bottom:25px; }
          .co-nav { gap:14px; padding:14px 4px; }
          .co-nav a { font-size:10px; letter-spacing:.07em; }
          .co-film-grid { gap:32px; }
          .co-player { min-height:0; }
        }
        @media(prefers-reduced-motion:reduce) { .co-grid img { transition:none; } }
      `}</style>
      <header>The Love Team</header>
      <section className="co-hero">
        <img src="/team-portfolios/boulder-photo-1/img-05.jpg" alt="Bride and groom sharing a first look in the mountains" fetchPriority="high" />
        <div><p>Colorado-area wedding portfolio</p><h1>Wedding photography &amp; films</h1></div>
      </section>
      <nav className="co-nav" aria-label="Portfolio sections">
        <a href="#photography">Colorado photos</a>
        <a href="#galleries">Wedding galleries</a>
        <a href="#films">Wedding films</a>
      </nav>
      <main>
        <section id="photography" className="co-section">
          <div className="co-heading">
            <h2>Wedding photography</h2>
            <p>Selected photography from photographers serving Colorado, featuring mountain portraits, candid moments and wedding details.</p>
          </div>
          {collections.map((collection) => {
            const portfolio = portfolioByCode(collection.code);
            const photos = collection.order.flatMap((number) => portfolio?.images[number - 1] ? [portfolio.images[number - 1]] : []);
            if (!photos.length) return null;
            return <section className="co-collection" key={collection.code}>
              <h3>{collection.title}</h3>
              <div className="co-grid">
                {photos.map((src, i) => <a key={src} href={src} target="_blank" rel="noopener noreferrer" aria-label={`View ${collection.title} photo ${i + 1} in full size`}>
                  <img src={src} alt={`Wedding portfolio selection from the ${collection.title} photographer, photo ${i + 1}`} loading="lazy" decoding="async" />
                </a>)}
              </div>
            </section>;
          })}
        </section>
        <section id="films" className="co-section co-films">
          <div className="co-heading">
            <h2>Wedding highlight films</h2>
            <p>Two finished wedding highlights from The Love Team&apos;s film portfolio.</p>
          </div>
          <div className="co-film-grid">
            {films.map((film) => <article key={film.id}>
              <div className="co-player"><iframe width="960" height="540" loading="lazy" title={`${film.name} wedding highlight film`} src={`https://drive.google.com/file/d/${film.id}/preview`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="no-referrer" /></div>
              <h3>{film.name}</h3><p>Complete highlight film</p>
              <a className="co-view-film" href={`https://drive.google.com/file/d/${film.id}/view`} target="_blank" rel="noopener noreferrer" aria-label={`Open ${film.name} in a full-size video player`}>Open full-size film</a>
            </article>)}
          </div>
        </section>
        <section id="galleries" className="co-section co-extra">
          <div className="co-heading">
            <h2>More wedding galleries</h2>
            <p>Browse two larger wedding photography collections from The Love Team&apos;s existing portfolio.</p>
          </div>
          {additionalGalleries.map((entry) => {
            const gallery = GALLERIES.find((item) => item.slug === entry.slug);
            if (!gallery) return null;
            const ordered = [gallery.cover, ...gallery.photos.filter((src) => src !== gallery.cover)];
            const preview = ordered.slice(0, 12);
            const remaining = ordered.slice(12);
            return <section key={gallery.slug} className="co-collection">
              <h3>{entry.title}</h3>
              <p className="co-count">{ordered.length} photographs</p>
              <GalleryGrid photos={preview} label={entry.title} />
              {remaining.length > 0 && <details className="co-expand">
                <summary><span className="co-open-copy">View all {ordered.length} photos</span><span className="co-close-copy">Show fewer photos</span></summary>
                <GalleryGrid photos={remaining} label={entry.title} offset={preview.length} />
              </details>}
            </section>;
          })}
        </section>
      </main>
      <footer className="co-footer">
        <p>These are portfolio selections. Your assigned photographer and videographer&apos;s galleries and films can be reviewed once your wedding team is confirmed.</p>
        <small>The Love Team</small>
      </footer>
    </div>
  );
}
