import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useMessages } from "@/app/language-context";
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
import { useCitySearch } from "@/hooks/queries/locations";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useQueryErrorToast } from "@/hooks/use-query-error-toast";
import { locationFromCity } from "@/lib/domain/onboarding";
import { type City, cityDetail, cityLabel } from "@/lib/ipc/locations";
import type { LocationSelection } from "@/lib/ipc/settings";

export function CitySearch({
  selected,
  onSelect,
  autoFocus = false,
}: {
  selected: LocationSelection | null;
  onSelect: (location: LocationSelection) => void;
  autoFocus?: boolean;
}) {
  const messages = useMessages();
  const [query, setQuery] = useState(
    selected?.cityId != null ? selected.label : "",
  );
  const debouncedQuery = useDebouncedValue(query, 180);
  const search = useCitySearch(debouncedQuery);
  const results = search.isError ? [] : (search.data?.cities ?? []);
  const total = search.isError ? 0 : (search.data?.total ?? 0);
  const loading = search.isFetching;
  const [value, setValue] = useState<City | null>(null);

  useQueryErrorToast(search.error, messages.cities.searchFailed);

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
        <FieldLabel htmlFor="city-search">
          {messages.cities.searchLabel}
        </FieldLabel>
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
            placeholder={messages.cities.searchPlaceholder}
            autoComplete="off"
            autoFocus={autoFocus}
            aria-describedby="city-search-help"
          >
            <InputGroupAddon>
              <Search aria-hidden="true" />
            </InputGroupAddon>
          </ComboboxInput>
          <ComboboxContent>
            <ComboboxEmpty>{messages.cities.empty}</ComboboxEmpty>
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
                      {messages.cities.capital}
                    </Badge>
                  )}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <FieldDescription id="city-search-help">
          {messages.cities.help}
        </FieldDescription>
        <p className="text-xs text-muted-foreground">
          {messages.cities.exclusion}
        </p>
      </Field>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{messages.cities.results}</span>
        <span aria-live="polite">
          {loading
            ? messages.cities.searching
            : messages.cities.matchCount(total)}
        </span>
      </div>

      {loading && results.length === 0 && (
        <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
          <Spinner />
          {messages.cities.loading}
        </div>
      )}
    </div>
  );
}
