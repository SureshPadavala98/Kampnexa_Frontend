import { useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/kampnexa-input";
import { cn } from "@/lib/utils";

export function SearchBar({
  placeholder,
  value,
  onChange,
  onSubmit,
  className,
  ariaLabel,
}: {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  className?: string;
  ariaLabel?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <form
      role="search"
      className={cn("relative", className)}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        onSubmit?.();
      }}
    >
      <Search
        className={cn(
          "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transition-colors",
          focused ? "text-primary" : "text-muted-foreground",
        )}
        aria-hidden
      />
      <Input
        type="search"
        aria-label={ariaLabel ?? "Search"}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="pl-9"
      />
    </form>
  );
}
