-- A tax code per agency.
--
-- Every agency is a separate employer running its own payroll, so every
-- payslip carries its own tax code and gets its own NI threshold. Somebody on
-- two agencies is normally on 1257L at the main one and BR at the second,
-- because the personal allowance can only be used once. A single code on the
-- profile applied to both gave the allowance away twice and read the tax low.
--
-- The profile's code stays the default. This column overrides it for one
-- agency and is null for everybody with a single employer, which is most
-- people. Same loose format check as profiles.tax_code, for the same reason:
-- the database refuses rubbish, src/lib/tax/taxCode.ts refuses what it
-- cannot read.

alter table public.agencies
  add column if not exists tax_code text
    check (tax_code is null or tax_code ~ '^[A-Z0-9]{2,10}$');

comment on column public.agencies.tax_code is
  'PAYE tax code on this agency''s payslips, e.g. BR for a second job. '
  'Null means use the code on the profile.';
