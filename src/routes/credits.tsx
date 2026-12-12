import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { useMessages } from "@/app/language-context";
import { Card } from "@/components/ui/card";
import {
  BACKEND_CREDITS,
  type Credit,
  FRONTEND_CREDITS,
} from "@/routes/credits-data";

function CreditSection({ title, items }: { title: string; items: Credit[] }) {
  const messages = useMessages();

  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
        {title}
      </h2>
      <Card className="gap-0 py-0">
        <ul className="divide-y divide-border/60">
          {items.map((credit) => (
            <li key={credit.name} className="px-5 py-3.5">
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
                {messages.credits.licenseLabel}: {credit.license} ·{" "}
                {messages.credits.sourceLabel}: {credit.source}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}

export function CreditsRoute() {
  const messages = useMessages();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <Link
          to="/settings?section=about"
          className="mb-3 inline-flex items-center gap-1 rounded-sm text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          {messages.credits.backToAbout}
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">
          {messages.credits.title}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {messages.credits.body}
        </p>
      </header>

      <CreditSection
        title={messages.credits.frontend}
        items={FRONTEND_CREDITS}
      />
      <CreditSection title={messages.credits.backend} items={BACKEND_CREDITS} />

      <section
        aria-label={messages.credits.bundledTitle}
        className="flex flex-col gap-2"
      >
        <h2 className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
          {messages.credits.bundledTitle}
        </h2>
        <Card className="gap-0 py-0">
          <div className="divide-y divide-border/60">
            <div className="px-5 py-3.5">
              <h3 className="text-sm font-medium">GeoNames</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {messages.credits.geonamesBody}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {messages.credits.licenseLabel}: CC BY 4.0 ·{" "}
                {messages.credits.sourceLabel}: geonames.org
              </p>
            </div>
            <div className="px-5 py-3.5">
              <h3 className="text-sm font-medium">Beautiful adhan.ogg</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {messages.credits.adhanBody}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {messages.credits.licenseLabel}: CC0 1.0 ·{" "}
                {messages.credits.sourceLabel}: Wikimedia Commons,
                File:Beautiful adhan.ogg
              </p>
            </div>
            <div className="px-5 py-3.5">
              <h3 className="text-sm font-medium">Kaaba icon</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {messages.credits.kaabaBody}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {messages.credits.licenseLabel}: CC BY 4.0 ·{" "}
                {messages.credits.kaabaAuthor} · {messages.credits.sourceLabel}:
                shadcn.io/icon/emojione-monotone-kaaba ·{" "}
                {messages.credits.kaabaLicenseText}
              </p>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
}
