import { useMessages } from "@/app/language-context";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";

export function TimezoneCombobox({
  id,
  value,
  onChange,
  timezones,
  disabled = false,
  invalid = false,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  timezones: string[];
  disabled?: boolean;
  invalid?: boolean;
}) {
  const messages = useMessages();

  return (
    <Combobox
      items={timezones}
      value={value}
      onValueChange={(next) => {
        if (typeof next === "string") {
          onChange(next);
        }
      }}
      itemToStringLabel={(timezone) => timezone}
      itemToStringValue={(timezone) => timezone}
    >
      <ComboboxInput
        id={id}
        className="w-full"
        placeholder={
          disabled
            ? messages.manualLocation.timezonesLoading
            : messages.manualLocation.timezonesSearch
        }
        showClear
        disabled={disabled}
        aria-invalid={invalid || undefined}
      />
      <ComboboxContent>
        <ComboboxEmpty>{messages.manualLocation.timezonesEmpty}</ComboboxEmpty>
        <ComboboxList>
          {(timezone: string) => (
            <ComboboxItem key={timezone} value={timezone}>
              {timezone}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
