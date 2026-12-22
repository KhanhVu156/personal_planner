import { Link } from 'react-router'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EXPENSE_CATEGORIES, formatCompact, formatDate, formatMoney } from './format'
import { isEnglish, t } from './i18n'
import { Empty } from './ui'

/**
 * Bullet chart: mỗi danh mục một thanh "đã chi" với vạch hạn mức, tất cả chung một thang đo.
 * Dựng bằng HTML vì mỗi dòng đã ghi sẵn số liệu, không cần tooltip hay bảng riêng.
 */
export function BudgetChart({ budgets, spent, month, year }) {
  const rows = Object.entries(EXPENSE_CATEGORIES)
    .map(([key, label]) => ({ key, label, spent: spent[key] || 0, budget: budgets[key] || 0 }))
    .filter((r) => r.spent || r.budget)
    .sort((a, b) => b.spent - a.spent)
  if (!rows.length) return <Empty to="/transactions/add" action={t('Thêm giao dịch')}>{t('Tháng này chưa có chi tiêu hay ngân sách.')}</Empty>

  const max = Math.max(...rows.flatMap((r) => [r.spent, r.budget]))
  const hasBudget = rows.some((r) => r.budget)
  const hasOver = rows.some((r) => r.budget && r.spent > r.budget)
  const width = (n) => `${(n / max) * 100}%`

  return (
    <>
      <div className="legend" aria-hidden="true">
        <span><i className="key" />{t('Đã chi')}</span>
        {hasOver && <span><i className="key over" />{t('Đã chi, vượt mức')}</span>}
        {hasBudget && <span><i className="key limit" />{t('Hạn mức')}</span>}
      </div>
      <ul className="bullets">
        {rows.map((r) => {
          const over = r.budget > 0 && r.spent > r.budget
          return (
            <li key={r.key}>
              <div className="bullet-text">
                <span>{r.label}</span>
                <span className="num">{formatMoney(r.spent)}</span>
              </div>
              <div className="bullet" aria-hidden="true">
                <div className={over ? 'bullet-bar over' : 'bullet-bar'} style={{ width: width(r.spent) }} />
                {r.budget > 0 && <div className="bullet-limit" style={{ left: width(r.budget) }} />}
              </div>
              <div className="bullet-text muted">
                {r.budget ? (
                  <>
                    <span>{t('Hạn mức {amount}', { amount: formatMoney(r.budget) })}</span>
                    <span className={over ? 'critical' : undefined}>{t(over ? 'Vượt {amount}' : 'Còn {amount}', { amount: formatMoney(Math.abs(r.budget - r.spent)) })}</span>
                  </>
                ) : (
                  <Link to={`/budgets/add?month=${month}&year=${year}&category=${r.key}`}>{t('Đặt hạn mức')}</Link>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}

const shortDate = (iso) => (isEnglish ? formatDate(iso).slice(0, -5) : `${Number(iso.slice(8))}/${Number(iso.slice(5, 7))}`)

function SpendingTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const { date, amount, isForecast } = payload[0].payload
  return (
    <div className="chart-tooltip">
      <strong>{formatMoney(amount)}</strong>
      <span>{isForecast ? t('Dự báo') : t('Đã chi')}, {formatDate(date)}</span>
    </div>
  )
}

/** Cột chi tiêu 14 ngày gần nhất, nối tiếp 7 ngày dự báo. Dùng cột vì mỗi ngày là một tổng rời rạc. */
export function SpendingChart({ history, forecast }) {
  const data = [
    ...history.map((d) => ({ ...d, actual: d.amount })),
    ...forecast.map((d) => ({ ...d, predicted: d.amount, isForecast: true })),
  ]
  if (!data.some((d) => d.amount > 0)) {
    return <Empty to="/transactions/add" action={t('Thêm giao dịch')}>{t('Cần ít nhất một khoản chi trong 28 ngày gần đây để vẽ biểu đồ và dự báo.')}</Empty>
  }
  const total = forecast.reduce((sum, d) => sum + d.amount, 0)
  const bar = { stackId: 'day', maxBarSize: 24, radius: [4, 4, 0, 0], isAnimationActive: false }

  return (
    <>
      <div className="legend" aria-hidden="true">
        <span><i className="key" />{t('Đã chi')}</span>
        <span><i className="key forecast" />{t('Dự báo 7 ngày tiếp theo')}</span>
      </div>
      <div className="chart">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke="var(--rule)" />
            <XAxis dataKey="date" tickFormatter={shortDate} tickLine={false} axisLine={{ stroke: 'var(--axis)' }} tick={{ fill: 'var(--ink-2)', fontSize: 12 }} minTickGap={16} />
            <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} tick={{ fill: 'var(--ink-2)', fontSize: 12 }} width={56} />
            <Tooltip content={<SpendingTooltip />} cursor={{ fill: 'var(--tint)' }} isAnimationActive={false} />
            <Bar dataKey="actual" fill="var(--chart)" {...bar} />
            <Bar dataKey="predicted" fill="var(--chart-soft)" {...bar} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="muted">{t('Dự báo khoảng {amount} cho 7 ngày, tính theo mức chi trung bình của từng thứ trong 4 tuần gần nhất.', { amount: formatMoney(total) })}</p>
      <details>
        <summary>{t('Xem dạng bảng')}</summary>
        <table>
          <thead><tr><th>{t('Ngày')}</th><th className="num">{t('Số tiền')}</th></tr></thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.date}><td>{d.isForecast ? t('{date} (dự báo)', { date: formatDate(d.date) }) : formatDate(d.date)}</td><td className="num">{formatMoney(d.amount)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  )
}
