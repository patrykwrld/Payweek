-- A shift or payslip may only point at one of your own agencies.
--
-- The original policies checked only the row's user_id, so a signed-in user
-- could write a shift or payslip of their own that referenced somebody else's
-- agency id. Nothing could be read through it (agencies and rate_rules are
-- owner-only), and agency ids are random UUIDs, but the database should not
-- accept the row at all. rate_rules already checks agency ownership; this
-- brings shifts and payslips in line. Found while testing the un-archive
-- trigger; no existing row broke the rule when this was applied.

drop policy if exists "shifts: own rows" on public.shifts;
create policy "shifts: own rows" on public.shifts
  for all
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.agencies a
       where a.id = shifts.agency_id and a.user_id = (select auth.uid())
    )
  );

drop policy if exists "payslips: own rows" on public.payslips;
create policy "payslips: own rows" on public.payslips
  for all
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.agencies a
       where a.id = payslips.agency_id and a.user_id = (select auth.uid())
    )
  );
