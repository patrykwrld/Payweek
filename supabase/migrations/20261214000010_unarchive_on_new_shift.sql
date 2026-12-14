-- An agency that is still being worked for is not archived.
--
-- Archiving is meant to tidy away an agency somebody has finished with. App
-- versions before 1.3.0 also left archived agencies out of the week's total
-- while still drawing their shifts in the daily bars. Clock in and Repeat in
-- every version before 1.4.0 copy the last shift's agency, archived or not.
-- Archive an agency, set up its replacement, keep using Clock in, and the
-- shifts keep landing on the archived one: the Week screen reads £0.00 above
-- bars full of money. Two real accounts hit this in December 2026.
--
-- Fixing it in the app only helps people who update. This fixes it at the
-- source, for every version: logging a recent shift against an archived
-- agency un-archives it, because that is what the person's actions say.
--
-- Recent only (14 days either side of today), so typing in an old week for
-- the record doesn't bring a finished agency back. Inserts only; editing an
-- old shift changes nothing. SECURITY INVOKER: the update runs under the
-- caller's own row-level security, so it can only ever touch the caller's own
-- agency.

create or replace function public.unarchive_agency_on_new_shift()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.date between current_date - 14 and current_date + 14 then
    update public.agencies
       set archived = false
     where id = new.agency_id
       and user_id = new.user_id
       and archived;
  end if;
  return new;
end;
$$;

drop trigger if exists unarchive_agency_on_new_shift on public.shifts;
create trigger unarchive_agency_on_new_shift
  after insert on public.shifts
  for each row execute function public.unarchive_agency_on_new_shift();

-- One-off repair: agencies archived but still receiving new shifts this past
-- week are the ones people are actually working for. A week, not a month: an
-- agency that last took a shift a fortnight ago and has a replacement already
-- in use is one somebody really did finish with.
update public.agencies a
   set archived = false
 where a.archived
   and exists (
     select 1 from public.shifts s
      where s.agency_id = a.id
        and s.created_at > now() - interval '7 days'
        and s.date >= current_date - 14
   );
