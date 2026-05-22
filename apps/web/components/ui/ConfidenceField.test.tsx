import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ConfidenceField } from "./ConfidenceField";

describe("ConfidenceField Component (components/ui/ConfidenceField.tsx)", () => {
  it("renders label and wrapped children correctly", () => {
    render(
      <ConfidenceField label="Invoice Date" value={0.95}>
        <input placeholder="Enter date" />
      </ConfidenceField>
    );
    expect(screen.getByText("Invoice Date")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Enter date")).toBeInTheDocument();
  });

  it("applies error ring classes when value is low confidence (< 0.5)", () => {
    const { container } = render(
      <ConfidenceField label="Total Amount" value={0.3}>
        <input placeholder="Enter amount" />
      </ConfidenceField>
    );
    // The wrapper of the children should have the ring class
    const wrapper = container.querySelector(".ring-1");
    expect(wrapper).toBeInTheDocument();
    expect(wrapper).toHaveClass("ring-error/30");
  });

  it("does not apply error ring classes when value is high confidence (> 0.5)", () => {
    const { container } = render(
      <ConfidenceField label="Total Amount" value={0.85}>
        <input placeholder="Enter amount" />
      </ConfidenceField>
    );
    const wrapper = container.querySelector(".ring-1");
    expect(wrapper).not.toBeInTheDocument();
  });

  it("renders the tooltip icon and reason when present", () => {
    render(
      <ConfidenceField label="Total Amount" value={0.4} reason="Low resolution scan.">
        <input placeholder="Enter amount" />
      </ConfidenceField>
    );
    expect(screen.getByText("Low resolution scan.")).toBeInTheDocument();
  });
});
