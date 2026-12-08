import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { InputGroupAddon } from "@/components/ui/input-group";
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
export function CitySearch({
  selected,
  onSelect,
  autoFocus = false,
}: {
  selected: LocationSelection | null;
  onSelect: (location: LocationSelection) => void;
  autoFocus?: boolean;
}) {
  const [query, setQuery] = useState(
    selected?.cityId != null ? selected.label : "",
  );
  const debouncedQuery = useDebouncedValue(query, 180);
  const [results, setResults] = useState<City[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [value, setValue] = useState<City | null>(null);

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

  useEffect(() => {
    setQuery(selected?.cityId != null ? selected.label : "");
  }, [selected]);

  useEffect(() => {
    if (selected?.cityId === null) {
      setValue(null);
      return;
    }

    if (selected?.cityId != null) {
      const match = results.find((city) => city.id === selected.cityId);
      if (match) {
        setValue(match);
      }
    }
  }, [selected, results]);

  const handleValueChange = (next: City | null) => {
    setValue(next);
    if (next) {
      onSelect(locationFromCity(next));
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Field>
        <FieldLabel htmlFor="city-search">Search city</FieldLabel>
        <Combobox
          items={results}
          value={value}
          onValueChange={handleValueChange}
          inputValue={query}
          onInputValueChange={(next) => {
            setQuery(next);
            setValue(null);
          }}
          itemToStringLabel={(city) => cityLabel(city)}
          itemToStringValue={(city) => cityLabel(city)}
          filter={() => true}
        >
          <ComboboxInput
            id="city-search"
            placeholder="City, town, or country"
            autoComplete="off"
            autoFocus={autoFocus}
            aria-describedby="city-search-help"
          >
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
          </ComboboxInput>
          <ComboboxContent>
            <ComboboxEmpty>
              No city matches that search. Try another spelling or enter
              coordinates instead.
            </ComboboxEmpty>
            <ComboboxList>
              {(city: City) => (
                <ComboboxItem key={city.id} value={city}>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {city.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {cityDetail(city)}
                    </span>
                  </span>
                  {city.capital && (
                    <Badge variant="outline" className="ml-auto">
                      Capital
                    </Badge>
                  )}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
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
    </div>
  );
}
