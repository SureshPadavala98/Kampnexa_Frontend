import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2, ImagePlus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input, Select, Textarea } from "@/components/ui/kampnexa-input";
import {
  CONDITIONS,
  type ContactPreference,
  type Listing,
  type ProductCondition,
} from "@/data/types";
import { getCategories, getProductById, updateProduct } from "@/services/marketplaceService";
import type { BackendCategory } from "@/types/marketplace";
import { toBackendCondition, toBackendContactPref } from "@/types/marketplace";
import { errorMessage, fieldErrors } from "@/lib/apiClient";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export interface EditListingModalProps {
  open: boolean;
  onClose: () => void;
  listing: Listing;
  onSaved: (updated: Listing) => void;
}

interface FormState {
  title: string;
  categoryId: string;
  price: string;
  condition: ProductCondition;
  description: string;
  contactPreference: ContactPreference;
  negotiable: boolean;
}

function formFromListing(listing: Listing): FormState {
  return {
    title: listing.title,
    categoryId: listing.categoryId ?? "",
    price: String(listing.price || ""),
    condition: listing.condition,
    description: listing.description,
    contactPreference: listing.contactPreference,
    negotiable: listing.negotiable,
  };
}

function matchCategory(cats: BackendCategory[], listing: Listing): string {
  if (listing.categoryId) {
    const byId = cats.find((c) => c.id === listing.categoryId);
    if (byId) return byId.id;
  }
  const byName = cats.find(
    (c) =>
      c.slug === listing.category || c.name.toLowerCase() === listing.categoryName.toLowerCase(),
  );
  return byName?.id ?? cats[0]?.id ?? "";
}

function hasFullListingDetails(listing: Listing): boolean {
  return Boolean(listing.description.trim()) && Boolean(listing.categoryId);
}

/** Owner-only modal to edit a marketplace listing's details and photo. */
export function EditListingModal({ open, onClose, listing, onSaved }: EditListingModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [categories, setCategories] = useState<BackendCategory[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailFailed, setDetailFailed] = useState(false);
  const [form, setForm] = useState<FormState>(() => formFromListing(listing));
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(listing.images?.[0] ?? null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [categoriesFailed, setCategoriesFailed] = useState(false);

  // Reset the form each time the modal opens (or a different listing is edited).
  useEffect(() => {
    if (!open) return;
    let active = true;
    const needsDetailFetch = !hasFullListingDetails(listing);
    setForm(formFromListing(listing));
    setImageFile(null);
    setImagePreview(listing.images?.[0] ?? null);
    setErrors({});
    setCategoriesFailed(false);
    setDetailFailed(false);
    setLoadingDetails(needsDetailFetch);

    const categoriesPromise = getCategories()
      .then((cats) => {
        if (!active) return [] as BackendCategory[];
        setCategories(cats);
        return cats;
      })
      .catch(() => {
        if (active) setCategoriesFailed(true);
        return [] as BackendCategory[];
      });

    const detailPromise = needsDetailFetch
      ? getProductById(listing.id).catch(() => {
          if (active) setDetailFailed(true);
          return null;
        })
      : Promise.resolve(listing);

    Promise.all([categoriesPromise, detailPromise]).then(([cats, resolvedListing]) => {
      if (!active) return;
      const target = resolvedListing ?? listing;
      if (needsDetailFetch && resolvedListing) {
        setForm(formFromListing(resolvedListing));
        setImagePreview(resolvedListing.images?.[0] ?? null);
      }
      if (cats.length > 0) {
        setForm((f) => ({ ...f, categoryId: matchCategory(cats, target) }));
      }
      setLoadingDetails(false);
    });

    return () => {
      active = false;
    };
  }, [open, listing]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const onPickImage = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file (JPG, PNG or WebP).");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image is larger than 5 MB. Please choose a smaller one.");
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const price = Number(form.price);
    if (form.title.trim().length < 5)
      errs.title = "Give the listing a clear title (at least 5 characters).";
    if (!form.price || Number.isNaN(price) || price <= 0)
      errs.price = "Enter a price greater than ₹0.";
    if (price > 10_000_000) errs.price = "That price looks too high — please double-check.";
    if (form.description.trim().length < 15)
      errs.description = "Describe the item in at least 15 characters.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const updated = await updateProduct(listing.id, {
        title: form.title.trim(),
        category_id: form.categoryId || undefined,
        price,
        condition: toBackendCondition(form.condition),
        description: form.description.trim(),
        is_negotiable: form.negotiable,
        contact_preference: toBackendContactPref(form.contactPreference),
        image: imageFile ?? undefined,
      });
      toast.success("Listing updated.");
      onSaved(updated);
      onClose();
    } catch (err) {
      const perField = fieldErrors(err);
      if (Object.keys(perField).length) setErrors(perField);
      else toast.error(errorMessage(err, "Failed to update listing. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const formLocked = saving || loadingDetails || detailFailed;

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title="Edit listing"
      className="max-h-[90vh] max-w-lg overflow-y-auto"
    >
      <form onSubmit={handleSave} className="space-y-4 pt-1" noValidate>
        {loadingDetails ? (
          <p className="flex items-center gap-2 rounded-xl border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading listing details…
          </p>
        ) : null}
        {detailFailed ? (
          <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
            Couldn&apos;t load the full listing details. Please close and try again.
          </p>
        ) : null}
        {errors.non_field_errors ? (
          <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
            {errors.non_field_errors}
          </p>
        ) : null}

        <Field label="Title" htmlFor="edit-title" error={errors.title} required>
          <Input
            id="edit-title"
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            maxLength={200}
            disabled={formLocked}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Category" htmlFor="edit-category" error={errors.category_id} required>
            <Select
              id="edit-category"
              value={form.categoryId}
              onChange={(e) => update("categoryId", e.target.value)}
              disabled={formLocked || categories.length === 0}
            >
              {categories.length === 0 ? (
                <option value="">
                  {categoriesFailed ? "Couldn't load categories" : "Loading…"}
                </option>
              ) : null}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Price (₹)" htmlFor="edit-price" error={errors.price} required>
            <Input
              id="edit-price"
              type="number"
              inputMode="numeric"
              min={1}
              value={form.price}
              onChange={(e) => update("price", e.target.value)}
              disabled={formLocked}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Condition" htmlFor="edit-condition" error={errors.condition} required>
            <Select
              id="edit-condition"
              value={form.condition}
              onChange={(e) => update("condition", e.target.value as ProductCondition)}
              disabled={formLocked}
            >
              {CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Contact preference"
            htmlFor="edit-contact"
            error={errors.contact_preference}
          >
            <Select
              id="edit-contact"
              value={form.contactPreference}
              onChange={(e) => update("contactPreference", e.target.value as ContactPreference)}
              disabled={formLocked}
            >
              <option value="in-app">In-app chat</option>
              <option value="phone">Phone</option>
              <option value="email">Email</option>
            </Select>
          </Field>
        </div>

        <Field label="Description" htmlFor="edit-description" error={errors.description} required>
          <Textarea
            id="edit-description"
            rows={4}
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            disabled={formLocked}
          />
        </Field>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
          <input
            type="checkbox"
            checked={form.negotiable}
            onChange={(e) => update("negotiable", e.target.checked)}
            className="h-4 w-4 rounded border-border accent-primary"
            disabled={formLocked}
          />
          Price is negotiable
        </label>

        <div>
          <p className="mb-1 text-xs font-semibold text-foreground">Photo (optional)</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              onPickImage(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {imagePreview ? (
            <div className="flex items-center gap-3 rounded-xl border border-border p-2">
              <img src={imagePreview} alt="" className="h-16 w-16 rounded-lg object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">
                  {imageFile ? imageFile.name : "Current photo"}
                </p>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="mt-1 text-xs text-primary hover:underline"
                  disabled={formLocked}
                >
                  Change photo
                </button>
              </div>
              {imageFile ? (
                <button
                  type="button"
                  aria-label="Discard new photo"
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(listing.images?.[0] ?? null);
                  }}
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={formLocked}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border py-4 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <ImagePlus className="h-4 w-4" /> Upload a photo
            </button>
          )}
          {errors.image ? <p className="mt-1 text-xs text-destructive">{errors.image}</p> : null}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={formLocked}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
