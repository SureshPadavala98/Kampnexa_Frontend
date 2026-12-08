import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { CompanyLogo } from "@/components/CompanyLogo";
import { updateEmployerLogo, type EmployerProfile } from "@/services/employerService";
import { errorMessage, fieldErrors } from "@/lib/apiClient";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** Shows the company logo with buttons to upload a new one or remove it. */
export function CompanyLogoUploader({
  profile,
  onUpdated,
}: {
  profile: EmployerProfile;
  onUpdated: (profile: EmployerProfile) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const save = async (file: File | null) => {
    setBusy(true);
    try {
      const updated = await updateEmployerLogo(file);
      onUpdated(updated);
      toast.success(file ? "Logo updated. It now shows on your opportunities." : "Logo removed.");
    } catch (err) {
      toast.error(fieldErrors(err).logo || errorMessage(err, "Couldn't update the logo."));
    } finally {
      setBusy(false);
    }
  };

  const onPick = (file: File | undefined) => {
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type)) {
      toast.error("Choose a PNG, JPG or WebP image.");
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      toast.error("Logo must be 2 MB or smaller.");
      return;
    }
    void save(file);
  };

  return (
    <div className="flex flex-col items-center">
      <CompanyLogo
        company={profile.company_name}
        logoUrl={profile.logo_url}
        className="h-16 w-16 rounded-2xl text-xl shadow-glow"
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="mt-2 flex items-center gap-3 text-xs">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-1 font-medium text-primary hover:underline disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
          ) : (
            <ImagePlus className="h-3.5 w-3.5" aria-hidden />
          )}
          {profile.logo_url ? "Change logo" : "Upload logo"}
        </button>
        {profile.logo_url ? (
          <button
            type="button"
            onClick={() => void save(null)}
            disabled={busy}
            className="inline-flex items-center gap-1 text-muted-foreground hover:text-destructive disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
          </button>
        ) : null}
      </div>
      <p className="mt-1 text-[11px] text-muted-foreground">Square PNG, JPG or WebP, up to 2 MB.</p>
    </div>
  );
}
