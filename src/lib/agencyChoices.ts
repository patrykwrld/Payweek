/**
 * Which agencies somebody can log a shift against.
 *
 * Archiving is meant to tidy an agency out of the way, not to lock anyone
 * out of their own app. It did both: archive the only agency you have — by
 * accident, or because you read it as "finished with for now" — and the
 * shift form's picker came up empty with nothing selectable, while the Week
 * screen swapped itself for the first-run setup. Every shift ever logged
 * looked deleted.
 *
 * So when nothing is active, the archived ones are offered anyway. Somebody
 * in that state has exactly one sensible intent, and refusing it helps
 * nobody.
 */
export function loggableAgencies<T extends { archived: boolean }>(
  agencies: readonly T[],
): T[] {
  const active = agencies.filter((a) => !a.archived)
  return active.length > 0 ? active : [...agencies]
}

/**
 * Whether this is genuinely a new account rather than one whose agencies all
 * happen to be archived. The first-run screen is for the former only; showing
 * it to the latter tells somebody with months of data that they have none.
 */
export function isFirstRun(agencies: readonly unknown[]): boolean {
  return agencies.length === 0
}

/**
 * Which agency Clock in, Repeat and the shift form's starting value should
 * use: the last shift's, unless that agency has since been archived.
 *
 * They all used to copy the last shift's agency unconditionally. Archive an
 * agency and set up its replacement (a pay rise is the usual reason), and
 * every one-tap shift still went to the archived one, at the old rate, under
 * a name the person had tidied away. Nothing on screen said so. When the last
 * agency is archived, use the newest agency that can still be logged
 * against, which is almost always the one just set up to replace it.
 */
export function quickLogAgencyId<
  T extends { id: string; archived: boolean; created_at: string },
>(lastAgencyId: string, agencies: readonly T[]): string {
  const loggable = loggableAgencies(agencies)
  if (loggable.some((a) => a.id === lastAgencyId)) return lastAgencyId
  const newest = [...loggable].sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
  return newest?.id ?? lastAgencyId
}
