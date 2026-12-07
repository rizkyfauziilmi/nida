import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { describeError } from "@/lib/errors";
import {
  type City,
  cityDetail,
  cityLabel,
  searchCities,
} from "@/lib/locations";
import { locationFromCity } from "@/lib/onboarding";
import type { LocationSelection } from "@/lib/settings";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";

export function CitySearch({
  selected,
  onSelect,
}: {
  selected: LocationSelection | null;
  onSelect: (location: LocationSelection) => void;
}) {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 180);
  const [results, setResults] = useState<City[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    searchCities(debouncedQuery)
      .then((result) => {
        if (active) {
          setResults(result.cities);
          setTotal(result.total);
          setLoading(false);
        }
      })
      .catch((searchError: unknown) => {
        if (active) {
          setResults([]);
          setTotal(0);
          setError(describeError(searchError));
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  return (
    <div className="flex flex-col gap-3">
      <Field>
        <FieldLabel htmlFor="city-search">Search city</FieldLabel>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="city-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="City, town, or country"
            autoComplete="off"
            className="pl-8"
            aria-describedby="city-search-help"
          />
        </div>
        <FieldDescription id="city-search-help">
          Search is offline. It covers capitals, major world cities, and a
          selection of smaller towns.
        </FieldDescription>
        <p className="text-xs text-muted-foreground">
          Cities in Israel are not listed as a stand against occupation. You can
          still enter coordinates manually.
        </p>
      </Field>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>Results</span>
        <span aria-live="polite">
          {loading
            ? "Searching…"
            : `${total} ${total === 1 ? "match" : "matches"}`}
        </span>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {!error && loading && results.length === 0 && (
        <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
          <Spinner />
          Loading cities…
        </div>
      )}

      {!loading && !error && results.length === 0 && (
        <p className="py-6 text-sm text-muted-foreground">
          No city matches that search. Try another spelling or enter coordinates
          instead.
        </p>
      )}

      {results.length > 0 && (
        <ul className="max-h-72 overflow-y-auto rounded-lg border border-border/70">
          {results.map((city) => {
            const isSelected = selected?.cityId === city.id;

            return (
              <li
                key={city.id}
                className="border-b border-border/60 last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => onSelect(locationFromCity(city))}
                  aria-label={`Select ${cityLabel(city)}`}
                  aria-pressed={isSelected}
                  className={cn(
                    "flex w-full items-start justify-between gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none",
                    isSelected && "bg-secondary",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {city.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {cityDetail(city)}
                    </span>
                  </span>
                  {city.capital && (
                    <Badge variant="outline" className="mt-0.5">
                      Capital
                    </Badge>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
