import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DropZone } from "./DropZone";

describe("DropZone Component (components/upload/DropZone.tsx)", () => {
  it("should render the dropzone container, icons, titles, and file input", () => {
    const onFilesSelected = vi.fn();
    render(<DropZone onFilesSelected={onFilesSelected} />);

    expect(screen.getByText("Drop your documents here")).toBeInTheDocument();
    expect(screen.getByText(/Supports JPG, PNG, WEBP, HEIC, PDF/i)).toBeInTheDocument();
    
    // Check if input element is present
    const fileInput = screen.getByTestId("file-input");
    expect(fileInput).toBeInTheDocument();
    expect(fileInput.getAttribute("type")).toBe("file");
    expect(fileInput.getAttribute("multiple")).not.toBeNull();
  });

  it("should add active hover classes during drag-over state", () => {
    const onFilesSelected = vi.fn();
    render(<DropZone onFilesSelected={onFilesSelected} />);

    const dropContainer = screen.getByTestId("drop-zone-container");

    const getClasses = () => dropContainer.className.split(" ");

    // Before drag over, active classes should not be present, but default classes should
    expect(getClasses()).toContain("border-border-strong");
    expect(getClasses()).not.toContain("border-primary");

    // Drag enter
    fireEvent.dragEnter(dropContainer);
    expect(getClasses()).toContain("border-primary");
    expect(getClasses()).toContain("bg-primary-subtle");

    // Drag leave
    fireEvent.dragLeave(dropContainer);
    expect(getClasses()).not.toContain("border-primary");
    expect(getClasses()).not.toContain("bg-primary-subtle");
  });

  it("should trigger onFilesSelected callback when valid files are selected via input", () => {
    const onFilesSelected = vi.fn();
    render(<DropZone onFilesSelected={onFilesSelected} />);

    const fileInput = screen.getByTestId("file-input") as HTMLInputElement;
    const file = new File(["test-content"], "invoice.pdf", { type: "application/pdf" });

    // Simulate input change
    fireEvent.change(fileInput, {
      target: { files: [file] },
    });

    expect(onFilesSelected).toHaveBeenCalledTimes(1);
    expect(onFilesSelected).toHaveBeenCalledWith([file]);
  });

  it("should trigger onFilesSelected callback when valid files are dropped", () => {
    const onFilesSelected = vi.fn();
    render(<DropZone onFilesSelected={onFilesSelected} />);

    const dropContainer = screen.getByTestId("drop-zone-container");
    const file = new File(["test-content"], "receipt.png", { type: "image/png" });

    // Simulate drop event
    fireEvent.drop(dropContainer, {
      dataTransfer: {
        files: [file],
        types: ["Files"],
      },
    });

    expect(onFilesSelected).toHaveBeenCalledTimes(1);
    expect(onFilesSelected).toHaveBeenCalledWith([file]);
  });

  it("should display a validation error message when a file exceeds the size limit", () => {
    const onFilesSelected = vi.fn();
    render(<DropZone onFilesSelected={onFilesSelected} maxSize={10 * 1024 * 1024} />);

    const dropContainer = screen.getByTestId("drop-zone-container");
    
    // Create a large file (15MB)
    const largeFile = new File(["a".repeat(15 * 1024 * 1024)], "huge-file.pdf", { type: "application/pdf" });

    fireEvent.drop(dropContainer, {
      dataTransfer: {
        files: [largeFile],
        types: ["Files"],
      },
    });

    // onFilesSelected should not be called
    expect(onFilesSelected).not.toHaveBeenCalled();

    // Error banner should show up
    expect(screen.getByText(/file exceeds the 10MB limit/i)).toBeInTheDocument();
  });

  it("should display a validation error message when a file exceeds 50MB", () => {
    const onFilesSelected = vi.fn();
    render(<DropZone onFilesSelected={onFilesSelected} maxSize={50 * 1024 * 1024} />);

    const dropContainer = screen.getByTestId("drop-zone-container");
    
    // Create a file exceeding 50MB
    const largeFile = new File(["a".repeat(51 * 1024 * 1024)], "huge-file.pdf", { type: "application/pdf" });

    fireEvent.drop(dropContainer, {
      dataTransfer: {
        files: [largeFile],
        types: ["Files"],
      },
    });

    expect(onFilesSelected).not.toHaveBeenCalled();
    expect(screen.getByText(/file exceeds the 50MB limit/i)).toBeInTheDocument();
  });

  it("should display a validation error message when file has an invalid type", () => {
    const onFilesSelected = vi.fn();
    render(<DropZone onFilesSelected={onFilesSelected} />);

    const dropContainer = screen.getByTestId("drop-zone-container");
    const badFile = new File(["test-content"], "malicious.exe", { type: "application/x-msdownload" });

    fireEvent.drop(dropContainer, {
      dataTransfer: {
        files: [badFile],
        types: ["Files"],
      },
    });

    expect(onFilesSelected).not.toHaveBeenCalled();
    expect(screen.getByText(/invalid file type/i)).toBeInTheDocument();
  });
});
