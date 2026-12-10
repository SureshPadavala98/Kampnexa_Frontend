import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";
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
import { errorMessage } from "@/lib/apiClient";

const OTHER = "__other__";

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Cascading state → city → college selector covering every Indian state and union
 * territory. Each level has an "Other" choice: students can type a state or city, and
 * add a college that is missing (it is saved for admin review and selected right away).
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

  const [stateOther, setStateOther] = useState(false);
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

  // States and cities: the India directory, falling back to what the college list contains.
  const states = useMemo(
    () => (locations.length ? locations.map((s) => s.name) : extractStates(colleges)),
    [locations, colleges],
  );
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

  // A value that is not in the lists (typed earlier, or from the profile) shows as free text.
  const showStateInput = stateOther || (!loading && !!state && !knownState);
  const showCityInput = cityOther || showStateInput || (!loading && !!city && !knownCity);

  const availableColleges = useMemo(
    () => (state && city ? colleges.filter((c) => same(c.state, state) && same(c.city, city)) : []),
    [colleges, state, city],
  );

  const resetCollegeOther = () => {
    setCollegeOther(false);
    setNewCollegeName("");
    setNewCollegeError("");
  };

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
          {showStateInput ? (
            <div className="space-y-1">
              <Input
                id="college-state"
                placeholder="Type your state"
                value={state}
                maxLength={100}
                onChange={(e) => onChange({ state: e.target.value, city: "", collegeId: "" })}
              />
              <button
                type="button"
                className="text-xs text-primary hover:underline"
                onClick={() => {
                  setStateOther(false);
                  setCityOther(false);
                  resetCollegeOther();
                  onChange({ state: "", city: "", collegeId: "" });
                }}
              >
                Choose from the list
              </button>
            </div>
          ) : (
            <Select
              id="college-state"
              value={knownState ? states.find((s) => same(s, state)) : ""}
              disabled={loading}
              onChange={(e) => {
                resetCollegeOther();
                setCityOther(false);
                if (e.target.value === OTHER) {
                  setStateOther(true);
                  onChange({ state: "", city: "", collegeId: "" });
                } else {
                  onChange({ state: e.target.value, city: "", collegeId: "" });
                }
              }}
            >
              <option value="">{loading ? "Loading…" : "Select state"}</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
              <option value={OTHER}>Other (type it)</option>
            </Select>
          )}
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
              {!showStateInput ? (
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
              ) : null}
            </div>
          ) : (
            <Select
              id="college-city"
              value={knownCity ? cities.find((c) => same(c, city)) : ""}
              disabled={!state}
              onChange={(e) => {
                if (e.target.value === OTHER) {
                  setCityOther(true);
                  setCollegeOther(true);
                  setNewCollegeName("");
                  setNewCollegeError("");
                  onChange({ state, city: "", collegeId: "" });
                } else {
                  resetCollegeOther();
                  onChange({ state, city: e.target.value, collegeId: "" });
                }
              }}
            >
              <option value="">Select city</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value={OTHER}>Other (type it)</option>
            </Select>
          )}
        </Field>

        <div className="sm:col-span-2">
          <Field label="College" htmlFor="college-id" error={errors?.collegeId} required>
            <Select
              id="college-id"
              value={collegeOther ? OTHER : collegeId}
              disabled={!state.trim() || !city.trim()}
              onChange={(e) => {
                if (e.target.value === OTHER) {
                  setCollegeOther(true);
                  onChange({ state, city, collegeId: "" });
                } else {
                  resetCollegeOther();
                  onChange({ state, city, collegeId: e.target.value });
                }
              }}
            >
              <option value="">
                {!state.trim() || !city.trim()
                  ? "Choose a state and city first"
                  : availableColleges.length
                    ? "Select college"
                    : "No colleges listed yet, choose Other"}
              </option>
              {availableColleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {[
                    c.name,
                    c.short_name ? `(${c.short_name})` : "",
                    c.verification_status === "pending" ? "· under review" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                </option>
              ))}
              <option value={OTHER}>Other (my college isn't listed)</option>
            </Select>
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
