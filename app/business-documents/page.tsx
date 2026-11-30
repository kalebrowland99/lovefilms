import type { Metadata } from 'next';
import { CanvasHeader } from '@/components/ui/canvas-header';
import { Footer } from '@/components/ui/footer';

export const metadata: Metadata = {
  title: 'Business Documents | The Love Team',
  description:
    'The Love Team LLC — business registration and liability insurance documents. Registered in Tennessee and fully insured.',
};

const DOCS = [
  {
    title: 'Liability Insurance',
    rows: [
      ['Coverage', 'Business Owners Package — general & professional liability'],
      ['Insurance carrier', 'Allmerica Financial Benefit Insurance Company'],
      ['Broker', 'Arthur J. Gallagher & Co.'],
      ['Policy effective', 'September 17, 2026'],
      [
        'Named insured',
        'Issued under our legal name at the time, Your Love Films LLC — the same company, renamed The Love Team LLC in November 2026 (see below)',
      ],
    ],
    link: { href: '/docs/insurance-coverage-authorization.pdf', label: 'View coverage authorization (PDF)' },
    note: 'Need a certificate of insurance for your venue? We will have one sent to them directly — just ask.',
  },
  {
    title: 'Business Registration',
    rows: [
      ['Legal name', 'The Love Team LLC'],
      ['Registered with', 'Tennessee Secretary of State'],
      ['Articles of Amendment filed', 'November 17, 2026 — name change from Your Love Films LLC'],
    ],
    link: { href: '/docs/tn-articles-of-amendment.pdf', label: 'View Articles of Amendment (PDF)' },
    note: null,
  },
  {
    title: 'Form W-9',
    rows: [['Availability', 'Provided to venues and partners on request']],
    link: null,
    note: 'Email hi@yourlovefilms.com and we will send it over.',
  },
];

export default function BusinessDocumentsPage() {
  return (
    <>
      <CanvasHeader />
      <div className="h-[54px] md:h-[103px] bg-[#070707]" />

      <main className="bg-[#f9f9f5] text-[#070707]">
        <section className="px-4 md:px-8 lg:px-10 pt-16 pb-10 md:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-[11px] md:text-sm font-medium uppercase tracking-[0.25em] text-[#070707]/60">
              Business Documents
            </p>
            <h1 className="mt-5 font-serif text-4xl md:text-6xl leading-tight text-[#070707]">
              Registered. Insured. Easy to verify.
            </h1>
            <p className="mt-6 text-lg md:text-xl leading-relaxed text-[#070707]/75">
              The Love Team LLC is a registered Tennessee business and carries full liability
              insurance. Our key documents are below — and if your venue needs a certificate of
              insurance, we will send one directly to them.
            </p>
          </div>
        </section>

        <section className="px-4 md:px-8 lg:px-10 pb-20">
          <div className="mx-auto max-w-4xl flex flex-col gap-6">
            {DOCS.map((doc) => (
              <div
                key={doc.title}
                className="rounded-2xl border border-[#070707]/10 bg-white p-6 md:p-8 shadow-sm"
              >
                <h2 className="font-serif text-2xl md:text-3xl text-[#070707]">{doc.title}</h2>
                <dl className="mt-5 flex flex-col divide-y divide-[#070707]/8">
                  {doc.rows.map(([term, value]) => (
                    <div key={term} className="grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-1 sm:gap-4 py-3">
                      <dt className="text-sm font-medium uppercase tracking-wide text-[#070707]/55">
                        {term}
                      </dt>
                      <dd className="text-base text-[#070707]/85">{value}</dd>
                    </div>
                  ))}
                </dl>
                {doc.link && (
                  <a
                    href={doc.link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center px-5 py-2.5 border border-neutral-300 hover:border-neutral-900 rounded-full font-medium text-sm text-neutral-800 transition-all"
                  >
                    {doc.link.label}
                  </a>
                )}
                {doc.note && (
                  <p className="mt-4 text-sm leading-relaxed text-[#070707]/60">{doc.note}</p>
                )}
              </div>
            ))}

            <p className="text-center text-sm text-[#070707]/55 mt-2">
              Questions about any of this? Email{' '}
              <a href="mailto:hi@yourlovefilms.com" className="underline underline-offset-2">
                hi@yourlovefilms.com
              </a>
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
