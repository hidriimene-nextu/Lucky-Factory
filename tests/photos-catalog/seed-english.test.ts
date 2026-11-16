/** db/seed.sql: user-facing text fields are in English. */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { frenchProseReason, hasEnglishStopword, rows, seededDb } from "./helpers";
import {
  FRENCH_FABRIC_NAME_WORDS, FRENCH_FABRIC_NAMES, FRENCH_ORIGIN_WORDS,
  FRENCH_PRODUCT_NAME_WORDS, FRENCH_RAISONS,
} from "./fixtures";

let db: PGlite;
beforeAll(async () => { db = await seededDb(); }, 60_000);
afterAll(async () => { await db?.close(); });

type Row = { key: string; text: string | null };

/** Collect rows whose text is French-looking prose. */
const frenchProse = (r: Row[]) =>
  r.flatMap(({ key, text }) => {
    const why = frenchProseReason(text ?? "");
    return why ? [`${key}: ${why}`] : [];
  });
const noEnglish = (r: Row[]) =>
  r.filter(({ text }) => !hasEnglishStopword(text ?? "")).map(({ key, text }) => `${key}: ${text}`);

describe("seed is in English", () => {
  it("product names contain no French words (Lilas, Lin, Vichy, Papillons, Velours)", async () => {
    const r = await rows<{ slug: string; name: string }>(db, "SELECT slug, name FROM products ORDER BY slug");
    expect(r.filter((x) => FRENCH_PRODUCT_NAME_WORDS.test(x.name))).toEqual([]);
  });

  it("product descriptions are not French", async () => {
    const r = await rows<Row>(db, "SELECT slug AS key, description AS text FROM products ORDER BY slug");
    expect(frenchProse(r)).toEqual([]);
  });

  it("product stories are not French", async () => {
    const r = await rows<Row>(db, "SELECT slug AS key, story AS text FROM products ORDER BY slug");
    expect(frenchProse(r)).toEqual([]);
  });

  it("product stories read as English prose", async () => {
    const r = await rows<Row>(db, "SELECT slug AS key, story AS text FROM products ORDER BY slug");
    expect(noEnglish(r)).toEqual([]);
  });

  it("fabric names are all changed from the French originals", async () => {
    const r = await rows<{ name: string }>(db, "SELECT name FROM fabrics ORDER BY id");
    expect(r.map((x) => x.name).filter((n) => FRENCH_FABRIC_NAMES.includes(n))).toEqual([]);
  });

  it("fabric names contain no French words or accents", async () => {
    const r = await rows<{ slug: string; name: string }>(db, "SELECT slug, name FROM fabrics ORDER BY id");
    expect(r.filter((x) => FRENCH_FABRIC_NAME_WORDS.test(x.name) || /[éèêàçô]/.test(x.name))).toEqual([]);
  });

  it("fabric stories are not French", async () => {
    const r = await rows<Row>(db, "SELECT slug AS key, story AS text FROM fabrics ORDER BY id");
    expect(frenchProse(r)).toEqual([]);
  });

  it("fabric stories read as English prose", async () => {
    const r = await rows<Row>(db, "SELECT slug AS key, story AS text FROM fabrics ORDER BY id");
    expect(noEnglish(r)).toEqual([]);
  });

  it("fabric origins contain no French terms (collecte, friperie, vide-grenier...)", async () => {
    const r = await rows<{ slug: string; origin: string | null }>(db, "SELECT slug, origin FROM fabrics ORDER BY id");
    expect(r.filter((x) => FRENCH_ORIGIN_WORDS.test(x.origin ?? "") || frenchProseReason(x.origin ?? ""))).toEqual([]);
  });

  it("bag model names contain no accents", async () => {
    const r = await rows<{ slug: string; name: string }>(db, "SELECT slug, name FROM bag_models ORDER BY id");
    expect(r.filter((x) => /[éèêàçô]/.test(x.name))).toEqual([]);
  });

  it("bag model descriptions are not French", async () => {
    const r = await rows<Row>(db, "SELECT slug AS key, description AS text FROM bag_models ORDER BY id");
    expect(frenchProse(r)).toEqual([]);
  });

  it("bag model descriptions read as English prose", async () => {
    const r = await rows<Row>(db, "SELECT slug AS key, description AS text FROM bag_models ORDER BY id");
    expect(noEnglish(r)).toEqual([]);
  });

  it("customization analysis reasons differ from the French originals", async () => {
    const r = await rows<{ raison: string }>(db,
      "SELECT analysis->>'raison' AS raison FROM customization_requests ORDER BY id");
    expect(r.map((x) => x.raison).filter((t) => FRENCH_RAISONS.includes(t))).toEqual([]);
  });

  it("customization analysis reasons are not French", async () => {
    const r = await rows<Row>(db,
      "SELECT id::text AS key, analysis->>'raison' AS text FROM customization_requests ORDER BY id");
    expect(frenchProse(r)).toEqual([]);
  });
});
