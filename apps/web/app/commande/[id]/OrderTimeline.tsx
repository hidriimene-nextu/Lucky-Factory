import type { OrderStatus } from "@lf/core/schemas";

interface Step {
  status: OrderStatus;
  label: string;
}

/** Steps of the standard journey. */
const STANDARD_STEPS: Step[] = [
  { status: "paid", label: "Paid" },
  { status: "in_production", label: "In preparation" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
];

/** Steps of the customization journey (customer's garment). */
const CUSTOM_STEPS: Step[] = [
  { status: "paid", label: "Paid" },
  { status: "awaiting_garment", label: "Garment awaited" },
  { status: "garment_received", label: "Garment received" },
  { status: "in_production", label: "In production" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
];

interface OrderTimelineProps {
  status: OrderStatus;
  custom: boolean;
}

/** Frise de suivi : étapes atteintes (`done`), étape courante (`aria-current`). */
export function OrderTimeline({ status, custom }: OrderTimelineProps) {
  const steps = custom ? CUSTOM_STEPS : STANDARD_STEPS;
  const currentIndex = steps.findIndex((s) => s.status === status);

  return (
    <ol className="relative flex flex-col gap-0 sm:flex-row sm:items-start sm:justify-between">
      {steps.map((step, i) => {
        const done = currentIndex >= 0 && i <= currentIndex;
        const current = i === currentIndex;
        const isLast = i === steps.length - 1;
        const nextDone = currentIndex >= 0 && i + 1 <= currentIndex;
        return (
          <li
            key={step.status}
            data-state={done ? "done" : "upcoming"}
            aria-current={current ? "step" : undefined}
            className="relative flex flex-1 items-center gap-3 pb-6 sm:flex-col sm:items-center sm:gap-3 sm:pb-0 sm:text-center"
          >
            {!isLast && (
              <span
                aria-hidden="true"
                className={
                  "absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px sm:left-[calc(50%+1.25rem)] sm:top-4 sm:h-px sm:w-[calc(100%-2.5rem)] " +
                  (nextDone ? "bg-denim" : "bg-argent")
                }
              />
            )}
            <span
              aria-hidden="true"
              className={
                "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors " +
                (done
                  ? "border-denim bg-denim text-ivoire"
                  : "border-argent bg-white text-denim/50") +
                (current ? " ring-4 ring-lilas/60" : "")
              }
            >
              {done ? "✓" : i + 1}
            </span>
            <span
              className={
                "font-body text-sm " +
                (current ? "font-semibold text-denim" : done ? "text-denim" : "text-denim/50")
              }
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
