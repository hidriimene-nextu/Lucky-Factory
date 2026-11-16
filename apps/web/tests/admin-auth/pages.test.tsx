import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { closeDb } from "@lf/db/connection";

beforeAll(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
  process.env.ADMIN_PASSWORD = "test-admin-secret";
});
afterEach(() => cleanup());
afterAll(async () => {
  await closeDb();
});

const closestText = (el: HTMLElement, re: RegExp) => {
  let cur: HTMLElement | null = el;
  for (let i = 0; i < 4 && cur; i++, cur = cur.parentElement) {
    if (re.test(cur.textContent ?? "")) return true;
  }
  return false;
};

describe("admin dashboard", () => {
  it("shows order count and pending customization count with links", async () => {
    const { default: AdminPage } = await import("../../app/admin/page");
    render(await AdminPage());
    const orders = screen.getAllByText(/^\s*Commandes\s*$/);
    expect(orders.some((el) => closestText(el, /\b3\b/))).toBe(true);
    const pending = screen.getAllByText(/Personnalisations à valider/);
    expect(pending.some((el) => closestText(el, /\b2\b/))).toBe(true);
    const hrefs = Array.from(document.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/admin/commandes");
    expect(hrefs).toContain("/admin/personnalisations");
  }, 30000);
});

describe("admin login page", () => {
  it("has a password field labelled Mot de passe and a submit button", async () => {
    const { default: LoginPage } = await import("../../app/admin/login/page");
    render(<LoginPage />);
    const input = screen.getByLabelText(/Mot de passe/) as HTMLInputElement;
    expect(input.type).toBe("password");
    expect(screen.getByRole("button", { name: /Se connecter/ })).toBeTruthy();
  });
});
