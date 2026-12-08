import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Trash2, ArrowLeft, Loader2, AlertCircle, Building2 } from "lucide-react";
import { PageContainer } from "@/components/PageContainer";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input, Select, Textarea } from "@/components/ui/kampnexa-input";
import { CONDITIONS, type ContactPreference, type ProductCondition } from "@/data/types";
import { createProduct, getCategories } from "@/services/marketplaceService";
import { getStudentProfile } from "@/services/profileService";
import { ProfileGateNotice } from "@/components/ProfileGate";
import { profileGapFromError } from "@/lib/profileGap";
import type { BackendCategory } from "@/types/marketplace";
import { toBackendCondition, toBackendContactPref } from "@/types/marketplace";
import type { StudentProfileData } from "@/types/student";
import { formatINR } from "@/utils/format";
import { errorMessage, fieldErrors } from "@/lib/apiClient";

export const Route = createFileRoute("/student/sell")({
  head: () => ({
    meta: [
      { title: "Sell an item — Kampnexa" },
      {
        name: "description",
        content: "List a second-hand product on your campus marketplace in under a minute.",
      },
      { property: "og:title", content: "Sell an item — Kampnexa" },
      {
        property: "og:description",
        content: "List a second-hand product on your campus marketplace in under a minute.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: SellPage,
});

interface FormState {
  title: string;
  categoryId: string;
  price: string;
  condition: ProductCondition | "";
  description: string;
  contactPreference: ContactPreference;
  negotiable: boolean;
  agreeRules: boolean;
}

function SellPage() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<BackendCategory[]>([]);
  const [profile, setProfile] = useState<StudentProfileData | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);

  const [form, setForm] = useState<FormState>({
    title: "",
    categoryId: "",
    price: "",
    condition: "good",
    description: "",
    contactPreference: "in-app",
    negotiable: true,
    agreeRules: false,
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMeta, setImageMeta] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [categoriesFailed, setCategoriesFailed] = useState(false);
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      getCategories().catch(() => {
        if (active) setCategoriesFailed(true);
        return [];
      }),
      getStudentProfile().catch(() => null),
    ])
      .then(([cats, prof]) => {
        if (!active) return;
        setCategories(cats);
        setProfile(prof);
      })
      .finally(() => {
        if (active) setLoadingInitial(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const onPickImage = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file (JPG, PNG or WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image is larger than 5 MB. Please choose a smaller one.");
      return;
    }

    setImageFile(file);
    setImageMeta(`${file.name} · ${Math.round(file.size / 1024)} KB`);

    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const missingFields = profile?.profile_missing_fields ?? [];
  const profileGap =
    profile && (missingFields.length || profile.profile_completion_percentage < 100)
      ? { percentage: profile.profile_completion_percentage, missing: missingFields }
      : null;

  const submit = async () => {
    const errs: Record<string, string> = {};
    if (form.title.trim().length < 5)
      errs.title = "Give the listing a clear title (at least 5 characters).";
    if (!form.categoryId) errs.category = "Choose a category.";
    const price = Number(form.price);
    if (!form.price || Number.isNaN(price) || price <= 0)
      errs.price = "Enter a price greater than ₹0.";
    if (price > 10_000_000) errs.price = "That price looks too high — please double-check.";
    if (!form.condition) errs.condition = "Choose the product condition.";
    if (form.description.trim().length < 15)
      errs.description = "Describe the item in at least 15 characters.";
    if (!form.agreeRules) errs.agreeRules = "Please agree to the marketplace rules.";

    setErrors(errs);
    setServerError("");
    if (Object.keys(errs).length > 0) return;

    if (!profile?.is_college_verified) {
      toast.error("Verify your college before listing a product.");
      return;
    }
    if (profileGap) {
      toast.error("Complete your profile (100%) before listing an item.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await createProduct({
        title: form.title.trim(),
        category_id: form.categoryId,
        price,
        condition: toBackendCondition(form.condition as ProductCondition),
        description: form.description.trim(),
        is_negotiable: form.negotiable,
        contact_preference: toBackendContactPref(form.contactPreference),
        is_rules_accepted: true,
        image: imageFile,
      });

      toast.success(`Listing “${created.title}” published successfully on Kampnexa!`);
      navigate({
        to: "/student/marketplace/$listingId",
        params: { listingId: created.id },
      });
    } catch (err) {
      const gap = profileGapFromError(err);
      if (gap && profile) {
        setProfile({
          ...profile,
          profile_completion_percentage: gap.percentage,
          profile_missing_fields: gap.missing,
        });
      }
      const perField = fieldErrors(err);
      const mapped: Record<string, string> = {};
      for (const [k, v] of Object.entries(perField)) {
        mapped[k === "category_id" ? "category" : k === "is_rules_accepted" ? "agreeRules" : k] = v;
      }
      setErrors(mapped);
      setServerError(errorMessage(err, "Failed to publish listing. Please check your details."));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInitial) {
    return (
      <PageContainer className="max-w-3xl py-20 text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
        <p className="mt-3 text-sm text-muted-foreground">Preparing sell listing form...</p>
      </PageContainer>
    );
  }

  const hasCollege = Boolean(profile?.is_college_verified);

  return (
    <PageContainer className="max-w-3xl">
      <button
        onClick={() => navigate({ to: "/student/marketplace" })}
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to marketplace
      </button>

      <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Sell an item</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Good listings sell fast: clear title, honest condition and a fair price.
      </p>

      {!hasCollege && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-warning-foreground">
          <AlertCircle className="h-5 w-5 shrink-0 text-warning mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-foreground">College verification required</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Only verified students can sell, so buyers know who they are dealing with. Pick your
              college and confirm your email to start listing.
            </p>
            <Link
              to="/verify-college"
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
            >
              <Building2 className="h-3.5 w-3.5" /> Verify your college
            </Link>
          </div>
        </div>
      )}

      {hasCollege && profileGap ? (
        <div className="mt-6">
          <ProfileGateNotice gap={profileGap} action="list an item" />
        </div>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="mt-8 space-y-5"
        noValidate
      >
        {serverError && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs font-medium text-destructive">
            {serverError}
          </div>
        )}

        <Field
          label="Product title"
          htmlFor="sell-title"
          error={errors.title}
          hint="e.g. “HP Pavilion 15 — i5 11th gen, 16GB RAM”"
          required
        >
          <Input
            id="sell-title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            disabled={submitting}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Category"
            htmlFor="sell-category"
            error={
              errors.category ||
              (categoriesFailed
                ? "Couldn't load categories. Refresh the page to try again."
                : !loadingInitial && categories.length === 0
                  ? "No categories are available yet. Please try again later."
                  : undefined)
            }
            required
          >
            <Select
              id="sell-category"
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              disabled={submitting}
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Condition" htmlFor="sell-condition" error={errors.condition} required>
            <Select
              id="sell-condition"
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value as ProductCondition })}
              disabled={submitting}
            >
              {CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Price (₹)" htmlFor="sell-price" error={errors.price} required>
          <Input
            id="sell-price"
            inputMode="numeric"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value.replace(/[^\d]/g, "") })}
            placeholder="450"
            disabled={submitting}
          />
        </Field>

        <Field
          label="Description"
          htmlFor="sell-description"
          error={errors.description}
          hint="Include how long you used it, any defects, what's included, and a convenient campus meetup spot."
          required
        >
          <Textarea
            id="sell-description"
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            disabled={submitting}
          />
        </Field>

        {profile?.college && (
          <div className="rounded-xl border border-border bg-secondary/30 p-3 text-xs text-muted-foreground flex items-center gap-2">
            <Building2 className="h-4 w-4 text-primary shrink-0" />
            <span>
              Pickup location will be listed as:{" "}
              <strong className="text-foreground">{profile.college.name}</strong> (
              {profile.college.city}, {profile.college.state})
            </span>
          </div>
        )}

        {/* Real Image upload */}
        <div className="rounded-2xl border border-dashed border-border bg-secondary/40 p-4">
          <p className="text-sm font-medium text-foreground">Product photo</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            JPG, PNG or WebP up to 5 MB. A clear photo helps your item sell faster.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onPickImage(e.target.files?.[0])}
            aria-label="Choose product image"
            disabled={submitting}
          />
          <div className="mt-3 flex items-center gap-4">
            {imagePreview ? (
              <img
                src={imagePreview}
                alt="Selected product preview"
                className="h-20 w-20 rounded-xl border border-border object-cover"
              />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-xl bg-card text-muted-foreground">
                <ImagePlus className="h-6 w-6" aria-hidden />
              </span>
            )}
            <div className="space-y-1.5">
              <Button
                size="sm"
                variant="outline"
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={submitting}
              >
                {imagePreview ? "Change photo" : "Upload photo"}
              </Button>
              {imageMeta ? <p className="text-xs text-muted-foreground">{imageMeta}</p> : null}
              {imagePreview ? (
                <button
                  type="button"
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(null);
                    setImageMeta("");
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  className="flex items-center gap-1 text-xs text-destructive hover:underline"
                  disabled={submitting}
                >
                  <Trash2 className="h-3 w-3" aria-hidden /> Remove photo
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Contact preference"
            htmlFor="sell-contact"
            hint={
              form.contactPreference === "in-app"
                ? "Buyers message you inside Kampnexa. Your phone and email stay private."
                : "Buyers see this only if you made it public in your profile; otherwise they can still message you in-app."
            }
          >
            <Select
              id="sell-contact"
              value={form.contactPreference}
              onChange={(e) =>
                setForm({ ...form, contactPreference: e.target.value as ContactPreference })
              }
              disabled={submitting}
            >
              <option value="in-app">In-app chat (recommended)</option>
              <option value="phone">Phone number</option>
              <option value="email">Email address</option>
            </Select>
          </Field>
          <div className="flex items-end pb-3">
            <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={form.negotiable}
                onChange={(e) => setForm({ ...form, negotiable: e.target.checked })}
                className="h-4 w-4 rounded border-input accent-[var(--primary)]"
                disabled={submitting}
              />
              Price is negotiable
            </label>
          </div>
        </div>

        <div>
          <label className="flex items-start gap-2 text-sm text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={form.agreeRules}
              onChange={(e) => setForm({ ...form, agreeRules: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-input accent-[var(--primary)]"
              disabled={submitting}
            />
            <span>
              I agree to the marketplace rules: honest descriptions, legal items only, on-campus
              meetups and no advance payments.
            </span>
          </label>
          {errors.agreeRules ? (
            <p className="mt-1 text-xs font-medium text-destructive">{errors.agreeRules}</p>
          ) : null}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={submitting || !hasCollege || Boolean(profileGap)}
          className="w-full sm:w-auto"
        >
          {submitting ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" /> Publishing listing...
            </span>
          ) : (
            "Publish listing"
          )}
        </Button>
      </form>
    </PageContainer>
  );
}
