export const EXPENSE_CATEGORIES = {
  food: 'Ăn uống',
  transport: 'Di chuyển',
  education: 'Học tập',
  entertainment: 'Giải trí',
  shopping: 'Mua sắm',
  bills: 'Hóa đơn',
  other: 'Khác',
}
export const INCOME_CATEGORIES = { salary: 'Lương', other: 'Khác' }
export const CATEGORIES = { ...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES }
export const TYPES = { expense: 'Chi tiêu', income: 'Thu nhập' }
export const WALLET_TYPES = { cash: 'Tiền mặt', bank: 'Ngân hàng', ewallet: 'Ví điện tử', credit: 'Thẻ tín dụng' }
export const STATUSES = { pending: 'Chờ xử lý', in_progress: 'Đang làm', done: 'Đã xong' }

const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })

export const formatNumber = (n) => number.format(n)
export const formatMoney = (n) => `${number.format(n)} đ`

/** 1.500.000 -> "1,5 tr" cho trục biểu đồ */
export function formatCompact(n) {
  for (const [size, unit] of [[1e9, 'tỷ'], [1e6, 'tr'], [1e3, 'k']]) {
    if (Math.abs(n) >= size) return `${compact.format(n / size)} ${unit}`
  }
  return compact.format(n)
}

/** "2026-12-05" -> "05/12/2026" */
export const formatDate = (iso) => iso.split('-').reverse().join('/')

export const todayIso = () => {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}

/** Số ngày từ hôm nay đến hạn (âm = quá hạn). So bằng UTC nên không lệch múi giờ. */
export const daysUntil = (iso) => Math.round((Date.parse(iso) - Date.parse(todayIso())) / 86400000)

/** Ma trận Eisenhower: quan trọng (milestone) x khẩn cấp (còn <= 3 ngày) */
export function priority(task) {
  if (task.status === 'done') return { key: 'done', label: 'Đã xong' }
  const days = daysUntil(task.deadline)
  if (days < 0) return { key: 'overdue', label: 'Quá hạn' }
  const urgent = days <= 3
  if (task.milestone) return urgent ? { key: 'now', label: 'Làm ngay' } : { key: 'plan', label: 'Lên lịch' }
  return urgent ? { key: 'quick', label: 'Nhanh gọn' } : { key: 'normal', label: 'Bình thường' }
}

export function deadlineText(iso) {
  const days = daysUntil(iso)
  if (days < 0) return `Trễ ${-days} ngày`
  return days === 0 ? 'Hôm nay' : `Còn ${days} ngày`
}
