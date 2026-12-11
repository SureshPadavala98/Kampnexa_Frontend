import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, ChevronDown, Loader2, Plus, PlusCircle } from "lucide-react";
import {
  createCollege,
  extractCitiesForState,
  extractStates,
  getColleges,
  getLocations,
} from "@/services/collegeService";
import type { College, StateWithCities } from "@/types/student";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input, Select } from "@/components/ui/kampnexa-input";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import { errorMessage } from "@/lib/apiClient";
import { cn } from "@/lib/utils";

const ALLOWED_STATES = ["Andhra Pradesh", "Telangana"] as const;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

interface PickerItem {
  id: string;
  label: string;
  searchValue: string;
  meta?: string;
  badge?: string;
}

/**
 * Searchable picker that renders an anchored Popover on desktop and a bottom-sheet
 * Drawer on mobile, keeping long lists and names bounded within the viewport.
 */
function ResponsiveSelectPicker({
  id,
  isMobile,
  disabled,
  triggerLabel,
  hasValue,
  searchPlaceholder,
  emptyText,
  drawerTitle,
  drawerDescription,
  items,
  selectedId,
  onSelectItem,
  otherLabel,
  isOtherSelected,
  onSelectOther,
  popoverAlign = "start",
  popoverWidthClass = "w-[var(--radix-popover-trigger-width)]",
}: {
  id: string;
  isMobile: boolean;
  disabled?: boolean;
  triggerLabel: string;
  hasValue: boolean;
  searchPlaceholder: string;
  emptyText: string;
  drawerTitle: string;
  drawerDescription: string;
  items: PickerItem[];
  selectedId: string;
  onSelectItem: (id: string) => void;
  otherLabel: string;
  isOtherSelected: boolean;
  onSelectOther: () => void;
  popoverAlign?: "start" | "center" | "end";
  popoverWidthClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (disabled && open) {
      setOpen(false);
      setSearch("");
    }
  }, [disabled, open]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) setSearch("");
  };

  const triggerButton = (
    <button
      id={id}
      type="button"
      role="combobox"
      aria-expanded={open}
      aria-haspopup="listbox"
      disabled={disabled}
      className={cn(
        "flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-input bg-background px-3 py-2 text-left text-sm transition-colors focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50",
        hasValue ? "text-foreground" : "text-muted-foreground",
      )}
    >
      <span className="min-w-0 flex-1 truncate">{triggerLabel}</span>
      <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  );

  const commandContent = (
    <Command shouldFilter className="bg-popover">
      <CommandInput
        value={search}
        onValueChange={setSearch}
        placeholder={searchPlaceholder}
        autoFocus={!isMobile}
        className="h-11 text-base sm:h-10 sm:text-sm"
      />
      <CommandList
        className={cn(
          "overflow-y-auto overscroll-contain p-1",
          isMobile
            ? "max-h-[48dvh]"
            : "max-h-[min(280px,var(--radix-popover-content-available-height,280px))]",
        )}
      >
        <CommandEmpty className="px-4 py-6 text-center text-sm text-muted-foreground">
          {emptyText}
        </CommandEmpty>
        {items.length ? (
          <CommandGroup>
            {items.map((item) => {
              const isSelected = !isOtherSelected && item.id === selectedId;
              return (
                <CommandItem
                  key={item.id}
                  value={item.searchValue}
                  onSelect={() => {
                    setSearch("");
                    setOpen(false);
                    onSelectItem(item.id);
                  }}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-sm sm:py-2",
                    isSelected && "bg-primary/10 text-foreground",
                  )}
                >
                  <Check
                    className={cn(
                      "mt-0.5 h-4 w-4 shrink-0 text-primary",
                      isSelected ? "opacity-100" : "opacity-0",
                    )}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-medium leading-snug text-foreground">
                      {item.label}
                    </p>
                    {item.meta || item.badge ? (
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        {item.meta ? (
                          <span className="text-xs text-muted-foreground">{item.meta}</span>
                        ) : null}
                        {item.badge ? (
                          <span className="inline-flex items-center rounded-md bg-warning/15 px-1.5 py-0.5 text-[10px] font-medium text-warning">
                            {item.badge}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </CommandItem>
              );
            })}
          </CommandGroup>
        ) : null}
      </CommandList>
      <div
        className={cn(
          "border-t border-border bg-muted/30 p-1.5",
          isMobile && "pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        )}
      >
        <button
          type="button"
          onClick={() => {
            setSearch("");
            setOpen(false);
            onSelectOther();
          }}
          className={cn(
            "flex w-full items-center gap-2 rounded-lg px-2.5 py-2.5 text-left text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground sm:py-2",
            isOtherSelected ? "bg-primary/10 text-primary" : "text-foreground",
          )}
        >
          <PlusCircle className="h-4 w-4 shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 flex-1 break-words">{otherLabel}</span>
          {isOtherSelected ? <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden /> : null}
        </button>
      </div>
    </Command>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleOpenChange}>
        <DrawerTrigger asChild>{triggerButton}</DrawerTrigger>
        <DrawerContent className="max-h-[85dvh] overflow-hidden p-0">
          <DrawerHeader className="border-b border-border px-4 py-3 text-left">
            <DrawerTitle className="text-base font-semibold">{drawerTitle}</DrawerTitle>
            <DrawerDescription className="text-xs text-muted-foreground">
              {drawerDescription}
            </DrawerDescription>
          </DrawerHeader>
          {commandContent}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
      <PopoverContent
        align={popoverAlign}
        sideOffset={6}
        collisionPadding={16}
        onCloseAutoFocus={(e) => {
          if (document.activeElement && document.activeElement !== document.body) {
            e.preventDefault();
          }
        }}
        className={cn(
          "max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-popover p-0 shadow-lg",
          popoverWidthClass,
        )}
      >
        {commandContent}
      </PopoverContent>
    </Popover>
  );
}

/**
 * Cascading state → city → college selector for Andhra Pradesh and Telangana.
 * City and college have an "Other" choice: students can type a missing city and
 * add a missing college (saved for admin review and selected right away).
 */
export function CollegeSelector({
  state,
  city,
  collegeId,
  onChange,
  onCollegesLoaded,
  errors,
}: {
  state: string;
  city: string;
  collegeId: string;
  onChange: (next: { state: string; city: string; collegeId: string }) => void;
  onCollegesLoaded?: (colleges: College[]) => void;
  errors?: { state?: string; city?: string; collegeId?: string };
}) {
  const [colleges, setColleges] = useState<College[]>([]);
  const [locations, setLocations] = useState<StateWithCities[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const isMobile = useIsMobile();
  const [cityOther, setCityOther] = useState(false);
  const [collegeOther, setCollegeOther] = useState(false);
  const [newCollegeName, setNewCollegeName] = useState("");
  const [addingCollege, setAddingCollege] = useState(false);
  const [newCollegeError, setNewCollegeError] = useState("");

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setLoadError(null);
    Promise.all([getColleges(), getLocations().catch(() => [] as StateWithCities[])])
      .then(([list, places]) => {
        if (!mounted) return;
        setColleges(list);
        setLocations(places);
        onCollegesLoaded?.(list);
      })
      .catch(() => {
        if (mounted) setLoadError("Couldn't load the college list.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  // Only Andhra Pradesh and Telangana are offered on the Verify College page.
  const states = useMemo(() => {
    const raw = locations.length ? locations.map((s) => s.name) : extractStates(colleges);
    return ALLOWED_STATES.map((allowed) => raw.find((name) => same(name, allowed)) ?? allowed);
  }, [locations, colleges]);
  const knownState = states.some((s) => same(s, state));
  const cities = useMemo(() => {
    if (!state) return [];
    const fromDirectory = locations.find((s) => same(s.name, state))?.cities ?? [];
    const fromColleges = extractCitiesForState(colleges, state);
    return Array.from(new Set([...fromDirectory, ...fromColleges])).sort((a, b) =>
      a.localeCompare(b),
    );
  }, [locations, colleges, state]);
  const knownCity = cities.some((c) => same(c, city));
  const selectedCity = knownCity ? cities.find((c) => same(c, city)) || "" : "";

  // A city value not in the list (typed earlier, or from the profile) shows as free text.
  const showCityInput = cityOther || (!loading && !!city && !knownCity);

  const availableColleges = useMemo(
    () => (state && city ? colleges.filter((c) => same(c.state, state) && same(c.city, city)) : []),
    [colleges, state, city],
  );
  const collegeDisabled = !state.trim() || !city.trim();
  const selectedCollege = useMemo(
    () =>
      availableColleges.find((c) => c.id === collegeId) ??
      colleges.find((c) => c.id === collegeId) ??
      null,
    [availableColleges, colleges, collegeId],
  );

  useEffect(() => {
    if (!loading && state.trim() && city.trim() && !collegeId && availableColleges.length === 0) {
      setCollegeOther(true);
    }
  }, [loading, state, city, collegeId, availableColleges.length]);

  const resetCollegeOther = () => {
    setCollegeOther(false);
    setNewCollegeName("");
    setNewCollegeError("");
  };

  const handleSelectCollege = (id: string) => {
    resetCollegeOther();
    onChange({ state, city, collegeId: id });
  };

  const handleSelectOtherCollege = () => {
    setCollegeOther(true);
    setNewCollegeName("");
    setNewCollegeError("");
    onChange({ state, city, collegeId: "" });
  };

  const collegeTriggerLabel = collegeOther
    ? "Other (my college isn't listed)"
    : selectedCollege
      ? [selectedCollege.name, selectedCollege.short_name ? `(${selectedCollege.short_name})` : ""]
          .filter(Boolean)
          .join(" ")
      : collegeDisabled
        ? "Choose a state and city first"
        : availableColleges.length
          ? "Select college"
          : "No colleges listed yet, choose Other";

  const cityItems = useMemo<PickerItem[]>(
    () => cities.map((c) => ({ id: c, label: c, searchValue: c })),
    [cities],
  );

  const collegeItems = useMemo<PickerItem[]>(
    () =>
      availableColleges.map((c) => ({
        id: c.id,
        label: c.name,
        searchValue: `${c.name} ${c.short_name || ""} ${c.id}`,
        meta: c.short_name || undefined,
        badge: c.verification_status === "pending" ? "Under review" : undefined,
      })),
    [availableColleges],
  );

  const addCollege = async () => {
    const name = newCollegeName.trim();
    if (name.length < 3) {
      setNewCollegeError("Enter the full name of your college.");
      return;
    }
    if (!state.trim() || !city.trim()) {
      setNewCollegeError("Choose or type your state and city first.");
      return;
    }
    setAddingCollege(true);
    setNewCollegeError("");
    try {
      const college = await createCollege({ name, city: city.trim(), state: state.trim() });
      setColleges((list) => (list.some((c) => c.id === college.id) ? list : [...list, college]));
      resetCollegeOther();
      onChange({ state: college.state, city: college.city, collegeId: college.id });
      toast.success(`Added ${college.name}. Our team will review it.`);
    } catch (err) {
      setNewCollegeError(errorMessage(err, "Couldn't add your college. Please try again."));
    } finally {
      setAddingCollege(false);
    }
  };

  if (loadError) {
    return (
      <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
        {loadError}{" "}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => setAttempt((n) => n + 1)}
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="State" htmlFor="college-state" error={errors?.state} required>
          <Select
            id="college-state"
            value={knownState ? states.find((s) => same(s, state)) : ""}
            disabled={loading}
            onChange={(e) => {
              resetCollegeOther();
              setCityOther(false);
              onChange({ state: e.target.value, city: "", collegeId: "" });
            }}
          >
            <option value="">{loading ? "Loading…" : "Select state"}</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="City" htmlFor="college-city" error={errors?.city} required>
          {showCityInput ? (
            <div className="space-y-1">
              <Input
                id="college-city"
                placeholder="Type your city"
                value={city}
                maxLength={100}
                disabled={!state.trim()}
                onChange={(e) => onChange({ state, city: e.target.value, collegeId: "" })}
              />
              <button
                type="button"
                className="text-xs text-primary hover:underline"
                onClick={() => {
                  setCityOther(false);
                  resetCollegeOther();
                  onChange({ state, city: "", collegeId: "" });
                }}
              >
                Choose from the list
              </button>
            </div>
          ) : (
            <ResponsiveSelectPicker
              id="college-city"
              isMobile={isMobile}
              disabled={!state}
              triggerLabel={selectedCity || "Select city"}
              hasValue={Boolean(selectedCity)}
              searchPlaceholder="Search city..."
              emptyText="No matching cities found."
              drawerTitle="Select city"
              drawerDescription={state ? `Cities in ${state}` : "Choose your city"}
              items={cityItems}
              selectedId={selectedCity}
              onSelectItem={(selected) => {
                const hasColleges =
                  loading || colleges.some((c) => same(c.state, state) && same(c.city, selected));
                setCityOther(false);
                if (hasColleges) {
                  resetCollegeOther();
                } else {
                  setCollegeOther(true);
                  setNewCollegeName("");
                  setNewCollegeError("");
                }
                onChange({ state, city: selected, collegeId: "" });
              }}
              otherLabel="Other (type it)"
              isOtherSelected={false}
              onSelectOther={() => {
                setCityOther(true);
                setCollegeOther(true);
                setNewCollegeName("");
                setNewCollegeError("");
                onChange({ state, city: "", collegeId: "" });
              }}
              popoverAlign="end"
              popoverWidthClass="w-[max(var(--radix-popover-trigger-width),16rem)]"
            />
          )}
        </Field>

        <div className="sm:col-span-2">
          <Field label="College" htmlFor="college-id" error={errors?.collegeId} required>
            <ResponsiveSelectPicker
              id="college-id"
              isMobile={isMobile}
              disabled={collegeDisabled}
              triggerLabel={collegeTriggerLabel}
              hasValue={Boolean(collegeOther || selectedCollege)}
              searchPlaceholder="Search college name or short name..."
              emptyText={
                availableColleges.length
                  ? "No matching colleges found."
                  : "No colleges listed for this city yet."
              }
              drawerTitle="Select college"
              drawerDescription={city && state ? `${city}, ${state}` : "Choose your institution"}
              items={collegeItems}
              selectedId={collegeId}
              onSelectItem={handleSelectCollege}
              otherLabel="Other (my college isn't listed)"
              isOtherSelected={collegeOther}
              onSelectOther={handleSelectOtherCollege}
              popoverAlign="start"
              popoverWidthClass="w-[var(--radix-popover-trigger-width)]"
            />
          </Field>
        </div>
      </div>

      {collegeOther ? (
        <div className="rounded-xl border border-border bg-secondary/40 p-4">
          <Field
            label="Your college's full name"
            htmlFor="college-new-name"
            error={newCollegeError}
            hint={`It will be added under ${city || "your city"}, ${state || "your state"} and reviewed by our team.`}
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="college-new-name"
                placeholder="e.g. Sri Sai Degree College"
                value={newCollegeName}
                maxLength={255}
                disabled={addingCollege}
                onChange={(e) => {
                  setNewCollegeName(e.target.value);
                  if (newCollegeError) setNewCollegeError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void addCollege();
                  }
                }}
              />
              <Button type="button" onClick={addCollege} disabled={addingCollege}>
                {addingCollege ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden />
                )}
                Add college
              </Button>
            </div>
          </Field>
        </div>
      ) : null}
    </div>
  );
}
