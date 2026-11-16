import { MATERIALS, MaterialSchema, type Material } from "@lf/core/schemas";
import { listProducts } from "@lf/db/catalog";
import { MATERIAL_LABELS } from "@lf/ui/product/format";
import { FilterBar } from "../../components/catalog/FilterBar";
import { ProductGrid } from "../../components/catalog/ProductGrid";

export const dynamic = "force-dynamic";

export const metadata = { title: "La collection" };

export default async function Page({ searchParams }: { searchParams: Promise<{ matiere?: string }> }) {
  const { matiere } = await searchParams;
  const parsed = MaterialSchema.safeParse(matiere);
  const active: Material | undefined = parsed.success ? parsed.data : undefined;

  const all = await listProducts();
  const products = active ? all.filter((p) => p.material === active) : all;
  const present = new Set(all.map((p) => p.material));
  const materials = MATERIALS.filter((m) => present.has(m));
  const count = products.length;

  return (
    <main className="mx-auto w-full max-w-7xl px-5 pb-24 pt-16 sm:px-8 lg:pt-24">
      <header className="mb-10 flex flex-col gap-4 sm:mb-14">
        <span className="text-[11px] uppercase tracking-[0.3em] text-lilas-deep">Boutique</span>
        <h1 className="font-display text-4xl leading-tight text-denim sm:text-5xl lg:text-6xl">La collection</h1>
        <p className="max-w-2xl text-base text-denim/75 sm:text-lg">
          Des sacs upcyclés, façonnés à la main à partir de tissus revalorisés. Chaque pièce raconte
          l&apos;histoire d&apos;une matière qui reprend vie.
        </p>
      </header>

      <div className="mb-8 flex flex-col gap-5 border-b border-argent/40 pb-6 md:flex-row-reverse md:items-center md:justify-between">
        <p className="text-sm text-denim/70" aria-live="polite">
          {`${count} ${count > 1 ? "pièces" : "pièce"} ${active ? `en ${MATERIAL_LABELS[active].toLowerCase()}` : "dans la collection"}`}
        </p>
        <FilterBar materials={materials} active={active} />
      </div>

      <ProductGrid products={products} />
    </main>
  );
}
