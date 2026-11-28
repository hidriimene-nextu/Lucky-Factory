import { SORT_LABELS, SORTS, type Sort } from "./filters";
import { withParam } from "./url";

export interface SortSelectProps {
  sort: Sort;
  searchParams: Record<string, string | string[] | undefined>;
}

/** "Sort by" control: Newest / Price: low to high / Price: high to low. */
export function SortSelect({ sort, searchParams }: SortSelectProps) {
  return (
    <div className="flex items-start gap-2 text-sm text-ivoire sm:items-center">
      <span className="whitespace-nowrap font-medium">Sort by</span>
      <div className="flex flex-wrap gap-2">
        {SORTS.map((value) => (
          <a
            key={value}
            href={withParam(searchParams, "sort", value === "newest" ? undefined : value)}
            aria-current={sort === value ? "true" : undefined}
            className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs transition-colors ${
              sort === value
                ? "border-lilas-deep bg-lilas-deep text-ivoire"
                : "border-ivoire/25 text-ivoire/70 hover:border-ivoire"
            }`}
          >
            {SORT_LABELS[value]}{" "}
          </a>
        ))}
      </div>
    </div>
  );
}
