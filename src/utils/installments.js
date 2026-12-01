import dayjs from 'dayjs'
import { FREQUENCY_MONTHS } from './constants'

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100

/**
 * Builds the installment schedule of a payment plan.
 * The backend must use the same rules (see docs/API_CONTRACT.md → Payment plans).
 *  - Down payment (if > 0) is installment #0, due on `startDate`.
 *  - The rest (total - down) is split equally on `installmentsCount`,
 *    the last installment absorbs the rounding difference.
 *  - Installment #1 is due on `firstDueDate`, the next ones every N months (frequency).
 */
export function generateSchedule({
  totalAmount,
  downPayment = 0,
  installmentsCount,
  frequency = 'monthly',
  firstDueDate,
  startDate,
}) {
  const total = round2(totalAmount)
  const down = round2(downPayment)
  const count = parseInt(installmentsCount, 10) || 0
  const step = FREQUENCY_MONTHS[frequency] || 1
  const rows = []

  if (down > 0) {
    rows.push({
      number: 0,
      amount: down,
      dueDate: startDate || dayjs().format('YYYY-MM-DD'),
      isDownPayment: true,
    })
  }

  const rest = round2(total - down)
  if (count > 0 && rest > 0 && firstDueDate) {
    const base = Math.floor((rest / count) * 100) / 100
    for (let i = 0; i < count; i++) {
      const amount = i === count - 1 ? round2(rest - base * (count - 1)) : base
      rows.push({
        number: i + 1,
        amount,
        dueDate: dayjs(firstDueDate).add(i * step, 'month').format('YYYY-MM-DD'),
        isDownPayment: false,
      })
    }
  }
  return rows
}

export function installmentStatus({ amount, paidAmount, dueDate }) {
  if (round2(paidAmount) >= round2(amount)) return 'paid'
  if (dayjs(dueDate).isBefore(dayjs(), 'day')) return 'overdue'
  if (paidAmount > 0) return 'partial'
  return 'pending'
}
