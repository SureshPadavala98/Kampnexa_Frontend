import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/kampnexa-button";
import { Card } from "@/components/ui/kampnexa-badge";
import { Field, Input, Select, Textarea } from "@/components/ui/kampnexa-input";
import { OPPORTUNITY_TYPES, type OpportunityType, type WorkMode } from "@/data/types";
import type { EmployerOpportunity, OpportunityInput } from "@/services/employerService";

interface FormState {
  title: string;
  type: OpportunityType;
  work_mode: WorkMode;
  location: string;
  description: string;
  responsibilities: string;
  skills: string;
  eligibility: string;
  duration_months: string;
  pay_min: string;
  pay_max: string;
  prize_pool: string;
  deadline: string;
  application_requirements: string;
  apply_mode: "internal" | "external";
  external_apply_url: string;
}

const PAY_TYPES: OpportunityType[] = ["internship", "part-time", "ambassador"];
const SALARY_TYPES: OpportunityType[] = ["job"];
const PRIZE_TYPES: OpportunityType[] = ["hackathon", "scholarship"];

function lines(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

function csv(text: string): string[] {
  return Array.from(
    new Set(
      text
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
}

function initialState(o?: EmployerOpportunity): FormState {
  const usesSalary = o ? SALARY_TYPES.includes(o.type) : false;
  return {
    title: o?.title ?? "",
    type: o?.type ?? "internship",
    work_mode: o?.work_mode ?? "onsite",
    location: o?.location ?? "",
    description: o?.description ?? "",
    responsibilities: (o?.responsibilities ?? []).join("\n"),
    skills: (o?.skills ?? []).join(", "),
    eligibility: o?.eligibility ?? "",
    duration_months: o?.duration_months != null ? String(o.duration_months) : "",
    pay_min: String((usesSalary ? o?.salary_min : o?.stipend_min) ?? ""),
    pay_max: String((usesSalary ? o?.salary_max : o?.stipend_max) ?? ""),
    prize_pool: o?.prize_pool ?? "",
    deadline: o?.deadline ?? "",
    application_requirements: (o?.application_requirements ?? ["Resume"]).join("\n"),
    apply_mode: o?.apply_mode ?? "internal",
    external_apply_url: o?.external_apply_url ?? "",
  };
}

function todayISO(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

/**
 * Create / edit form for an opportunity. Calls `onSubmit` with the API payload and
 * the chosen status ("draft" or "active"); server-side field errors can be passed back
 * through `serverErrors`.
 */
export function OpportunityForm({
  initial,
  submitting,
  serverErrors,
  onSubmit,
  isEdit = false,
}: {
  initial?: EmployerOpportunity;
  submitting: boolean;
  serverErrors?: Record<string, string>;
  onSubmit: (payload: OpportunityInput) => void;
  isEdit?: boolean;
}) {
  const [form, setForm] = useState<FormState>(() => initialState(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const allErrors = { ...serverErrors, ...errors };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
  };

  const showStipend = PAY_TYPES.includes(form.type);
  const showSalary = SALARY_TYPES.includes(form.type);
  const showPrize = PRIZE_TYPES.includes(form.type);
  const showDuration =
    form.type === "internship" || form.type === "part-time" || form.type === "ambassador";

  const build = (status: OpportunityInput["status"]): OpportunityInput | null => {
    const errs: Record<string, string> = {};
    if (form.title.trim().length < 3) errs.title = "Enter a title (at least 3 characters).";
    if (form.description.trim().length < 20)
      errs.description = "Describe the role in at least 20 characters.";
    if (form.work_mode !== "remote" && !form.location.trim())
      errs.location = "Location is required unless the role is remote.";
    const min = form.pay_min ? Number(form.pay_min) : null;
    const max = form.pay_max ? Number(form.pay_max) : null;
    if (min != null && max != null && min > max)
      errs.pay_max = "Maximum must be at least the minimum.";
    if (form.deadline && form.deadline < todayISO() && form.deadline !== initial?.deadline) {
      errs.deadline = "Deadline can't be in the past.";
    }
    const duration = form.duration_months ? Number(form.duration_months) : null;
    if (duration != null && (duration < 1 || duration > 60))
      errs.duration_months = "Enter 1–60 months.";
    const applyUrl = form.external_apply_url.trim();
    if (form.apply_mode === "external") {
      if (!applyUrl) errs.external_apply_url = "Add the link where students should apply.";
      else if (!/^https?:\/\/\S+\.\S+/i.test(applyUrl))
        errs.external_apply_url = "Enter a full link starting with https://";
    }
    setErrors(errs);
    if (Object.keys(errs).length) return null;

    return {
      title: form.title.trim(),
      type: form.type,
      work_mode: form.work_mode,
      location: form.location.trim(),
      description: form.description.trim(),
      responsibilities: lines(form.responsibilities),
      skills: csv(form.skills),
      eligibility: form.eligibility.trim(),
      duration_months: showDuration ? duration : null,
      stipend_min: showStipend ? min : null,
      stipend_max: showStipend ? max : null,
      salary_min: showSalary ? min : null,
      salary_max: showSalary ? max : null,
      prize_pool: showPrize ? form.prize_pool.trim() : "",
      deadline: form.deadline || null,
      application_requirements: lines(form.application_requirements),
      apply_mode: form.apply_mode,
      external_apply_url: form.apply_mode === "external" ? applyUrl : "",
      status,
    };
  };

  const submit = (status: OpportunityInput["status"]) => {
    const payload = build(status);
    if (payload) onSubmit(payload);
  };

  const payError = allErrors.pay_max || allErrors.stipend_max || allErrors.salary_max;

  return (
    <form
      className="space-y-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const current = initial?.status;
        submit(isEdit && (current === "draft" || current === "closed") ? current : "active");
      }}
    >
      <Card className="space-y-4 p-6">
        <h2 className="text-base font-semibold text-foreground">Basics</h2>
        <Field label="Title" htmlFor="op-title" error={allErrors.title} required>
          <Input
            id="op-title"
            value={form.title}
            maxLength={255}
            placeholder="e.g. Frontend Developer Intern"
            onChange={(e) => set("title", e.target.value)}
            disabled={submitting}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Type" htmlFor="op-type" required>
            <Select
              id="op-type"
              value={form.type}
              onChange={(e) => set("type", e.target.value as OpportunityType)}
              disabled={submitting}
            >
              {OPPORTUNITY_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Work mode" htmlFor="op-mode" required>
            <Select
              id="op-mode"
              value={form.work_mode}
              onChange={(e) => set("work_mode", e.target.value as WorkMode)}
              disabled={submitting}
            >
              <option value="onsite">On-site</option>
              <option value="hybrid">Hybrid</option>
              <option value="remote">Remote</option>
            </Select>
          </Field>
          <Field
            label="Location"
            htmlFor="op-location"
            error={allErrors.location}
            required={form.work_mode !== "remote"}
          >
            <Input
              id="op-location"
              value={form.location}
              placeholder={form.work_mode === "remote" ? "Optional" : "e.g. Hyderabad"}
              onChange={(e) => set("location", e.target.value)}
              disabled={submitting}
            />
          </Field>
        </div>
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="text-base font-semibold text-foreground">Details</h2>
        <Field label="Description" htmlFor="op-desc" error={allErrors.description} required>
          <Textarea
            id="op-desc"
            rows={6}
            value={form.description}
            placeholder="What will the student work on? What will they learn?"
            onChange={(e) => set("description", e.target.value)}
            disabled={submitting}
          />
        </Field>
        <Field
          label="Responsibilities"
          htmlFor="op-resp"
          hint="One per line."
          error={allErrors.responsibilities}
        >
          <Textarea
            id="op-resp"
            rows={4}
            value={form.responsibilities}
            onChange={(e) => set("responsibilities", e.target.value)}
            disabled={submitting}
          />
        </Field>
        <Field
          label="Skills"
          htmlFor="op-skills"
          hint="Comma separated, e.g. React, SQL, Figma"
          error={allErrors.skills}
        >
          <Input
            id="op-skills"
            value={form.skills}
            onChange={(e) => set("skills", e.target.value)}
            disabled={submitting}
          />
        </Field>
        <Field label="Eligibility" htmlFor="op-elig" hint="e.g. 3rd or final year B.Tech students">
          <Input
            id="op-elig"
            value={form.eligibility}
            onChange={(e) => set("eligibility", e.target.value)}
            disabled={submitting}
          />
        </Field>
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="text-base font-semibold text-foreground">Compensation &amp; timeline</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {showStipend || showSalary ? (
            <>
              <Field
                label={showSalary ? "Salary from (₹ per year)" : "Stipend from (₹ per month)"}
                htmlFor="op-min"
              >
                <Input
                  id="op-min"
                  inputMode="numeric"
                  value={form.pay_min}
                  onChange={(e) => set("pay_min", e.target.value.replace(/\D/g, ""))}
                  disabled={submitting}
                />
              </Field>
              <Field
                label={showSalary ? "Salary up to (₹ per year)" : "Stipend up to (₹ per month)"}
                htmlFor="op-max"
                error={payError}
              >
                <Input
                  id="op-max"
                  inputMode="numeric"
                  value={form.pay_max}
                  onChange={(e) => set("pay_max", e.target.value.replace(/\D/g, ""))}
                  disabled={submitting}
                />
              </Field>
            </>
          ) : null}
          {showPrize ? (
            <Field
              label={form.type === "scholarship" ? "Scholarship amount" : "Prize pool"}
              htmlFor="op-prize"
            >
              <Input
                id="op-prize"
                maxLength={100}
                value={form.prize_pool}
                placeholder="e.g. ₹1,00,000"
                onChange={(e) => set("prize_pool", e.target.value)}
                disabled={submitting}
              />
            </Field>
          ) : null}
          {showDuration ? (
            <Field
              label="Duration (months)"
              htmlFor="op-duration"
              error={allErrors.duration_months}
            >
              <Input
                id="op-duration"
                inputMode="numeric"
                value={form.duration_months}
                onChange={(e) => set("duration_months", e.target.value.replace(/\D/g, ""))}
                disabled={submitting}
              />
            </Field>
          ) : null}
          <Field
            label="Application deadline"
            htmlFor="op-deadline"
            hint="Leave empty for rolling applications."
            error={allErrors.deadline}
          >
            <Input
              id="op-deadline"
              type="date"
              min={todayISO()}
              value={form.deadline}
              onChange={(e) => set("deadline", e.target.value)}
              disabled={submitting}
            />
          </Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-xs font-semibold text-foreground">How students apply</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                [
                  "internal",
                  "On Kampnexa",
                  "Students apply here with their resume; you review them in Applications.",
                ],
                ["external", "On our website", "Students are sent to your careers page or form."],
              ] as const
            ).map(([value, label, hint]) => (
              <label
                key={value}
                className={`flex cursor-pointer gap-2 rounded-xl border p-3 text-sm ${
                  form.apply_mode === value ? "border-primary bg-primary/5" : "border-border"
                }`}
              >
                <input
                  type="radio"
                  name="op-apply-mode"
                  value={value}
                  checked={form.apply_mode === value}
                  onChange={() => set("apply_mode", value)}
                  disabled={submitting}
                  className="mt-0.5 accent-primary"
                />
                <span>
                  <span className="block font-medium text-foreground">{label}</span>
                  <span className="block text-xs text-muted-foreground">{hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {form.apply_mode === "external" ? (
          <Field
            label="Apply link"
            htmlFor="op-apply-url"
            required
            hint="Where students should apply, e.g. your careers page."
            error={allErrors.external_apply_url}
          >
            <Input
              id="op-apply-url"
              type="url"
              placeholder="https://careers.yourcompany.com/role"
              value={form.external_apply_url}
              onChange={(e) => set("external_apply_url", e.target.value)}
              disabled={submitting}
            />
          </Field>
        ) : null}
        {form.apply_mode === "internal" ? (
          <Field
            label="What applicants should include"
            htmlFor="op-reqs"
            hint="One per line. Defaults to “Resume”."
            error={allErrors.application_requirements}
          >
            <Textarea
              id="op-reqs"
              rows={3}
              value={form.application_requirements}
              onChange={(e) => set("application_requirements", e.target.value)}
              disabled={submitting}
            />
          </Field>
        ) : null}
      </Card>

      {allErrors.non_field_errors ? (
        <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
          {allErrors.non_field_errors}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        {isEdit ? (
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save changes
          </Button>
        ) : (
          <>
            <Button type="button" size="lg" disabled={submitting} onClick={() => submit("active")}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Publish
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              disabled={submitting}
              onClick={() => submit("draft")}
            >
              Save as draft
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
