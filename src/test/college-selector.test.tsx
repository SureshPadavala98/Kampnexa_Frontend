import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CollegeSelector } from "@/components/CollegeSelector";

vi.mock("@/services/collegeService", () => ({
  getColleges: vi.fn().mockResolvedValue([
    {
      id: "col-1",
      name: "KL University",
      state: "Andhra Pradesh",
      city: "Vijayawada",
      verification_status: "verified",
    },
  ]),
  getLocations: vi.fn().mockResolvedValue([
    {
      name: "Andhra Pradesh",
      cities: ["Vijayawada", "Visakhapatnam"],
    },
  ]),
  extractStates: vi.fn(() => ["Andhra Pradesh"]),
  extractCitiesForState: vi.fn(() => ["Vijayawada"]),
  createCollege: vi.fn(),
}));

function Harness() {
  const [sel, setSel] = useState({ state: "Andhra Pradesh", city: "", collegeId: "" });
  return (
    <CollegeSelector
      state={sel.state}
      city={sel.city}
      collegeId={sel.collegeId}
      onChange={setSel}
    />
  );
}

describe("CollegeSelector", () => {
  it("automatically selects 'Other (my college isn't listed)' when city 'Other (type it)' is chosen", async () => {
    render(<Harness />);

    const citySelect = (await screen.findByLabelText(/City/i)) as HTMLSelectElement;
    await waitFor(() => expect(citySelect.disabled).toBe(false));

    fireEvent.change(citySelect, { target: { value: "__other__" } });

    const collegeSelect = screen.getByLabelText(/^College/i) as HTMLSelectElement;
    expect(collegeSelect.value).toBe("__other__");
    expect(screen.getByLabelText(/Your college's full name/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Choose from the list/i }));
    expect(collegeSelect.value).toBe("");
    expect(screen.queryByLabelText(/Your college's full name/i)).not.toBeInTheDocument();
  });
});
