-- One payslip per agency pay week.
--
-- The payslip check used to insert a fresh row every time a week was saved,
-- so correcting a figure typed wrong left two payslips for the same week and
-- the screen showed whichever it happened to read last. The app now updates
-- the existing row (Payday's week sheet, and Payslip check), and this makes
-- the database hold it to that.
--
-- Checked before applying: 19 payslips, no week with more than one.
create unique index if not exists payslips_one_per_week
  on public.payslips (agency_id, period_start);
