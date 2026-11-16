import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Mentions légales du site Lucky Factory : éditeur, hébergement, propriété intellectuelle et données personnelles.",
};

const TODO = "[À compléter]";

/** Page « Mentions légales » (art. 6 de la loi n° 2004-575 du 21 juin 2004, LCEN). */
export default function MentionsLegalesPage() {
  return (
    <article className="mx-auto max-w-3xl px-5 pb-24 pt-16 text-denim md:pt-24">
      <header className="mb-14 border-b border-denim/15 pb-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-denim/60">Informations légales</p>
        <h1 className="mt-4 font-display text-5xl tracking-tight md:text-6xl">Mentions légales</h1>
        <p className="mt-6 leading-relaxed text-denim/80">
          Conformément à l&apos;article 6 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l&apos;économie
          numérique (LCEN), voici les informations relatives à l&apos;éditeur et à l&apos;hébergeur du site.
        </p>
      </header>

      <div className="flex flex-col gap-12 leading-relaxed text-denim/85 [&_h2]:mb-4 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:tracking-tight [&_h2]:text-denim">
        <section aria-labelledby="editeur">
          <h2 id="editeur">Éditeur du site</h2>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[12rem_1fr]">
            <dt className="font-medium text-denim">Raison sociale</dt>
            <dd>Lucky Factory, société par actions simplifiée (SAS)</dd>
            <dt className="font-medium text-denim">Capital social</dt>
            <dd>{TODO}</dd>
            <dt className="font-medium text-denim">Siège social</dt>
            <dd>{TODO}, Bordeaux (Gironde), France</dd>
            <dt className="font-medium text-denim">RCS / SIRET</dt>
            <dd>RCS Bordeaux — SIRET {TODO}</dd>
            <dt className="font-medium text-denim">TVA intracommunautaire</dt>
            <dd>{TODO}</dd>
            <dt className="font-medium text-denim">Directrices de la publication</dt>
            <dd>Camille Daguin et Joséphine Saint Ygnan, co-fondatrices</dd>
            <dt className="font-medium text-denim">Contact</dt>
            <dd>{TODO} (adresse e-mail de contact)</dd>
          </dl>
        </section>

        <section aria-labelledby="hebergement">
          <h2 id="hebergement">Hébergement</h2>
          <p>
            Le site est hébergé par {TODO} (raison sociale, adresse et téléphone de l&apos;hébergeur). Les données
            applicatives sont stockées par {TODO}.
          </p>
        </section>

        <section aria-labelledby="propriete">
          <h2 id="propriete">Propriété intellectuelle</h2>
          <p>
            L&apos;ensemble des contenus du site (textes, photographies, visuels, logos, marque « Lucky Factory »,
            modèles de sacs) est protégé par le droit de la propriété intellectuelle. Toute reproduction ou
            représentation, totale ou partielle, sans autorisation écrite préalable de Lucky Factory est interdite.
          </p>
        </section>

        <section aria-labelledby="donnees">
          <h2 id="donnees">Données personnelles</h2>
          <p>
            Lucky Factory traite vos données personnelles (identité, coordonnées, historique de commandes, photos
            de vêtements transmises pour une personnalisation) afin de gérer vos commandes, la fabrication de vos
            pièces et la relation client. Ces traitements reposent sur l&apos;exécution du contrat de vente et, pour la
            newsletter, sur votre consentement.
          </p>
          <p className="mt-4">
            Les photos de vêtements sont analysées par des outils d&apos;intelligence artificielle pour estimer la
            faisabilité de votre sac ; elles ne sont jamais utilisées à d&apos;autres fins ni revendues. Les données de
            paiement sont traitées directement par notre prestataire Stripe et ne transitent pas par nos serveurs.
          </p>
          <p className="mt-4">
            Vos données sont conservées pendant la durée de la relation commerciale, puis archivées selon les durées
            légales (10 ans pour les pièces comptables). Conformément au Règlement général sur la protection des
            données (RGPD) et à la loi « Informatique et Libertés », vous disposez d&apos;un droit d&apos;accès, de
            rectification, d&apos;effacement, de limitation, d&apos;opposition et de portabilité. Pour l&apos;exercer, écrivez-nous
            à {TODO}. Vous pouvez également introduire une réclamation auprès de la CNIL (www.cnil.fr).
          </p>
        </section>

        <section aria-labelledby="cookies">
          <h2 id="cookies">Cookies</h2>
          <p>
            Le site utilise uniquement les cookies nécessaires à son fonctionnement (panier, session). Aucun cookie
            publicitaire n&apos;est déposé sans votre consentement préalable.
          </p>
        </section>
      </div>
    </article>
  );
}
