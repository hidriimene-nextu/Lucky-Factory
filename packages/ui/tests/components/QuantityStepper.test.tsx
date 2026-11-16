import { describe, it, expect, afterEach, vi } from "vitest";
import { render, cleanup, fireEvent } from "@testing-library/react";
import { QuantityStepper } from "@lf/ui/components/QuantityStepper";

afterEach(cleanup);
const Q = QuantityStepper as any;
const dec = (c: HTMLElement) => c.querySelector('[aria-label="Diminuer la quantité"]') as HTMLButtonElement;
const inc = (c: HTMLElement) => c.querySelector('[aria-label="Augmenter la quantité"]') as HTMLButtonElement;

describe("QuantityStepper", () => {
  it("renders two labelled buttons", () => {
    const { container } = render(<Q value={2} onChange={() => {}} />);
    expect(dec(container).tagName).toBe("BUTTON");
    expect(inc(container).tagName).toBe("BUTTON");
  });

  it("shows value in an aria-live=polite element", () => {
    const { container } = render(<Q value={5} onChange={() => {}} />);
    expect(container.querySelector('[aria-live="polite"]')!.textContent).toContain("5");
  });

  it("increment calls onChange(value+1)", () => {
    const onChange = vi.fn();
    const { container } = render(<Q value={2} onChange={onChange} />);
    fireEvent.click(inc(container));
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it("decrement calls onChange(value-1)", () => {
    const onChange = vi.fn();
    const { container } = render(<Q value={2} onChange={onChange} />);
    fireEvent.click(dec(container));
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it("decrement disabled at default min 1", () => {
    const { container } = render(<Q value={1} onChange={() => {}} />);
    expect(dec(container).disabled).toBe(true);
    expect(inc(container).disabled).toBe(false);
  });

  it("increment disabled at default max 99", () => {
    const { container } = render(<Q value={99} onChange={() => {}} />);
    expect(inc(container).disabled).toBe(true);
    expect(dec(container).disabled).toBe(false);
  });

  it("respects custom min/max", () => {
    const { container } = render(<Q value={3} min={3} max={3} onChange={() => {}} />);
    expect(dec(container).disabled).toBe(true);
    expect(inc(container).disabled).toBe(true);
  });

  it("never calls onChange below min", () => {
    const onChange = vi.fn();
    const { container } = render(<Q value={1} onChange={onChange} />);
    fireEvent.click(dec(container));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("never calls onChange above max", () => {
    const onChange = vi.fn();
    const { container } = render(<Q value={10} max={10} onChange={onChange} />);
    fireEvent.click(inc(container));
    expect(onChange).not.toHaveBeenCalled();
  });
});
