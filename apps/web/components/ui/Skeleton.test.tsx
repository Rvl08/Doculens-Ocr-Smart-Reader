import React from "react";
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Skeleton } from "./Skeleton";

describe("Skeleton Component (components/ui/Skeleton.tsx)", () => {
  it("applies general skeleton classes", () => {
    const { container } = render(<Skeleton />);
    expect(container.firstChild).toHaveClass("animate-pulse");
    expect(container.firstChild).toHaveClass("bg-slate-200");
  });

  it("applies variant classes correctly", () => {
    const { container: textSkel } = render(<Skeleton variant="text" />);
    expect(textSkel.firstChild).toHaveClass("h-4");

    const { container: paraSkel } = render(<Skeleton variant="paragraph" />);
    expect(paraSkel.firstChild).toHaveClass("h-24");

    const { container: thumbSkel } = render(<Skeleton variant="thumbnail" />);
    expect(thumbSkel.firstChild).toHaveClass("rounded-lg");

    const { container: circSkel } = render(<Skeleton variant="circular" />);
    expect(circSkel.firstChild).toHaveClass("rounded-full");
  });

  it("applies inline style width and height correctly", () => {
    const { container } = render(<Skeleton width="100px" height="50px" />);
    const el = container.firstChild as HTMLDivElement;
    expect(el.style.width).toBe("100px");
    expect(el.style.height).toBe("50px");
  });

  it("merges custom classNames", () => {
    const { container } = render(<Skeleton className="custom-class" />);
    expect(container.firstChild).toHaveClass("custom-class");
  });
});
