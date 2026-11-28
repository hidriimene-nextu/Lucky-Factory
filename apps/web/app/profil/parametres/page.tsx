import type { Metadata } from "next";
import { getAccountProfile } from "@lf/db/users";
import { DeleteAccount, PasswordForm, ProfileForm, SignOutEverywhere } from "../../../components/account/SettingsForms";
import { PageTitle, Panel } from "../../../components/account/ui";
import { requireCurrentUser } from "../../../lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account settings" };

/** Paramètres du compte : coordonnées, newsletter, mot de passe, suppression. */
export default async function SettingsPage() {
  const user = await requireCurrentUser("/profil/parametres");
  const profile = await getAccountProfile(user.id);

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Settings" subtitle="Manage your personal details, your password and your preferences." />

      <Panel>
        <h3 className="mb-5 font-display text-lg font-bold">Personal details</h3>
        <ProfileForm
          initial={{
            name: profile?.name ?? user.name ?? "",
            email: profile?.email ?? user.email,
            phone: profile?.phone ?? "",
            newsletter: profile?.newsletter ?? false,
          }}
        />
      </Panel>

      <Panel>
        <h3 className="mb-5 font-display text-lg font-bold">Password</h3>
        <PasswordForm />
      </Panel>

      <Panel>
        <h3 className="font-display text-lg font-bold">Security</h3>
        <p className="mb-4 mt-2 text-sm text-ivoire/65">
          Lost a phone or used a shared computer? Sign out everywhere: every open session will have to sign in again.
        </p>
        <SignOutEverywhere />
      </Panel>

      <Panel>
        <h3 className="font-display text-lg font-bold">Your data</h3>
        <p className="mt-2 text-sm leading-relaxed text-ivoire/65">
          We only use your data to process your orders and creations. Read our{" "}
          <a href="/mentions-legales" className="text-lilas underline underline-offset-4">legal notice</a> and{" "}
          <a href="/cgv" className="text-lilas underline underline-offset-4">terms of sale</a>.
        </p>
      </Panel>

      <Panel className="border-red-400/20">
        <h3 className="font-display text-lg font-bold">Delete account</h3>
        <p className="mb-4 mt-2 text-sm text-ivoire/65">Leaving us? You can delete your account at any time.</p>
        <DeleteAccount />
      </Panel>
    </div>
  );
}
