import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CollegeSelector } from "@/components/CollegeSelector";

vi.mock("@/services/collegeService", () => ({
  getColleges: vi.fn().mockResolvedValue([
    {
      id: "col-1",
      name: "Koneru Lakshmaiah Education Foundation",
      short_name: "KL University",
      state: "Andhra Pradesh",
      city: "Vijayawada",
      verification_status: "verified",
    },
    {
      id: "col-2",
      name: "Velagapudi Ramakrishna Siddhartha Engineering College",
      short_name: "VR Siddhartha",
      state: "Andhra Pradesh",
      city: "Vijayawada",
      verification_status: "pending",
    },
  ]),
  getLocations: vi.fn().mockResolvedValue([
    {
      name: "Andhra Pradesh",
      cities: ["Vijayawada", "Visakhapatnam"],
    },
    {
      name: "Karnataka",
      cities: ["Bengaluru"],
    },
    {
      name: "Telangana",
      cities: ["Hyderabad", "Warangal"],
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
  it("lists only Andhra Pradesh and Telangana in the State dropdown", async () => {
    render(<Harness />);

    const stateSelect = (await screen.findByLabelText(/^State/i)) as HTMLSelectElement;
    await waitFor(() => expect(stateSelect.disabled).toBe(false));

    const optionValues = Array.from(stateSelect.options).map((o) => o.value);
    expect(optionValues).toEqual(["", "Andhra Pradesh", "Telangana"]);
  });

  it("automatically selects 'Other (my college isn't listed)' when city 'Other (type it)' is chosen", async () => {
    render(<Harness />);

    const cityCombobox = await screen.findByRole("combobox", { name: /^City/i });
    await waitFor(() => expect(cityCombobox).not.toBeDisabled());

    fireEvent.click(cityCombobox);
    fireEvent.click(await screen.findByRole("button", { name: /Other \(type it\)/i }));

    const collegeCombobox = screen.getByRole("combobox", { name: /^College/i });
    expect(collegeCombobox).toHaveTextContent(/Other \(my college isn't listed\)/i);
    expect(screen.getByLabelText(/Your college's full name/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Choose from the list/i }));
    expect(collegeCombobox).toHaveTextContent(/Choose a state and city first/i);
    expect(screen.queryByLabelText(/Your college's full name/i)).not.toBeInTheDocument();
  });

  it("opens searchable city and college popovers and lets user filter and select", async () => {
    render(<Harness />);

    const cityCombobox = await screen.findByRole("combobox", { name: /^City/i });
    await waitFor(() => expect(cityCombobox).not.toBeDisabled());
    fireEvent.click(cityCombobox);

    const citySearchInput = await screen.findByPlaceholderText(/Search city/i);
    fireEvent.change(citySearchInput, { target: { value: "Vija" } });
    expect(screen.getByText("Vijayawada")).toBeInTheDocument();
    expect(screen.queryByText("Visakhapatnam")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Vijayawada"));

    await waitFor(() => expect(cityCombobox).toHaveTextContent("Vijayawada"));
    await waitFor(() =>
      expect(screen.queryByPlaceholderText(/Search city/i)).not.toBeInTheDocument(),
    );

    const collegeCombobox = screen.getByRole("combobox", { name: /^College/i });
    expect(collegeCombobox).not.toBeDisabled();
    fireEvent.click(collegeCombobox);

    const searchInput = await screen.findByPlaceholderText(/Search college name/i);
    fireEvent.change(searchInput, { target: { value: "Siddhartha" } });

    expect(
      screen.getByText("Velagapudi Ramakrishna Siddhartha Engineering College"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Koneru Lakshmaiah Education Foundation")).not.toBeInTheDocument();

    fireEvent.click(screen.getByText("Velagapudi Ramakrishna Siddhartha Engineering College"));
    expect(collegeCombobox).toHaveTextContent(
      /Velagapudi Ramakrishna Siddhartha Engineering College \(VR Siddhartha\)/i,
    );
  });

  it("automatically selects 'Other (my college isn't listed)' when the selected city has no colleges", async () => {
    render(<Harness />);

    const cityCombobox = await screen.findByRole("combobox", { name: /^City/i });
    await waitFor(() => expect(cityCombobox).not.toBeDisabled());
    fireEvent.click(cityCombobox);

    fireEvent.click(await screen.findByText("Visakhapatnam"));
    await waitFor(() => expect(cityCombobox).toHaveTextContent("Visakhapatnam"));

    const collegeCombobox = screen.getByRole("combobox", { name: /^College/i });
    expect(collegeCombobox).toHaveTextContent(/Other \(my college isn't listed\)/i);
    expect(screen.getByLabelText(/Your college's full name/i)).toBeInTheDocument();
  });
});
