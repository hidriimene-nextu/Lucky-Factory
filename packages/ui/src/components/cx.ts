// Petit utilitaire pour assembler des classes CSS (ignore les valeurs falsy).
export type ClassValue = string | false | null | undefined | 0;

export function cx(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}
