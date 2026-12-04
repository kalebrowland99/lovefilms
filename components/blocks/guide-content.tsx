export function GuideContent() {
  return (
    <main className="min-h-screen bg-[#f7f4ef]">
      <div className="mx-auto w-full max-w-3xl px-3 py-6 md:py-10">
        <div
          className="relative w-full overflow-hidden rounded-lg shadow-[0_2px_8px_0_rgba(63,69,81,0.16)]"
          style={{ height: 0, paddingTop: '129.4118%' }}
        >
          <iframe
            loading="lazy"
            className="absolute left-0 top-0 h-full w-full border-none p-0 m-0"
            src="https://www.canva.com/design/DAHcucotzzk/iGpHoKVFdt5FxXqfFb-0hA/view?embed"
            allowFullScreen
            allow="fullscreen"
            title="The Love Team — Wedding Experience Guide"
          />
        </div>
        <p className="mt-4 text-center text-sm text-[#070707]/60">
          <a
            href="https://www.canva.com/design/DAHcucotzzk/iGpHoKVFdt5FxXqfFb-0hA/view"
            target="_blank"
            rel="noopener"
            className="underline"
          >
            Open the guide full screen
          </a>
        </p>
      </div>
    </main>
  );
}
