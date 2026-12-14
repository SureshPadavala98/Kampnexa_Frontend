import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EditListingModal } from "@/components/EditListingModal";
import type { Listing } from "@/data/types";

const mockGetCategories = vi.fn();
const mockGetProductById = vi.fn();
const mockUpdateProduct = vi.fn();

vi.mock("@/services/marketplaceService", () => ({
  getCategories: (...args: unknown[]) => mockGetCategories(...args),
  getProductById: (...args: unknown[]) => mockGetProductById(...args),
  updateProduct: (...args: unknown[]) => mockUpdateProduct(...args),
}));

const baseListing: Listing = {
  id: "prod-1",
  title: "Scientific Calculator",
  category: "electronics",
  categoryName: "Electronics",
  price: 800,
  condition: "like-new",
  description: "",
  collegeId: "col-1",
  collegeName: "IIT Delhi",
  collegeShortName: "IITD",
  city: "New Delhi",
  state: "Delhi",
  postedAt: "2026-01-01T00:00:00Z",
  sellerName: "Rahul S.",
  contactPreference: "in-app",
  contactValue: null,
  negotiable: true,
  status: "active",
  isSaved: false,
  isOwner: true,
};

describe("EditListingModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCategories.mockResolvedValue([
      { id: "cat-1", name: "Books", slug: "books", description: "" },
      { id: "cat-2", name: "Electronics", slug: "electronics", description: "" },
    ]);
  });

  it("fetches full details when opened with a partial listing and preserves description & contactPreference", async () => {
    const fullListing: Listing = {
      ...baseListing,
      categoryId: "cat-2",
      description: "Casio FX-991EX in great condition with box.",
      contactPreference: "phone",
    };
    mockGetProductById.mockResolvedValue(fullListing);
    mockUpdateProduct.mockResolvedValue({ ...fullListing, price: 750 });

    const onSaved = vi.fn();
    const onClose = vi.fn();
    render(<EditListingModal open listing={baseListing} onClose={onClose} onSaved={onSaved} />);

    await waitFor(() => expect(mockGetProductById).toHaveBeenCalledWith("prod-1"));

    const descriptionInput = (await screen.findByLabelText(/Description/i)) as HTMLTextAreaElement;
    await waitFor(() =>
      expect(descriptionInput.value).toBe("Casio FX-991EX in great condition with box."),
    );

    const contactSelect = screen.getByLabelText(/Contact preference/i) as HTMLSelectElement;
    expect(contactSelect.value).toBe("phone");

    const priceInput = screen.getByLabelText(/^Price \(₹\)/i) as HTMLInputElement;
    fireEvent.change(priceInput, { target: { value: "750" } });
    fireEvent.click(screen.getByRole("button", { name: /Save changes/i }));

    await waitFor(() =>
      expect(mockUpdateProduct).toHaveBeenCalledWith(
        "prod-1",
        expect.objectContaining({
          category_id: "cat-2",
          price: 750,
          description: "Casio FX-991EX in great condition with box.",
          contact_preference: "phone",
        }),
      ),
    );
    expect(onSaved).toHaveBeenCalled();
  });

  it("uses already-present full details without refetching", async () => {
    const fullListing: Listing = {
      ...baseListing,
      categoryId: "cat-2",
      description: "Casio FX-991EX in great condition with box.",
      contactPreference: "email",
    };

    render(
      <EditListingModal open listing={fullListing} onClose={vi.fn()} onSaved={vi.fn()} />,
    );

    await waitFor(() => expect(mockGetCategories).toHaveBeenCalled());
    expect(mockGetProductById).not.toHaveBeenCalled();
    expect((screen.getByLabelText(/Description/i) as HTMLTextAreaElement).value).toBe(
      "Casio FX-991EX in great condition with box.",
    );
    expect((screen.getByLabelText(/Contact preference/i) as HTMLSelectElement).value).toBe(
      "email",
    );
  });
});
