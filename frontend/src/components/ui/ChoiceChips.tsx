import { cn } from "../../utils/cn";

interface ChoiceChipsProps<T extends string> {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  labelFor?: (v: T) => string;
  scroll?: boolean;
}

export function ChoiceChips<T extends string>({ label, options, value, onChange, labelFor, scroll }: ChoiceChipsProps<T>) {
  return (
    <div role="group" aria-label={label} className={cn("flex gap-2", scroll ? "overflow-x-auto p-1 -m-1" : "flex-wrap")}>
      {options.map(opt => (
        <button
          key={opt}
          type="button"
          aria-pressed={opt === value}
          onClick={() => onChange(opt)}
          className={cn(
            "btn flex-none",
            opt === value ? "bg-ink text-white" : "btn-secondary"
          )}
        >
          {labelFor ? labelFor(opt) : opt}
        </button>
      ))}
    </div>
  );
}
