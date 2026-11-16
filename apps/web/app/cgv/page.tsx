import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Conditions générales de vente",
  description:
    "Conditions générales de vente Lucky Factory : prix, commande, paiement, livraison, droit de rétractation et pièces personnalisées.",
};

const TODO = "[À compléter]";

const SECTIONS = [
  { id: "objet", title: "1. Objet" },
  { id: "prix", title: "2. Prix" },
  { id: "commande", title: "3. Commande et paiement" },
  { id: "livraison", title: "4. Livraison" },
  { id: "retractation", title: "5. Droit de rétractation" },
  { id: "personnalisees", title: "6. Pièces personnalisées" },
  { id: "garanties", title: "7. Garanties légales" },
  { id: "litiges", title: "8. Litiges et droit applicable" },
] as const;

/** Page « Conditions générales de vente ». */
export default function CgvPage() {
  return (
    <article className="mx-auto max-w-6xl px-5 pb-24 pt-16 text-denim md:pt-24">
      <header className="mb-14 max-w-3xl border-b border-denim/15 pb-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-denim/60">En vigueur au 16 novembre 2026</p>
        <h1 className="mt-4 font-display text-5xl tracking-tight md:text-6xl">Conditions générales de vente</h1>
        <p className="mt-6 leading-relaxed text-denim/80">
          Les présentes conditions régissent les ventes conclues sur le site Lucky Factory entre la société
          Lucky Factory, SAS établie à Bordeaux (SIRET {TODO}), et tout client consommateur.
        </p>
      </header>

      <div className="grid gap-12 md:grid-cols-12">
        <nav aria-label="Sommaire" className="md:col-span-4">
          <ol className="flex flex-col gap-2 text-sm md:sticky md:top-28">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-denim/70 underline-offset-4 hover:text-denim hover:underline">
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="flex flex-col gap-12 leading-relaxed text-denim/85 md:col-span-8 [&_h2]:mb-4 [&_h2]:scroll-mt-28 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:tracking-tight [&_h2]:text-denim [&_p+p]:mt-4">
          <section>
            <h2 id="objet">1. Objet</h2>
            <p>
              Lucky Factory conçoit et fabrique à Bordeaux des sacs upcyclés : des modèles de la collection, vendus
              en pièce unique ou en édition limitée, et des sacs personnalisés réalisés à partir d&apos;un vêtement
              fourni par le client. Toute commande implique l&apos;acceptation sans réserve des présentes conditions.
            </p>
          </section>

          <section>
            <h2 id="prix">2. Prix</h2>
            <p>
              Les prix sont indiqués en euros, toutes taxes comprises (TTC), hors frais de livraison. Les frais de
              livraison sont précisés avant la validation de la commande. Lucky Factory se réserve le droit de modifier
              ses prix à tout moment ; le prix applicable est celui affiché au moment de la commande.
            </p>
            <p>
              Pour une personnalisation, le prix affiché à l&apos;issue de l&apos;aperçu dépend du modèle, des anses et des
              finitions choisis. Il est confirmé par l&apos;atelier lors de la validation du projet.
            </p>
          </section>

          <section>
            <h2 id="commande">3. Commande et paiement</h2>
            <p>
              Le paiement s&apos;effectue en ligne par carte bancaire via notre prestataire sécurisé Stripe. La commande
              est définitive à réception du paiement et fait l&apos;objet d&apos;un e-mail de confirmation.
            </p>
            <p>
              Pour une personnalisation, l&apos;aperçu généré par intelligence artificielle est une représentation
              indicative : le rendu final peut varier selon l&apos;état, la surface utilisable et les motifs réels du
              vêtement. Un artisan vérifie chaque projet ; si le vêtement reçu ne permet pas la fabrication, le client
              en est informé et intégralement remboursé, et son vêtement lui est renvoyé.
            </p>
          </section>

          <section>
            <h2 id="livraison">4. Livraison</h2>
            <table className="my-2 w-full text-left text-sm">
              <caption className="sr-only">Frais de livraison</caption>
              <thead>
                <tr className="border-b border-denim/20 text-denim">
                  <th scope="col" className="py-2 font-medium">Destination</th>
                  <th scope="col" className="py-2 font-medium">Tarif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-denim/10">
                <tr>
                  <td className="py-2">France métropolitaine</td>
                  <td className="py-2">6,90 €</td>
                </tr>
                <tr>
                  <td className="py-2">Union européenne (UE)</td>
                  <td className="py-2">11,90 €</td>
                </tr>
                <tr>
                  <td className="py-2">Toute commande à partir de 100 €</td>
                  <td className="py-2">Offerte</td>
                </tr>
              </tbody>
            </table>
            <p>
              La livraison est offerte dès 100 € d&apos;achat. Les sacs de la collection sont expédiés sous 2 à 5 jours
              ouvrés. Les sacs personnalisés sont expédiés après réception du vêtement et fabrication, dans un délai
              indiqué lors de la commande. Le client est informé par e-mail de chaque étape : vêtement reçu, en
              fabrication, expédié.
            </p>
          </section>

          <section>
            <h2 id="retractation">5. Droit de rétractation</h2>
            <p>
              Conformément à l&apos;article L221-18 du Code de la consommation, le client dispose d&apos;un délai de
              14 jours à compter de la réception de sa commande pour exercer son droit de rétractation, sans avoir à
              justifier de motif. Il lui suffit de nous adresser une déclaration dénuée d&apos;ambiguïté à {TODO}.
            </p>
            <p>
              Le sac doit être retourné dans son état d&apos;origine, dans les 14 jours suivant la communication de la
              décision. Les frais de retour sont à la charge du client. Le remboursement, incluant les frais de
              livraison initiaux au tarif standard, intervient dans les 14 jours suivant la rétractation, par le même
              moyen de paiement.
            </p>
          </section>

          <section>
            <h2 id="personnalisees">6. Pièces personnalisées</h2>
            <p>
              Conformément à l&apos;article L221-28 du Code de la consommation, le droit de rétractation ne peut être
              exercé pour la fourniture de biens confectionnés selon les spécifications du consommateur ou nettement
              personnalisés. Les sacs réalisés à partir du vêtement d&apos;un client sont donc exclus du droit de
              rétractation dès la validation du projet par le client.
            </p>
            <p>
              Le client garantit être propriétaire du vêtement transmis. Lucky Factory en prend soin, mais la
              transformation étant irréversible, aucune réclamation portant sur le vêtement d&apos;origine ne pourra être
              formulée après la découpe. Les chutes de tissu non utilisées peuvent être restituées sur demande.
            </p>
          </section>

          <section>
            <h2 id="garanties">7. Garanties légales</h2>
            <p>
              Tous nos sacs, y compris les pièces personnalisées, bénéficient de la garantie légale de conformité
              (articles L217-3 et suivants du Code de la consommation) et de la garantie des vices cachés (articles
              1641 et suivants du Code civil). Les marques d&apos;usure propres à un textile de seconde main, signalées
              sur la fiche produit, ne constituent pas un défaut de conformité.
            </p>
          </section>

          <section>
            <h2 id="litiges">8. Litiges et droit applicable</h2>
            <p>
              Les présentes conditions sont soumises au droit français. En cas de litige, le client peut recourir
              gratuitement à un médiateur de la consommation : {TODO}. À défaut d&apos;accord amiable, les tribunaux
              compétents sont ceux désignés par la loi.
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}
