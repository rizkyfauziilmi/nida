import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import {
  BACKEND_CREDITS,
  type Credit,
  FRONTEND_CREDITS,
} from "@/routes/credits-data";

function CreditSection({ title, items }: { title: string; items: Credit[] }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="text-sm font-medium">{title}</h2>
      <ul className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/70 bg-card">
        {items.map((credit) => (
          <li key={credit.name} className="px-4 py-3">
            <h3 className="text-sm font-medium">
              {credit.name}{" "}
              <span className="font-normal text-muted-foreground tabular-nums">
                {credit.version}
              </span>
            </h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {credit.purpose}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              License: {credit.license} · Source: {credit.source}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CreditsRoute() {
  return (
    <div className="flex flex-col gap-5">
      <header>
        <Link
          to="/settings?section=about"
          className="mb-2 inline-flex items-center gap-1 rounded-sm text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to About
        </Link>
        <h1 className="text-xl font-semibold tracking-tight">Credits</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Third-party software and bundled data used by Nida. Each component
          remains under its own license; Nida's license does not replace it.
        </p>
      </header>

      <CreditSection title="Frontend and UI" items={FRONTEND_CREDITS} />
      <CreditSection title="Rust backend" items={BACKEND_CREDITS} />

      <section
        aria-label="Bundled data, audio, and icons"
        className="flex flex-col gap-2"
      >
        <h2 className="text-sm font-medium">Bundled data, audio, and icons</h2>
        <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/70 bg-card">
          <div className="px-4 py-3">
            <h3 className="text-sm font-medium">GeoNames</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Contains GeoNames data from cities15000, admin1CodesASCII, and
              countryInfo. This subset was filtered for Nida and downloaded on
              2026-12-06.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              License: CC BY 4.0 · Source: geonames.org
            </p>
          </div>
          <div className="px-4 py-3">
            <h3 className="text-sm font-medium">Beautiful adhan.ogg</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Recording by Adam-synagda for local desktop Adhan playback.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              License: CC0 1.0 · Source: Wikimedia Commons, File:Beautiful
              adhan.ogg
            </p>
          </div>
          <div className="px-4 py-3">
            <h3 className="text-sm font-medium">Kaaba icon</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Outline icon from Emoji One (Monotone), used in the qibla compass.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              License: CC BY 4.0 · Author: Emoji One · Source:
              shadcn.io/icon/emojione-monotone-kaaba · License text:
              creativecommons.org/licenses/by/4.0/
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
