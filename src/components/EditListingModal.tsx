import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2, ImagePlus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/kampnexa-button";
import { Field, Input, Select, Textarea } from "@/components/ui/kampnexa-input";
import { CONDITIONS, type ContactPreference, type ProductCondition } from "@/data/types";
import { getCategories, updateProduct } from "@/services/marketplaceService";
import type { BackendCategory, BackendProductDetail } from "@/types/marketplace";
import { toBackendCondition, toBackendContactPref } from "@/types/marketplace";
import { ApiError } from "@/lib/apiClient";

export interface EditListingModalProps {
  open: boolean;
  onClose: () => void;
  listingId: string;
  initialData: {
    title: string;
    price: number;
    condition: ProductCondition | string;
    description: string;
    negotiable: boolean;
    contactPreference?: ContactPreference | string;
    categorySlug?: string;
    imageUrl?: string | null;
  };
  onSuccess: (updatedProduct: BackendProductDetail) => void;
}

export function EditListingModal({
  open,
  onClose,
  listingId,
  initialData,
  onSuccess,
}: EditListingModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [categories, setCategories] = useState<BackendCategory[]>([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: initialData.title || "",
    categoryId: "",
    price: String(initialData.price || ""),
    condition: (initialData.condition || "good") as ProductCondition,
    description: initialData.description || "",
    contactPreference: (initialData.contactPreference || "in-app") as ContactPreference,
    negotiable: initialData.negotiable ?? true,
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(initialData.imageUrl || null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    getCategories()
      .then((cats) => {
        setCategories(cats);
        // Match category
        if (initialData.categorySlug) {
          const match = cats.find((c) => c.slug === initialData.categorySlug || c.id === initialData.categorySlug);
          if (match) {
            setForm((f) => ({ ...f, categoryId: match.id }));
          } else if (cats.length > 0) {
            setForm((f) => ({ ...f, categoryId: cats[0].id }));
          }
        } else if (cats.length > 0 && !form.categoryId) {
          setForm((f) => ({ ...f, categoryId: cats[0].id }));
        }
      })
      .catch(() => {});

    setForm({
      title: initialData.title || "",
      categoryId: form.categoryId || "",
      price: String(initialData.price || ""),
      condition: (initialData.condition || "good") as ProductCondition,
      description: initialData.description || "",
      contactPreference: (initialData.contactPreference || "in-app") as ContactPreference,
      negotiable: initialData.negotiable ?? true,
    });
    setImagePreview(initialData.imageUrl || null);
    setImageFile(null);
    setErrors({});
  }, [open, listingId, initialData]);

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
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const errs: Record<string, string> = {};
    if (form.title.trim().length < 5) {
      errs.title = "Give the listing a clear title (at least 5 characters).";
    }
    const numPrice = Number(form.price);
    if (!form.price || Number.isNaN(numPrice) || numPrice <= 0) {
      errs.price = "Enter a price greater than ₹0.";
    }
    if (form.description.trim().length < 15) {
      errs.description = "Describe the item in at least 15 characters.";
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const updated = await updateProduct(listingId, {
        title: form.title.trim(),
        category_id: form.categoryId || undefined,
        price: numPrice,
        condition: toBackendCondition(form.condition),
        description: form.description.trim(),
        is_negotiable: form.negotiable,
        contact_preference: toBackendContactPref(form.contactPreference),
        image: imageFile || undefined,
      });

      toast.success("Listing updated successfully!");
      onSuccess(updated);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.data.errors) {
        const fieldErrors: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.data.errors)) {
          fieldErrors[k] = Array.isArray(v) ? v.join(" ") : String(v);
        }
        setErrors(fieldErrors);
      } else if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Failed to update listing. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit Listing" className="max-w-lg max-h-[90vh] overflow-y-auto">
      <form onSubmit={handleSave} className="space-y-4 pt-1">
        <Field label="Product Title" htmlFor="edit-title" error={errors.title} required>
          <Input
            id="edit-title"
            value={form.title}
            onChange={(e) => {
              setForm((f) => ({ ...f, title: e.target.value }));
              if (errors.title) setErrors((prev) => ({ ...prev, title: "" }));
            }}
            placeholder="e.g. Asus Tuf Gaming Laptop"
            disabled={saving}
            required
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Category" htmlFor="edit-category" error={errors.category_id} required>
            <Select
              id="edit-category"
              value={form.categoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              disabled={saving}
            >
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
              min={1}
              value={form.price}
              onChange={(e) => {
                setForm((f) => ({ ...f, price: e.target.value }));
                if (errors.price) setErrors((prev) => ({ ...prev, price: "" }));
              }}
              placeholder="e.g. 45000"
              disabled={saving}
              required
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Condition" htmlFor="edit-condition" error={errors.condition} required>
            <Select
              id="edit-condition"
              value={form.condition}
              onChange={(e) => setForm((f) => ({ ...f, condition: e.target.value as ProductCondition }))}
              disabled={saving}
            >
              {CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Contact Preference" htmlFor="edit-contact">
            <Select
              id="edit-contact"
              value={form.contactPreference}
              onChange={(e) => setForm((f) => ({ ...f, contactPreference: e.target.value as ContactPreference }))}
              disabled={saving}
            >
              <option value="in-app">In-app Chat</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="email">Email</option>
            </Select>
          </Field>
        </div>

        <Field label="Description" htmlFor="edit-description" error={errors.description} required>
          <Textarea
            id="edit-description"
            rows={3}
            value={form.description}
            onChange={(e) => {
              setForm((f) => ({ ...f, description: e.target.value }));
              if (errors.description) setErrors((prev) => ({ ...prev, description: "" }));
            }}
            placeholder="Describe specs, purchase date, reason for selling..."
            disabled={saving}
            required
          />
        </Field>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="edit-negotiable"
            checked={form.negotiable}
            onChange={(e) => setForm((f) => ({ ...f, negotiable: e.target.checked }))}
            className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
            disabled={saving}
          />
          <label htmlFor="edit-negotiable" className="text-xs font-medium text-foreground cursor-pointer">
            Price is negotiable
          </label>
        </div>

        {/* Optional Image Replacement */}
        <div>
          <label className="mb-1 block text-xs font-semibold text-foreground">Update Photo (Optional)</label>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => onPickImage(e.target.files?.[0])}
          />
          {imagePreview ? (
            <div className="relative flex items-center gap-3 rounded-xl border border-border p-2">
              <img src={imagePreview} alt="Preview" className="h-16 w-16 rounded-lg object-cover" />
              <div className="flex-1 min-w-0">
                <p className="truncate text-xs font-medium text-foreground">
                  {imageFile ? imageFile.name : "Current Photo"}
                </p>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="mt-1 text-xs text-primary hover:underline"
                >
                  Change image
                </button>
              </div>
              {imageFile && (
                <button
                  type="button"
                  onClick={() => {
                    setImageFile(null);
                    setImagePreview(initialData.imageUrl || null);
                  }}
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border py-4 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <ImagePlus className="h-4 w-4" /> Upload New Photo
            </button>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
