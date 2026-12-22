import { isEnglish, t } from './i18n'

export const EXPENSE_CATEGORIES = {
  food: t('Ăn uống'),
  transport: t('Di chuyển'),
  education: t('Học tập'),
  entertainment: t('Giải trí'),
  shopping: t('Mua sắm'),
  bills: t('Hóa đơn'),
  other: t('Khác'),
}
export const INCOME_CATEGORIES = { salary: t('Lương'), other: t('Khác') }
export const CATEGORIES = { ...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES }
export const TYPES = { expense: t('Chi tiêu'), income: t('Thu nhập') }
export const WALLET_TYPES = { cash: t('Tiền mặt'), bank: t('Ngân hàng'), ewallet: t('Ví điện tử'), credit: t('Thẻ tín dụng') }
export const STATUSES = { pending: t('Chờ xử lý'), in_progress: t('Đang làm'), done: t('Đã xong') }

export const LOCALE = isEnglish ? 'en-US' : 'vi-VN'
const number = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 })

export const formatNumber = (n) => number.format(n)
export const formatMoney = (n) => `${number.format(n)} ${isEnglish ? '₫' : 'đ'}`

const COMPACT_UNITS = isEnglish ? ['B', 'M', 'K'] : [' tỷ', ' tr', ' k']

/** 1.500.000 -> "1,5 tr" (tiếng Anh: "1.5M") cho trục biểu đồ */
export function formatCompact(n) {
  for (const [size, unit] of [[1e9, COMPACT_UNITS[0]], [1e6, COMPACT_UNITS[1]], [1e3, COMPACT_UNITS[2]]]) {
    if (Math.abs(n) >= size) return `${compact.format(n / size)}${unit}`
  }
  return compact.format(n)
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const MONTHS = Object.fromEntries(MONTH_NAMES.map((name, i) => [i + 1, isEnglish ? name : `Tháng ${i + 1}`]))

/** Tháng và năm: "12/2026", tiếng Anh "Dec 2026" */
export const formatPeriod = (month, year) => (isEnglish ? `${MONTH_NAMES[month - 1].slice(0, 3)} ${year}` : `${month}/${year}`)

/** "2026-12-05" -> "05/12/2026"; tiếng Anh ghi tên tháng vì 05/12 dễ đọc nhầm thành 12 tháng 5 */
export function formatDate(iso) {
  const [year, month, day] = iso.split('-')
  return isEnglish ? `${Number(day)} ${formatPeriod(Number(month), year)}` : `${day}/${month}/${year}`
}

export const todayIso = () => {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}

/** Số ngày từ hôm nay đến hạn (âm = quá hạn). So bằng UTC nên không lệch múi giờ. */
export const daysUntil = (iso) => Math.round((Date.parse(iso) - Date.parse(todayIso())) / 86400000)

/** Ma trận Eisenhower: quan trọng (milestone) x khẩn cấp (còn <= 3 ngày) */
export function priority(task) {
  if (task.status === 'done') return { key: 'done', label: t('Đã xong') }
  const days = daysUntil(task.deadline)
  if (days < 0) return { key: 'overdue', label: t('Quá hạn') }
  const urgent = days <= 3
  if (task.milestone) return urgent ? { key: 'now', label: t('Làm ngay') } : { key: 'plan', label: t('Lên lịch') }
  return urgent ? { key: 'quick', label: t('Nhanh gọn') } : { key: 'normal', label: t('Bình thường') }
}

export function deadlineText(iso) {
  const days = daysUntil(iso)
  if (days < 0) return t('Trễ {days} ngày', { days: -days })
  return days === 0 ? t('Hôm nay') : t('Còn {days} ngày', { days })
}
