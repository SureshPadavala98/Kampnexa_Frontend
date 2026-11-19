import { useMemo } from "react";
import { COLLEGES, citiesForState, collegesForStateCity, statesOfIndia } from "@/data/colleges";
import { Field, Select } from "@/components/ui/kampnexa-input";

/** Cascading state → city → college selector backed by the mock directory. */
export function CollegeSelector({
  state,
  city,
  collegeId,
  onChange,
  errors,
}: {
  state: string;
  city: string;
  collegeId: string;
  onChange: (next: { state: string; city: string; collegeId: string }) => void;
  errors?: { state?: string; city?: string; collegeId?: string };
}) {
  const cities = useMemo(() => (state ? citiesForState(state) : []), [state]);
  const colleges = useMemo(
    () => (state && city ? collegesForStateCity(state, city) : []),
    [state, city],
  );

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field label="State" htmlFor="college-state" error={errors?.state} required>
        <Select
          id="college-state"
          value={state}
          onChange={(e) => onChange({ state: e.target.value, city: "", collegeId: "" })}
        >
          <option value="">Select state</option>
          {statesOfIndia().map((s) => (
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
          {colleges.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

export { COLLEGES };
