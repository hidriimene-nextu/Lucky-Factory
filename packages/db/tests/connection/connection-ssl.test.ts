import { describe, expect, it } from "vitest";
import { needsSsl } from "@lf/db/connection";

describe("needsSsl", () => {
  it("is true when the URL asks for sslmode=require", () => {
    expect(needsSsl("postgres://user:pw@db.example.com:5432/lf?sslmode=require")).toBe(true);
  });

  it("is true when the hostname ends with .supabase.com", () => {
    expect(needsSsl("postgres://user:pw@db.abcproject.supabase.com:6543/postgres")).toBe(true);
  });

  it("is false for a plain local connection string", () => {
    expect(needsSsl("postgres://localhost:5432/db")).toBe(false);
  });
});
