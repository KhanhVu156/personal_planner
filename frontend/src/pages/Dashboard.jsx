import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api, useApi } from '../api'
import { BudgetChart, SpendingChart } from '../charts'
import { deadlineText, formatDate, formatMoney, formatPeriod, MONTHS, WALLET_TYPES } from '../format'
import { t } from '../i18n'
import { ConfirmDialog, Dropdown, Empty, Loadable, PageHeader, useToast } from '../ui'
import FinancialPlan from './FinancialPlan'
import { PriorityTag } from './Tasks'

export default function Dashboard() {
  const [params, setParams] = useSearchParams()
  const month = params.get('month')
  const year = params.get('year')
  const state = useApi(month && year ? `/dashboard-stats?month=${month}&year=${year}` : '/dashboard-stats')
  const show = (m, y) => setParams({ month: m, year: y })

  return (
    <>
      <Loadable state={state}>
        {(data) => (
          <>
            <PageHeader title={t('Tổng quan tháng {period}', { period: formatPeriod(data.month, data.year) })}>
              <MonthPicker month={data.month} year={data.year} onChange={show} />
            </PageHeader>
            <Summary data={data} />
            <section className="grid-2">
              <div className="card">
                <h2>{t('Chi tiêu so với ngân sách')}</h2>
                <BudgetChart budgets={data.budgets} spent={data.cat_expenses} month={data.month} year={data.year} />
              </div>
              <div className="card chart-card">
                <h2>{t('Chi tiêu mỗi ngày')}</h2>
                <SpendingChart history={data.history} forecast={data.forecast} />
              </div>
            </section>
            <section className="grid-2">
              <Wallets wallets={data.wallets} unassigned={data.unassigned} onAssigned={state.reload} />
              <Tasks tasks={data.tasks} />
            </section>
          </>
        )}
      </Loadable>
      <FinancialPlan />
    </>
  )
}

const MONTH_OPTIONS = Object.entries(MONTHS).map(([value, label]) => [Number(value), label])

function MonthPicker({ month, year, onChange }) {
  const shift = (by) => {
    const d = new Date(year, month - 1 + by)
    onChange(d.getMonth() + 1, d.getFullYear())
  }
  const thisYear = new Date().getFullYear()
  const years = [...new Set([...Array.from({ length: 11 }, (_, i) => thisYear + 1 - i), year])].sort((a, b) => b - a)
  return (
    <div className="month-picker">
      <button className="button" onClick={() => shift(-1)} disabled={year <= 2000 && month === 1}>{t('Trước')}</button>
      <Dropdown label={t('Tháng')} value={month} options={MONTH_OPTIONS} onChange={(m) => onChange(m, year)} />
      <Dropdown label={t('Năm')} value={year} options={years.map((y) => [y, String(y)])} onChange={(y) => onChange(month, y)} />
      <button className="button" onClick={() => shift(1)} disabled={year >= 2100 && month === 12}>{t('Sau')}</button>
    </div>
  )
}

function Summary({ data }) {
  const { daily_avg, projected } = data.burn_rate
  return (
    <section className="summary">
      <div className="card tint">
        <h2>{t('Tổng tài sản')}</h2>
        <p className="hero-number">{formatMoney(data.total_assets)}</p>
        <p className="muted">{t('Số dư của các ví đang hoạt động, tính đến hiện tại')}</p>
      </div>
      <dl className="card stats">
        <div><dt>{t('Thu nhập')}</dt><dd>{formatMoney(data.income)}</dd></div>
        <div><dt>{t('Chi tiêu#tổng')}</dt><dd>{formatMoney(data.expenses)}</dd></div>
        <div><dt>{t('Còn lại trong tháng')}</dt><dd>{formatMoney(data.income - data.expenses)}</dd></div>
        <div><dt>{t('Chi trung bình mỗi ngày')}</dt><dd>{formatMoney(daily_avg)}</dd></div>
        {data.is_current && <div><dt>{t('Ước tính chi cả tháng')}</dt><dd>{formatMoney(projected)}</dd></div>}
        <div><dt>{t('Thu trừ chi từ trước đến nay')}</dt><dd>{formatMoney(data.balance)}</dd></div>
      </dl>
      {data.insights.length > 0 && <ul className="insights">{data.insights.map((text) => <li key={text}>{text}</li>)}</ul>}
    </section>
  )
}

function Wallets({ wallets, unassigned, onAssigned }) {
  return (
    <div className="card">
      <div className="card-head"><h2>{t('Ví#danh sách')}</h2><Link to="/wallets">{t('Quản lý ví')}</Link></div>
      {wallets.length === 0 ? (
        <Empty to="/wallets/add" action={t('Thêm ví')}>{t('Thêm ví để theo dõi số dư từng nguồn tiền.')}</Empty>
      ) : (
        <ul className="rows">
          {wallets.map((w) => (
            <li key={w.id}>
              <div><p>{w.name}</p><p className="muted">{WALLET_TYPES[w.wallet_type]}</p></div>
              <span className={w.balance < 0 ? 'num critical' : 'num'}>{formatMoney(w.balance)}</span>
            </li>
          ))}
        </ul>
      )}
      {unassigned.count > 0 && <Unassigned {...unassigned} wallets={wallets} onAssigned={onAssigned} />}
    </div>
  )
}

function Unassigned({ count, net, wallets, onAssigned }) {
  const [walletId, setWalletId] = useState(wallets[0]?.id)
  const [confirming, setConfirming] = useState(false)
  const toast = useToast()
  const wallet = wallets.find((w) => w.id === walletId)

  async function assign() {
    try {
      toast((await api('/transactions/assign-wallet', { method: 'POST', body: { wallet_id: walletId } })).message)
      onAssigned()
    } catch (err) {
      toast(err.message, true)
    }
  }

  return (
    <div className="unassigned">
      <p>{t('{count} giao dịch chưa có ví (thu trừ chi: {net}) nên chưa tính vào tổng tài sản.', { count, net: formatMoney(net) })}</p>
      {wallet && (
        <div className="actions">
          <Dropdown label={t('Ví nhận các giao dịch này')} value={walletId} options={wallets.map((w) => [w.id, w.name])} onChange={setWalletId} />
          <button className="button" onClick={() => setConfirming(true)}>{t('Gán vào ví')}</button>
        </div>
      )}
      {confirming && (
        <ConfirmDialog title={t('Gán {count} giao dịch vào ví “{name}”?', { count, name: wallet.name })} confirmLabel={t('Gán vào ví')} onConfirm={assign} onClose={() => setConfirming(false)}>
          {t('Số dư ví sẽ đổi từ {before} thành {after}. Nếu số dư ban đầu của ví đã gồm các khoản này thì chúng sẽ bị tính hai lần. Muốn bỏ gán phải sửa từng giao dịch.', {
            before: formatMoney(wallet.balance), after: formatMoney(wallet.balance + net),
          })}
        </ConfirmDialog>
      )}
    </div>
  )
}

function Tasks({ tasks }) {
  return (
    <div className="card">
      <div className="card-head"><h2>{t('Công việc sắp tới')}</h2><Link to="/tasks">{t('Xem tất cả')}</Link></div>
      {tasks.length === 0 ? (
        <Empty to="/tasks/add" action={t('Thêm công việc')}>{t('Không có công việc nào đang chờ.')}</Empty>
      ) : (
        <ul className="rows">
          {tasks.map((task) => (
            <li key={task.id}>
              <div>
                <p>{task.title}</p>
                <p className="muted">{t('{date}, {left}, xong {progress}%', { date: formatDate(task.deadline), left: deadlineText(task.deadline).toLowerCase(), progress: task.progress })}</p>
              </div>
              <PriorityTag task={task} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
