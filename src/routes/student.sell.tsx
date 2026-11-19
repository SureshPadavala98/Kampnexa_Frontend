import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Trash2, ArrowLeft } from "lucide-react";
import { PageContainer } from "@/components/PageContainer";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input, Select, Textarea } from "@/components/ui/kampnexa-input";
import { CollegeSelector } from "@/components/CollegeSelector";
import { DemoNote } from "@/components/StatusBadges";
import {
  LISTING_CATEGORIES,
  CONDITIONS,
  type ListingCategory,
  type ProductCondition,
  type ContactPreference,
} from "@/data/types";
import { collegeById } from "@/data/colleges";
import { createListing } from "@/services/marketplaceService";
import { useKampnexa } from "@/hooks/useKampnexa";
import { formatINR } from "@/utils/format";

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
  category: ListingCategory | "";
  price: string;
  condition: ProductCondition | "";
  description: string;
  contactPreference: ContactPreference;
  negotiable: boolean;
  agreeRules: boolean;
}

function SellPage() {
  const navigate = useNavigate();
  const state = useKampnexa();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormState>({
    title: "",
    category: "",
    price: "",
    condition: "",
    description: "",
    contactPreference: "in-app",
    negotiable: true,
    agreeRules: false,
  });
  const [sel, setSel] = useState({
    state: (state.collegeId && collegeById(state.collegeId)?.state) || "",
    city: (state.collegeId && collegeById(state.collegeId)?.city) || "",
    collegeId: state.collegeId ?? "",
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMeta, setImageMeta] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const onPickImage = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file (JPG, PNG or WebP).");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast.error("Image is larger than 3 MB. Please choose a smaller one.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
      setImageMeta(`${file.name} · ${Math.round(file.size / 1024)} KB`);
    };
    reader.readAsDataURL(file);
  };

  const submit = () => {
    const errs: Record<string, string> = {};
    if (form.title.trim().length < 5)
      errs.title = "Give the listing a clear title (at least 5 characters).";
    if (!form.category) errs.category = "Choose a category.";
    const price = Number(form.price);
    if (!form.price || Number.isNaN(price) || price <= 0)
      errs.price = "Enter a price greater than ₹0.";
    if (price > 10_000_000) errs.price = "That price looks too high — please double-check.";
    if (!form.condition) errs.condition = "Choose the product condition.";
    if (form.description.trim().length < 20)
      errs.description = "Describe the item in at least 20 characters.";
    if (!sel.collegeId) errs.collegeId = "Select the college where buyers can pick it up.";
    if (!form.agreeRules) errs.agreeRules = "Please agree to the marketplace rules.";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    const listing = createListing({
      title: form.title.trim(),
      category: form.category as ListingCategory,
      price,
      condition: form.condition as ProductCondition,
      description: form.description.trim(),
      collegeId: sel.collegeId,
      contactPreference: form.contactPreference,
      negotiable: form.negotiable,
      images: imagePreview ? [imagePreview] : undefined,
    });
    setSubmitting(false);
    toast.success(
      `Listing “${listing.title}” created locally (${formatINR(price)}). Nothing was sent to a server in this prototype.`,
    );
    navigate({ to: "/student/marketplace/$listingId", params: { listingId: listing.id } });
  };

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

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="mt-8 space-y-5"
        noValidate
      >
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
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" htmlFor="sell-category" error={errors.category} required>
            <Select
              id="sell-category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as ListingCategory })}
            >
              <option value="">Select category</option>
              {LISTING_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Condition" htmlFor="sell-condition" error={errors.condition} required>
            <Select
              id="sell-condition"
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value as ProductCondition })}
            >
              <option value="">Select condition</option>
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
          />
        </Field>

        <Field
          label="Description"
          htmlFor="sell-description"
          error={errors.description}
          hint="Include how long you used it, any defects, what's included, and a pickup spot."
          required
        >
          <Textarea
            id="sell-description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>

        <div>
          <p className="text-sm font-medium text-foreground">College (pickup location)</p>
          <div className="mt-1.5">
            <CollegeSelector
              state={sel.state}
              city={sel.city}
              collegeId={sel.collegeId}
              onChange={setSel}
              errors={{ collegeId: errors.collegeId }}
            />
          </div>
        </div>

        {/* Image upload preview — local only */}
        <div className="rounded-2xl border border-dashed border-border bg-secondary/40 p-4">
          <p className="text-sm font-medium text-foreground">Product image (optional)</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            JPG, PNG or WebP up to 3 MB. The preview stays on this device in the prototype.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onPickImage(e.target.files?.[0])}
            aria-label="Choose product image"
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
              <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
                Choose image
              </Button>
              {imageMeta ? <p className="text-xs text-muted-foreground">{imageMeta}</p> : null}
              {imagePreview ? (
                <button
                  type="button"
                  onClick={() => {
                    setImagePreview(null);
                    setImageMeta("");
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  className="flex items-center gap-1 text-xs text-destructive hover:underline"
                >
                  <Trash2 className="h-3 w-3" aria-hidden /> Remove image
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Contact preference"
            htmlFor="sell-contact"
            hint="How buyers can reach you. In-app keeps your details private."
          >
            <Select
              id="sell-contact"
              value={form.contactPreference}
              onChange={(e) =>
                setForm({ ...form, contactPreference: e.target.value as ContactPreference })
              }
            >
              <option value="in-app">In-app chat (recommended)</option>
              <option value="phone">Phone number</option>
              <option value="email">Email address</option>
            </Select>
          </Field>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={form.negotiable}
                onChange={(e) => setForm({ ...form, negotiable: e.target.checked })}
                className="h-4 w-4 rounded border-input accent-[var(--primary)]"
              />
              Price is negotiable
            </label>
          </div>
        </div>

        <div>
          <label className="flex items-start gap-2 text-sm text-foreground">
            <input
              type="checkbox"
              checked={form.agreeRules}
              onChange={(e) => setForm({ ...form, agreeRules: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-input accent-[var(--primary)]"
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

        <DemoNote>
          Submitting here only saves the listing to your local demo state — it is not published to
          other students and not sent to a server.
        </DemoNote>

        <Button type="submit" size="lg" disabled={submitting} className="w-full sm:w-auto">
          Submit listing
        </Button>
      </form>
    </PageContainer>
  );
}
