/**
 * The message somebody sends their agency when a payslip comes up short.
 *
 * The payslip check used to end at "£24.39 short", which is the moment
 * somebody is angriest and least sure what to do next. Writing to an agency
 * about money is awkward; most people put it off and then it is three weeks
 * later and they can't remember which day it was. So the app writes it for
 * them, while the evidence is on screen: the two figures, the difference,
 * and every shift with its hours and what it priced at.
 *
 * Tone is deliberately polite and factual. It asks the agency to check, not
 * to admit anything. The app can be wrong (a rate it was never told about,
 * a shift logged against the wrong agency), and a message that accuses is a
 * message that is embarrassing to have sent when it was. It is sent through
 * the phone's own share sheet, so the person can read and edit it first.
 */
import { formatMinutes, formatPence } from './money'
import type { AgencyWeek } from './payday'
import { formatDay } from './weeks'

export function shortPayMessage(week: AgencyWeek, paidPence: number): string {
  const diff = week.grossPence - paidPence
  const shifts = [...week.entries]
    .sort((a, b) =>
      `${a.shift.date} ${a.shift.start_time}`.localeCompare(
        `${b.shift.date} ${b.shift.start_time}`,
      ),
    )
    .map((e) => {
      const s = e.shift
      return `${formatDay(s.date)}, ${s.start_time.slice(0, 5)} to ${s.end_time.slice(0, 5)} (${formatMinutes(e.pricing.paidMinutes)} paid): ${formatPence(e.pricing.grossPence)}`
    })

  // Written the way a person writes to their agency: short paragraphs, the
  // numbers in sentences, one shift per line, and no symbols that read like
  // a machine filled in a form.
  return [
    'Hi,',
    '',
    `I've checked my payslip for the week ending ${formatDay(week.weekEnd)} against the hours I worked, and it looks like I may have been underpaid.`,
    '',
    `By my count I should have been paid ${formatPence(week.grossPence)} gross, but my payslip shows ${formatPence(paidPence)}. That's ${formatPence(diff)} less than expected.`,
    '',
    'Here are my shifts for that week:',
    '',
    ...shifts,
    '',
    `Total: ${formatMinutes(week.paidMinutes)} paid, ${formatPence(week.grossPence)}`,
    '',
    'Could you have a look and let me know when the difference will be paid?',
    '',
    'Thanks',
    '',
    '(Hours tracked with Payweek: payweek.app)',
  ].join('\n')
}
