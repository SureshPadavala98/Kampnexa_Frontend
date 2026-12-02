import { useState } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/kampnexa-badge";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input } from "@/components/ui/kampnexa-input";
import { changePassword } from "@/services/authService";
import { errorMessage, fieldErrors } from "@/lib/apiClient";

const EMPTY = { current_password: "", new_password: "", new_password_confirm: "" };

/** Change password; other signed-in devices are signed out by the backend. */
export function ChangePasswordCard() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.current_password) errs.current_password = "Enter your current password.";
    if (form.new_password.length < 8) errs.new_password = "Use at least 8 characters.";
    if (form.new_password !== form.new_password_confirm)
      errs.new_password_confirm = "Passwords do not match.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      await changePassword(form);
      toast.success("Password changed. Other devices have been signed out.");
      setForm(EMPTY);
      setOpen(false);
    } catch (err) {
      const perField = fieldErrors(err);
      setErrors(perField);
      if (!Object.keys(perField).length)
        toast.error(errorMessage(err, "Couldn't change your password."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <KeyRound className="h-4 w-4 text-primary" aria-hidden /> Password
        </h3>
        {!open ? (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            Change
          </Button>
        ) : null}
      </div>
      {open ? (
        <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
          <Field
            label="Current password"
            htmlFor="cp-current"
            error={errors.current_password}
            required
          >
            <Input
              id="cp-current"
              type="password"
              autoComplete="current-password"
              value={form.current_password}
              onChange={(e) => setForm({ ...form, current_password: e.target.value })}
              disabled={saving}
            />
          </Field>
          <Field label="New password" htmlFor="cp-new" error={errors.new_password} required>
            <Input
              id="cp-new"
              type="password"
              autoComplete="new-password"
              value={form.new_password}
              onChange={(e) => setForm({ ...form, new_password: e.target.value })}
              disabled={saving}
            />
          </Field>
          <Field
            label="Confirm new password"
            htmlFor="cp-confirm"
            error={errors.new_password_confirm}
            required
          >
            <Input
              id="cp-confirm"
              type="password"
              autoComplete="new-password"
              value={form.new_password_confirm}
              onChange={(e) => setForm({ ...form, new_password_confirm: e.target.value })}
              disabled={saving}
            />
          </Field>
          {errors.non_field_errors ? (
            <p className="text-xs text-destructive">{errors.non_field_errors}</p>
          ) : null}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Update password
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setOpen(false);
                setForm(EMPTY);
                setErrors({});
              }}
              disabled={saving}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <p className="mt-1 text-xs text-muted-foreground">
          Changing it signs you out on other devices.
        </p>
      )}
    </Card>
  );
}
