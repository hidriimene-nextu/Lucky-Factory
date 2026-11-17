/** Builds a /boutique href that keeps existing query params and sets/removes one. */
export function withParam(
  current: Record<string, string | string[] | undefined>,
  key: string,
  value: string | undefined,
): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(current)) {
    if (k === key) continue;
    const first = Array.isArray(v) ? v[0] : v;
    if (first) params.set(k, first);
  }
  if (value) params.set(key, value);
  const qs = params.toString();
  return qs ? `/boutique?${qs}` : "/boutique";
}
