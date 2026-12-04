export function GuideBand() {
  return (
    <section className="bg-[#f7f4ef] px-4 py-16 md:py-20">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-[#070707]/50">
          The Wedding Experience Guide
        </p>
        <h2 className="mt-4 font-serif text-3xl leading-tight text-[#070707] md:text-4xl">
          Everything couples ask us, in one place
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-[#070707]/75">
          How we work, who shoots your day, how booking and payment work, and
          what happens from your first call to delivery. Read it before we ever
          get on a call, and come with the good questions.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <a
            href="/guide"
            className="inline-block rounded-full bg-[#070707] px-7 py-3 text-sm text-white transition hover:bg-[#070707]/85 md:text-base"
          >
            Read the guide
          </a>
          <a
            href="/guide.pdf"
            download
            className="inline-block rounded-full border border-[#070707]/40 px-7 py-3 text-sm text-[#070707] transition hover:bg-[#070707] hover:text-white md:text-base"
          >
            Download the PDF
          </a>
        </div>
      </div>
    </section>
  );
}
