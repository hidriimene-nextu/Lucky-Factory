import type { ReactNode } from "react";
import type { BagModel, Fabric, Product } from "@lf/core/schemas";
import { MATERIAL_LABELS } from "@lf/ui/product/format";
import { styleLabelFor } from "../catalog/viewModel";

const cmToIn = (cm: number) => (cm / 2.54).toFixed(1).replace(/\.0$/, "");
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Bloc dépliable (accordéon natif, fonctionne sans JavaScript). */
function Fold({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-ivoire/12 py-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ivoire [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden="true" className="text-lg leading-none text-ivoire/60 transition-transform group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="pt-3 text-sm leading-relaxed text-ivoire/75">{children}</div>
    </details>
  );
}

export interface ProductDetailsProps {
  product: Product;
  model: BagModel | null;
  fabric: Fabric | null;
}

/** Infos pratiques de la fiche produit : détails, entretien, livraison & retours. */
export function ProductDetails({ product, model, fabric }: ProductDetailsProps) {
  const rows: Array<[string, string]> = [];
  if (model) rows.push(["Style", styleLabelFor({ slug: model.slug, name: model.name })]);
  rows.push(["Material", MATERIAL_LABELS[product.material]]);
  if (fabric) {
    rows.push(["Fabric", fabric.name]);
    if (fabric.color) rows.push(["Color", capitalize(fabric.color)]);
  }
  if (model) {
    const { w, h, d } = model.sizeCm;
    rows.push(["Dimensions", `${w} × ${h} × ${d} cm (${cmToIn(w)} × ${cmToIn(h)} × ${cmToIn(d)} in)`]);
  }
  rows.push(["Made in", "Our workshop in Boston, by hand"]);

  return (
    <div className="border-t border-ivoire/12">
      <Fold title="Details" open>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-ivoire/50">{k}</dt>
              <dd className="text-ivoire/85">{v}</dd>
            </div>
          ))}
        </dl>
      </Fold>
      <Fold title="Care">
        <ul className="list-disc space-y-1 pl-5">
          <li>Spot clean with a soft, slightly damp cloth — never in the washing machine.</li>
          {product.material === "daim" && <li>Suede: brush gently with a suede brush and keep away from rain.</li>}
          {product.material === "velours" && <li>Velvet: brush in the direction of the pile to revive it.</li>}
          <li>Store it stuffed with tissue paper, away from direct sunlight.</li>
          <li>A seam or a strap gives way? Our workshop repairs Lucky Factory bags.</li>
        </ul>
      </Fold>
      <Fold title="Delivery & returns">
        <ul className="list-disc space-y-1 pl-5">
          <li>Free delivery on orders from $295.</li>
          <li>Each bag is handmade: it ships as soon as it&apos;s ready, and we e-mail you at every step.</li>
          <li>
            14 days to change your mind after delivery. See our{" "}
            <a href="/cgv" className="text-lilas underline underline-offset-4">
              terms of sale
            </a>
            .
          </li>
        </ul>
      </Fold>
    </div>
  );
}
