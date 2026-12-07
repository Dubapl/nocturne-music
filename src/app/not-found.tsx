import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center text-center">
      <p className="eyebrow">404 · quiet dead air</p>
      <h1 className="display mt-3 text-4xl">This room is empty</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        The page you followed does not exist, or the track has been taken down. Let us walk back to
        something warm.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="rounded-full bg-ink px-4 py-2.5 text-[12px] font-medium text-canvas transition-opacity hover:opacity-90"
        >
          Back home
        </Link>
        <Link
          href="/search"
          className="rounded-full border border-line px-4 py-2.5 text-[12px] text-ink transition-colors hover:border-line-strong"
        >
          Search the catalog
        </Link>
      </div>
    </div>
  );
}
