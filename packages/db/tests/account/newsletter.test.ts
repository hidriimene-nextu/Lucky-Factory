import { afterAll, beforeAll, expect, it } from "vitest";
import { createDb, type Db } from "@lf/db/connection";
import { subscribeToNewsletter } from "@lf/db/newsletter";
import { createUser, getAccountProfile, updateAccountProfile } from "@lf/db/users";

let db: Db;
beforeAll(async () => {
  db = await createDb({ dataDir: "memory://" });
});
afterAll(async () => {
  await db.close();
});

it("subscribes once (idempotent, case-insensitive) and flags a matching account", async () => {
  const u = await createUser({ email: "news@test.dev", name: "N", password: "password123" }, db);
  expect(await subscribeToNewsletter("News@Test.dev", db)).toBe(true);
  expect(await subscribeToNewsletter("news@test.dev", db)).toBe(false);
  expect((await getAccountProfile(u.id, db))?.newsletter).toBe(true);
});

it("turning the preference off in settings removes the address from the list", async () => {
  const u = await createUser({ email: "off@test.dev", name: "O", password: "password123" }, db);
  await subscribeToNewsletter("off@test.dev", db);
  await updateAccountProfile(u.id, { name: "O", email: "off@test.dev", newsletter: false }, db);
  const r = await db.query("SELECT 1 FROM newsletter_subscribers WHERE email = 'off@test.dev'");
  expect(r.rows).toHaveLength(0);
});
