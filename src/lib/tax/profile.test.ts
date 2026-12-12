import { describe, expect, it } from 'vitest'
import type { Tables } from '../database.types'
import { agencyTakeHome, allowanceCountedTwice, codeForAgency, takeHomeSetup } from './profile'
import { parseTaxCode } from './taxCode'

const profile = (over: Partial<Tables<'profiles'>> = {}): Tables<'profiles'> =>
  ({
    id: 'u',
    username: null,
    display_name: null,
    currency: 'GBP',
    week_starts_on: 1,
    holiday_accrual_pct: 12.07,
    show_holiday_accrual: true,
    tax_code: '1257L',
    show_take_home: true,
    student_loan_plan: null,
    postgrad_loan: false,
    pension_percent: 0,
    pension_basis: 'qualifying',
    pension_relief: 'before_tax',
    created_at: '',
    ...over,
  }) as Tables<'profiles'>

describe('takeHomeSetup', () => {
  it('reads a saved tax code', () => {
    const setup = takeHomeSetup(profile())
    expect(setup?.code.normalised).toBe('1257L')
    expect(setup?.extras.pension).toBeNull()
    expect(setup?.extras.studentLoanPlan).toBeNull()
  })

  // Null means "show gross only", which is what everyone saw before the
  // estimate existed — so every way of not having one has to land there.
  it('has nothing to show without a tax code', () => {
    expect(takeHomeSetup(profile({ tax_code: null }))).toBeNull()
    expect(takeHomeSetup(null)).toBeNull()
    expect(takeHomeSetup(undefined)).toBeNull()
  })

  it('has nothing to show when the estimate is switched off', () => {
    expect(takeHomeSetup(profile({ show_take_home: false }))).toBeNull()
  })

  it('shows nothing rather than guessing at a code it cannot read', () => {
    expect(takeHomeSetup(profile({ tax_code: 'BANANA' }))).toBeNull()
  })

  it('carries the pension and the loan through', () => {
    const setup = takeHomeSetup(
      profile({
        pension_percent: 5,
        pension_relief: 'salary_sacrifice',
        student_loan_plan: 'plan5',
        postgrad_loan: true,
      }),
    )
    expect(setup?.extras.pension).toEqual({
      percent: 5,
      basis: 'qualifying',
      relief: 'salary_sacrifice',
    })
    expect(setup?.extras.studentLoanPlan).toBe('plan5')
    expect(setup?.extras.postgradLoan).toBe(true)
  })

  it('treats a zero pension as no pension', () => {
    expect(takeHomeSetup(profile({ pension_percent: 0 }))?.extras.pension).toBeNull()
  })
})

describe('codeForAgency', () => {
  const setup = takeHomeSetup(profile())!

  it('uses the profile code when the agency has none', () => {
    expect(codeForAgency(setup, { tax_code: null }).normalised).toBe('1257L')
  })

  it("uses the agency's own code when it has one", () => {
    expect(codeForAgency(setup, { tax_code: 'BR' }).kind).toBe('flat')
  })

  it('falls back rather than failing on a code it cannot read', () => {
    expect(codeForAgency(setup, { tax_code: 'ZZZZ' }).normalised).toBe('1257L')
  })
})

describe('allowanceCountedTwice', () => {
  const c = (x: string) => parseTaxCode(x)!
  it('is true when two employers both get the allowance', () => {
    expect(allowanceCountedTwice([c('1257L'), c('1257L')])).toBe(true)
  })
  it('is false once the second is on BR, D0 or 0T', () => {
    expect(allowanceCountedTwice([c('1257L'), c('BR')])).toBe(false)
    expect(allowanceCountedTwice([c('1257L'), c('D0')])).toBe(false)
    expect(allowanceCountedTwice([c('1257L'), c('0T')])).toBe(false)
  })
  it('is false for one employer', () => {
    expect(allowanceCountedTwice([c('1257L')])).toBe(false)
  })
})

describe('agencyTakeHome', () => {
  const setup = takeHomeSetup(profile())!
  const agencies = [
    { id: 'big', tax_code: null },
    { id: 'small', tax_code: null },
  ]

  it('points the fix at the smaller earner when both have the allowance', () => {
    const r = agencyTakeHome(
      setup,
      [
        { agencyId: 'big', grossPence: 60_000 },
        { agencyId: 'small', grossPence: 15_000 },
      ],
      agencies,
    )
    expect(r.parts).toHaveLength(2)
    expect(r.fixAgencyId).toBe('small')
  })

  it('has nothing to fix once the second agency has its own code', () => {
    const r = agencyTakeHome(
      setup,
      [
        { agencyId: 'big', grossPence: 60_000 },
        { agencyId: 'small', grossPence: 15_000 },
      ],
      [agencies[0]!, { id: 'small', tax_code: 'BR' }],
    )
    expect(r.fixAgencyId).toBeNull()
    expect(r.parts[1]!.code.kind).toBe('flat')
  })

  it('has nothing to fix with one agency', () => {
    const r = agencyTakeHome(setup, [{ agencyId: 'big', grossPence: 60_000 }], agencies)
    expect(r.fixAgencyId).toBeNull()
  })
})
