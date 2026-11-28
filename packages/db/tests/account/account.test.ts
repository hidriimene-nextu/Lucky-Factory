import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb, createDb, type Db } from "@lf/db/connection";
import { listProducts } from "@lf/db/catalog";
import { addFavorites, listFavoriteSlugs, removeFavorite } from "@lf/db/favorites";
import {
  createAddress,
  deleteAddress,
  getDefaultAddress,
  listAddresses,
  setDefaultAddress,
  updateAddress,
} from "@lf/db/addresses";
import {
  AccountError,
  changeUserPassword,
  createUser,
  deleteUserAccount,
  getAccountProfile,
  getUserById,
  updateAccountProfile,
  verifyUserPassword,
} from "@lf/db/users";

let db: Db;
let slugs: string[];

beforeAll(async () => {
  db = await createDb({ dataDir: "memory://" });
  slugs = (await listProducts({}, db)).map((p) => p.slug);
});

afterAll(async () => {
  await db.close();
  await closeDb();
});

const addr = (over: Record<string, unknown> = {}) => ({
  fullName: "Ada Lovelace",
  line1: "1 rue de la Paix",
  city: "Bordeaux",
  postalCode: "33000",
  country: "FR",
  ...over,
});

describe("favorites", () => {
  it("adds, dedupes, ignores unknown slugs and removes", async () => {
    const u = await createUser({ email: "fav@test.dev", name: "Fav", password: "password123" }, db);
    expect(await listFavoriteSlugs(u.id, db)).toEqual([]);
    const after = await addFavorites(u.id, [slugs[0]!, slugs[0]!, "does-not-exist", slugs[1]!], db);
    expect(new Set(after)).toEqual(new Set([slugs[0], slugs[1]]));
    expect(await removeFavorite(u.id, slugs[0]!, db)).toEqual([slugs[1]]);
  });
});

describe("addresses", () => {
  it("first address becomes default; default can move; deleting default promotes another", async () => {
    const u = await createUser({ email: "addr@test.dev", name: "Addr", password: "password123" }, db);
    const a = await createAddress(u.id, addr({ label: "Home" }), db);
    expect(a.isDefault).toBe(true);
    const b = await createAddress(u.id, addr({ label: "Work", city: "Paris" }), db);
    expect(b.isDefault).toBe(false);
    expect(await setDefaultAddress(u.id, b.id, db)).toBe(true);
    expect((await getDefaultAddress(u.id, db))?.id).toBe(b.id);
    expect((await listAddresses(u.id, db)).filter((x) => x.isDefault)).toHaveLength(1);

    const edited = await updateAddress(u.id, a.id, addr({ label: "Home", city: "Lyon" }), db);
    expect(edited?.city).toBe("Lyon");

    expect(await deleteAddress(u.id, b.id, db)).toBe(true);
    expect((await getDefaultAddress(u.id, db))?.id).toBe(a.id);
  });

  it("refuses to touch another account's address", async () => {
    const owner = await createUser({ email: "owner@test.dev", name: "O", password: "password123" }, db);
    const other = await createUser({ email: "other@test.dev", name: "X", password: "password123" }, db);
    const a = await createAddress(owner.id, addr(), db);
    expect(await updateAddress(other.id, a.id, addr({ city: "Nope" }), db)).toBeNull();
    expect(await setDefaultAddress(other.id, a.id, db)).toBe(false);
    expect(await deleteAddress(other.id, a.id, db)).toBe(false);
  });
});

describe("account profile, password and deletion", () => {
  it("updates profile and rejects an e-mail already in use", async () => {
    const u = await createUser({ email: "me@test.dev", name: "Me", password: "password123" }, db);
    await createUser({ email: "taken@test.dev", name: "T", password: "password123" }, db);
    const p = await updateAccountProfile(u.id, { name: "New Me", email: "ME2@test.dev", phone: "+33 6 00", newsletter: true }, db);
    expect(p).toMatchObject({ name: "New Me", email: "me2@test.dev", phone: "+33 6 00", newsletter: true });
    expect((await getAccountProfile(u.id, db))?.newsletter).toBe(true);
    await expect(
      updateAccountProfile(u.id, { name: "x", email: "taken@test.dev", newsletter: false }, db),
    ).rejects.toMatchObject({ code: "email_taken" });
  });

  it("changes the password only with the right current one", async () => {
    const u = await createUser({ email: "pw@test.dev", name: "Pw", password: "password123" }, db);
    await expect(changeUserPassword(u.id, "wrong-pass", "newpassword1", db)).rejects.toBeInstanceOf(AccountError);
    await changeUserPassword(u.id, "password123", "newpassword1", db);
    await expect(verifyUserPassword("pw@test.dev", "newpassword1", db)).resolves.toMatchObject({ id: u.id });
  });

  it("deletes the account (with password) and its favourites/addresses", async () => {
    const u = await createUser({ email: "bye@test.dev", name: "Bye", password: "password123" }, db);
    await addFavorites(u.id, [slugs[0]!], db);
    await createAddress(u.id, addr(), db);
    await expect(deleteUserAccount(u.id, "nope", db)).rejects.toMatchObject({ code: "invalid_password" });
    await deleteUserAccount(u.id, "password123", db);
    expect(await getUserById(u.id, db)).toBeNull();
    const fav = await db.query("SELECT 1 FROM favorites WHERE user_id = $1::uuid", [u.id]);
    const ad = await db.query("SELECT 1 FROM addresses WHERE user_id = $1::uuid", [u.id]);
    expect(fav.rows).toHaveLength(0);
    expect(ad.rows).toHaveLength(0);
  });
});
