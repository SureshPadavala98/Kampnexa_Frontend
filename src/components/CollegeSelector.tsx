import { useEffect, useMemo, useState } from "react";
import { getColleges, extractStates, extractCitiesForState } from "@/services/collegeService";
import type { College } from "@/types/student";
import { Field, Select } from "@/components/ui/kampnexa-input";

/** Cascading state → city → college selector backed by the college directory API. */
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
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setLoadError(null);
    getColleges()
      .then((list) => {
        if (!mounted) return;
        setColleges(list);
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

  const states = useMemo(() => extractStates(colleges), [colleges]);
  const cities = useMemo(
    () => (state ? extractCitiesForState(colleges, state) : []),
    [colleges, state],
  );
  const availableColleges = useMemo(
    () => (state && city ? colleges.filter((c) => c.state === state && c.city === city) : []),
    [colleges, state, city],
  );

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
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="State" htmlFor="college-state" error={errors?.state} required>
        <Select
          id="college-state"
          value={state}
          disabled={loading}
          onChange={(e) => onChange({ state: e.target.value, city: "", collegeId: "" })}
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
        <Select
          id="college-city"
          value={city}
          disabled={!state}
          onChange={(e) => onChange({ state, city: e.target.value, collegeId: "" })}
        >
          <option value="">Select city</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="College" htmlFor="college-id" error={errors?.collegeId} required>
        <Select
          id="college-id"
          value={collegeId}
          disabled={!city}
          onChange={(e) => onChange({ state, city, collegeId: e.target.value })}
        >
          <option value="">Select college</option>
          {availableColleges.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} {c.short_name ? `(${c.short_name})` : ""}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}
