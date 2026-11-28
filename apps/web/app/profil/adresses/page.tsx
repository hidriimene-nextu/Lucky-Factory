import type { Metadata } from "next";
import { listAddresses } from "@lf/db/addresses";
import { AddressBook } from "../../../components/account/AddressBook";
import { PageTitle } from "../../../components/account/ui";
import { requireCurrentUser } from "../../../lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My addresses" };

/** Carnet d'adresses du compte. */
export default async function MyAddressesPage() {
  const user = await requireCurrentUser("/profil/adresses");
  const addresses = await listAddresses(user.id);
  return (
    <div>
      <PageTitle title="Addresses" subtitle="Your default address is pre-filled at checkout." />
      <AddressBook
        initial={addresses.map(({ createdAt: _c, ...a }) => a)}
        defaultName={user.name ?? ""}
      />
    </div>
  );
}
