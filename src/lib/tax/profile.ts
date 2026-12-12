import type { Tables } from '../database.types'
import type { Extras } from './paye'
import type { PensionBasis, PensionRelief, StudentLoanPlan } from './rates'
import { parseTaxCode, type ParsedTaxCode } from './taxCode'

/** Everything the take-home estimate needs, read off a profile row. */
export interface TakeHomeSetup {
  code: ParsedTaxCode
  extras: Extras
}

/**
 * The take-home settings somebody has saved, or null when there is nothing
 * to show: no tax code, the estimate switched off, or a stored code this
 * build cannot read. Null is a perfectly good answer — it means gross
 * figures only, which is what everybody saw before this existed.
 *
 * In one place because two screens show the estimate, and two copies of
 * "which pension treatment, which loan plan" would be two chances for the
 * Week screen and Payday to disagree about the same week's pay.
 */
export function takeHomeSetup(
  profile: Tables<'profiles'> | null | undefined,
): TakeHomeSetup | null {
  if (!profile || !profile.tax_code || !profile.show_take_home) return null
  const code = parseTaxCode(profile.tax_code)
  if (!code) return null
  return {
    code,
    extras: {
      studentLoanPlan: (profile.student_loan_plan as StudentLoanPlan | null) ?? null,
      postgradLoan: profile.postgrad_loan,
      pension:
        profile.pension_percent > 0
          ? {
              percent: profile.pension_percent,
              basis: profile.pension_basis as PensionBasis,
              relief: profile.pension_relief as PensionRelief,
            }
          : null,
    },
  }
}

/**
 * The code to use for one agency: its own when it has one, otherwise the
 * code on the profile. A stored agency code this build cannot read falls back
 * rather than hiding the estimate, the same way an unreadable profile code
 * hides nothing it does not have to.
 */
export function codeForAgency(
  setup: TakeHomeSetup,
  agency: Pick<Tables<'agencies'>, 'tax_code'>,
): ParsedTaxCode {
  const own = agency.tax_code ? parseTaxCode(agency.tax_code) : null
  return own ?? setup.code
}

/**
 * True when more than one employer is being given the personal allowance.
 *
 * The allowance can only be used once. HMRC gives the main job the allowance
 * code and a second job BR (or D0, or 0T), so two agencies both on 1257L in
 * the app means the tax is being read low, by roughly a fifth of the
 * smaller agency's pay. Worth saying, because the person can fix it in one
 * field and nothing else on screen would ever tell them.
 */
export function allowanceCountedTwice(codes: readonly ParsedTaxCode[]): boolean {
  return codes.filter((c) => c.kind === 'allowance' && c.allowancePence > 0).length > 1
}

/** A period's pay split by agency, ready for the take-home estimate. */
export interface AgencyTakeHome {
  parts: { grossPence: number; code: ParsedTaxCode }[]
  /**
   * When the allowance is being counted twice: the agency most likely to be
   * the second job — the smallest earner among those without a code of
   * their own — so the warning can link straight to it. Null otherwise.
   */
  fixAgencyId: string | null
}

export function agencyTakeHome(
  setup: TakeHomeSetup,
  byAgency: readonly { agencyId: string; grossPence: number }[],
  agencies: readonly Pick<Tables<'agencies'>, 'id' | 'tax_code'>[],
): AgencyTakeHome {
  const found = byAgency
    .map((row) => ({ row, agency: agencies.find((a) => a.id === row.agencyId) }))
    .filter((x) => x.agency !== undefined && x.row.grossPence > 0)
  const parts = found.map(({ row, agency }) => ({
    grossPence: row.grossPence,
    code: codeForAgency(setup, agency!),
  }))
  let fixAgencyId: string | null = null
  if (allowanceCountedTwice(parts.map((p) => p.code))) {
    const candidates = found
      .filter(({ agency }) => !agency!.tax_code)
      .sort((a, b) => a.row.grossPence - b.row.grossPence)
    fixAgencyId = candidates[0]?.agency!.id ?? null
  }
  return { parts, fixAgencyId }
}
