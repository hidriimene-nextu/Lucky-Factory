import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb, createDb, type Db } from "@lf/db/connection";
import { UserSchema } from "@lf/core/schemas";
import { createUser, getUserByEmail, getUserById, verifyUserPassword, UserError } from "@lf/db/users";

let db: Db;

beforeAll(async () => {
  delete process.env.DATABASE_URL;
  db = await createDb({ dataDir: "memory://" });
});

afterAll(async () => {
  await db?.close();
  await closeDb();
});

describe("createUser", () => {
  it("creates a client account and returns a valid User", async () => {
    const user = await createUser({ email: "Jane.Doe@Example.com", name: "Jane Doe", password: "hunter22222" }, db);
    expect(() => UserSchema.parse(user)).not.toThrow();
    expect(user.email).toBe("jane.doe@example.com"); // normalized to lowercase
    expect(user.name).toBe("Jane Doe");
    expect(user.role).toBe("client");
  });

  it("throws email_taken for a duplicate email (case-insensitive)", async () => {
    await createUser({ email: "dup@example.com", name: "Dup", password: "password123" }, db);
    await expect(createUser({ email: "DUP@example.com", name: "Dup Again", password: "password123" }, db)).rejects.toMatchObject(
      { code: "email_taken" } satisfies Partial<UserError>,
    );
  });
});

describe("verifyUserPassword", () => {
  it("returns the user when the password is correct", async () => {
    await createUser({ email: "login@example.com", name: "Login Test", password: "correct-password" }, db);
    const user = await verifyUserPassword("login@example.com", "correct-password", db);
    expect(user.email).toBe("login@example.com");
  });

  it("is case-insensitive on the e-mail", async () => {
    const user = await verifyUserPassword("LOGIN@example.com", "correct-password", db);
    expect(user.email).toBe("login@example.com");
  });

  it("throws invalid_credentials for a wrong password", async () => {
    await expect(verifyUserPassword("login@example.com", "wrong-password", db)).rejects.toMatchObject({
      code: "invalid_credentials",
    });
  });

  it("throws invalid_credentials for an unknown e-mail", async () => {
    await expect(verifyUserPassword("nobody@example.com", "whatever", db)).rejects.toMatchObject({
      code: "invalid_credentials",
    });
  });

  it("throws invalid_credentials for a seeded account with no password (guest order history)", async () => {
    // Seeded in db/seed.sql with no password_hash: historical guest-order account.
    await expect(verifyUserPassword("camille.dubois@example.fr", "anything", db)).rejects.toMatchObject({
      code: "invalid_credentials",
    });
  });
});

describe("getUserById / getUserByEmail", () => {
  it("round-trips a created user by id and by email", async () => {
    const created = await createUser({ email: "roundtrip@example.com", name: "Round Trip", password: "password123" }, db);
    const byId = await getUserById(created.id, db);
    const byEmail = await getUserByEmail("roundtrip@example.com", db);
    expect(byId).toEqual(created);
    expect(byEmail).toEqual(created);
  });

  it("returns null for an unknown id or email", async () => {
    expect(await getUserById("00000000-0000-4000-8000-000000000000", db)).toBeNull();
    expect(await getUserById("not-a-uuid", db)).toBeNull();
    expect(await getUserByEmail("unknown@example.com", db)).toBeNull();
  });
});
