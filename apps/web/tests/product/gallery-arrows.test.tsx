import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ProductGallery } from "../../components/product/ProductGallery";

afterEach(cleanup);

const images = [
  { src: "/a.webp", alt: "a" },
  { src: "/b.webp", alt: "b" },
  { src: "/c.webp", alt: "c" },
];
const main = () => screen.getAllByRole("img", { name: "Bag" })[0]!.getAttribute("src");

describe("ProductGallery arrows", () => {
  it("next / previous move between photos and loop", () => {
    render(<ProductGallery images={images} productName="Bag" />);
    expect(main()).toBe("/a.webp");
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(main()).toBe("/b.webp");
    expect(screen.getByText("2 / 3")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(main()).toBe("/c.webp");
  });

  it("keyboard arrows work on the main image", () => {
    render(<ProductGallery images={images} productName="Bag" />);
    fireEvent.keyDown(screen.getByRole("button", { name: "Next photo" }).parentElement!, { key: "ArrowRight" });
    expect(main()).toBe("/b.webp");
  });

  it("shows no arrows with a single photo", () => {
    render(<ProductGallery images={[images[0]!]} productName="Bag" />);
    expect(screen.queryByRole("button", { name: "Next photo" })).toBeNull();
  });
});
