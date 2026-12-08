import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";

type Credit = {
  name: string;
  version: string;
  purpose: string;
  license: string;
  source: string;
};

const FRONTEND_CREDITS: Credit[] = [
  {
    name: "React and React DOM",
    version: "19.3.1",
    purpose: "Frontend rendering and components.",
    license: "MIT",
    source: "react.dev · github.com/facebook/react",
  },
  {
    name: "React Router",
    version: "8.5.3",
    purpose: "In-app navigation.",
    license: "MIT",
    source: "github.com/remix-run/react-router",
  },
  {
    name: "Tauri JavaScript API",
    version: "2.13.0",
    purpose: "Frontend-to-backend application commands.",
    license: "Apache-2.0 OR MIT",
    source: "github.com/tauri-apps/tauri",
  },
  {
    name: "Base UI",
    version: "1.9.0",
    purpose: "Accessible UI primitives.",
    license: "MIT",
    source: "base-ui.com · github.com/mui/base-ui",
  },
  {
    name: "Class Variance Authority",
    version: "0.7.1",
    purpose: "Component variant styling.",
    license: "Apache-2.0",
    source: "github.com/joe-bell/cva",
  },
  {
    name: "cn",
    version: "0.5.2",
    purpose: "Class-name utility used by UI components.",
    license: "MIT",
    source: "github.com/shadcn-ui/cn",
  },
  {
    name: "Lucide React",
    version: "1.87.0",
    purpose: "Application icons.",
    license: "ISC",
    source: "lucide.dev · github.com/lucide-icons/lucide",
  },
  {
    name: "Geist Variable",
    version: "5.3.0",
    purpose: "Bundled typeface.",
    license: "OFL-1.1",
    source: "fontsource.org/fonts/geist · github.com/fontsource/font-files",
  },
  {
    name: "shadcn/ui",
    version: "4.24.0",
    purpose: "UI component and style foundation.",
    license: "MIT",
    source: "ui.shadcn.com · github.com/shadcn-ui/ui",
  },
  {
    name: "Tailwind CSS",
    version: "4.3.5",
    purpose: "Utility-first styling.",
    license: "MIT",
    source: "tailwindcss.com · github.com/tailwindlabs/tailwindcss",
  },
  {
    name: "tw-animate-css",
    version: "1.4.0",
    purpose: "CSS animation utilities.",
    license: "MIT",
    source: "github.com/Wombosvideo/tw-animate-css",
  },
];

const BACKEND_CREDITS: Credit[] = [
  {
    name: "Tauri",
    version: "2.13.0",
    purpose: "Desktop application framework.",
    license: "Apache-2.0 OR MIT",
    source: "tauri.app · github.com/tauri-apps/tauri",
  },
  {
    name: "tauri-plugin-store",
    version: "2.5.1",
    purpose: "Local settings persistence.",
    license: "Apache-2.0 OR MIT",
    source: "github.com/tauri-apps/plugins-workspace",
  },
  {
    name: "tauri-plugin-single-instance",
    version: "2.5.5",
    purpose: "Single-instance application behavior.",
    license: "Apache-2.0 OR MIT",
    source: "github.com/tauri-apps/plugins-workspace",
  },
  {
    name: "tauri-plugin-autostart",
    version: "2.7.0",
    purpose: "Launch-at-login integration.",
    license: "Apache-2.0 OR MIT",
    source: "github.com/tauri-apps/plugins-workspace",
  },
  {
    name: "tauri-plugin-notification",
    version: "2.8.1",
    purpose: "Native prayer reminders.",
    license: "Apache-2.0 OR MIT",
    source: "github.com/tauri-apps/plugins-workspace",
  },
  {
    name: "tauri-plugin-opener",
    version: "2.5.3",
    purpose: "Open bug and feature reports in the default browser.",
    license: "Apache-2.0 OR MIT",
    source: "github.com/tauri-apps/plugins-workspace",
  },
  {
    name: "Rodio",
    version: "0.21.1",
    purpose: "Local Adhan playback and volume control.",
    license: "MIT OR Apache-2.0",
    source: "github.com/RustAudio/rodio",
  },
  {
    name: "mawaqit",
    version: "0.5.0",
    purpose: "Local prayer-time calculations.",
    license: "MIT",
    source: "github.com/sniper1720/mawaqit",
  },
  {
    name: "chrono",
    version: "0.4.45",
    purpose: "Date and time handling.",
    license: "MIT OR Apache-2.0",
    source: "github.com/chronotope/chrono",
  },
  {
    name: "chrono-tz",
    version: "0.10.4",
    purpose: "IANA timezone data and conversions.",
    license: "MIT OR Apache-2.0",
    source: "github.com/chronotope/chrono-tz",
  },
  {
    name: "serde",
    version: "1.0.229",
    purpose: "Typed data serialization.",
    license: "MIT OR Apache-2.0",
    source: "github.com/serde-rs/serde",
  },
  {
    name: "serde_json",
    version: "1.0.154",
    purpose: "JSON settings and IPC serialization.",
    license: "MIT OR Apache-2.0",
    source: "github.com/serde-rs/json",
  },
];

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
