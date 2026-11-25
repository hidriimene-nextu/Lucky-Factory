import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Legal notice",
  description: "Legal notice for the Lucky Factory website: publisher, hosting, intellectual property and personal data.",
};

const TODO = "[To be completed]";

/** "Legal notice" page (art. 6 of French law n° 2004-575 of 21 June 2004, LCEN). */
export default function MentionsLegalesPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 pb-24 pt-16 text-ivoire md:pt-24">
      <header className="mb-14 border-b border-ivoire/15 pb-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-ivoire/60">Legal information</p>
        <h1 className="mt-4 font-display text-5xl tracking-tight md:text-6xl">Legal notice</h1>
        <p className="mt-6 leading-relaxed text-ivoire/80">
          In accordance with article 6 of French law n° 2004-575 of 21 June 2004 on confidence in the digital
          economy (LCEN), here is the information relating to the publisher and host of this website.
        </p>
      </header>

      <div className="flex flex-col gap-12 leading-relaxed text-ivoire/85 [&_h2]:mb-4 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:tracking-tight [&_h2]:text-ivoire">
        <section aria-labelledby="editeur">
          <h2 id="editeur">Publisher</h2>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[12rem_1fr]">
            <dt className="font-medium text-ivoire">Company name</dt>
            <dd>Lucky Factory, a simplified joint-stock company (SAS)</dd>
            <dt className="font-medium text-ivoire">Share capital</dt>
            <dd>{TODO}</dd>
            <dt className="font-medium text-ivoire">Registered office</dt>
            <dd>{TODO}, Bordeaux (Gironde), France</dd>
            <dt className="font-medium text-ivoire">Trade register / SIRET</dt>
            <dd>RCS Bordeaux — SIRET {TODO}</dd>
            <dt className="font-medium text-ivoire">Intra-EU VAT number</dt>
            <dd>{TODO}</dd>
            <dt className="font-medium text-ivoire">Publication directors</dt>
            <dd>Camille Daguin and Joséphine Saint Ygnan, co-founders</dd>
            <dt className="font-medium text-ivoire">Contact</dt>
            <dd>{TODO} (contact e-mail address)</dd>
          </dl>
        </section>

        <section aria-labelledby="hebergement">
          <h2 id="hebergement">Hosting</h2>
          <p>
            The site is hosted by {TODO} (company name, address and phone number of the host). Application
            data is stored by {TODO}.
          </p>
        </section>

        <section aria-labelledby="propriete">
          <h2 id="propriete">Intellectual property</h2>
          <p>
            All content on the site (text, photographs, visuals, logos, the &ldquo;Lucky Factory&rdquo; brand,
            bag designs) is protected by intellectual property law. Any reproduction or representation, in
            whole or in part, without Lucky Factory&apos;s prior written authorisation, is prohibited.
          </p>
        </section>

        <section aria-labelledby="donnees">
          <h2 id="donnees">Personal data</h2>
          <p>
            Lucky Factory processes your personal data (identity, contact details, order history, garment
            photos submitted for a customization) in order to manage your orders, the manufacture of your
            pieces and the customer relationship. This processing is based on the performance of the sales
            contract and, for the newsletter, on your consent.
          </p>
          <p className="mt-4">
            Garment photos are analysed by artificial intelligence tools to estimate the feasibility of your
            bag; they are never used for any other purpose nor resold. Payment data is processed directly by
            our provider Stripe and never passes through our servers.
          </p>
          <p className="mt-4">
            Your data is kept for the duration of the business relationship, then archived for the legally
            required periods (10 years for accounting records). In accordance with the General Data Protection
            Regulation (GDPR) and the French &ldquo;Informatique et Libertés&rdquo; law, you have a right of
            access, rectification, erasure, restriction, objection and portability. To exercise it, write to
            us at {TODO}. You may also lodge a complaint with the CNIL (www.cnil.fr).
          </p>
        </section>

        <section aria-labelledby="cookies">
          <h2 id="cookies">Cookies</h2>
          <p>
            The site only uses cookies necessary for it to function (cart, session). No advertising cookie is
            set without your prior consent.
          </p>
        </section>
      </div>
    </article>
  );
}
