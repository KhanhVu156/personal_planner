import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api, useApi } from '../api'
import { useForm } from '../form'
import { EXPENSE_CATEGORIES, formatMoney, formatPeriod, MONTHS } from '../format'
import { t } from '../i18n'
import { ConfirmDialog, Dropdown, Empty, Field, Loadable, MoneyInput, PageHeader, Select, useToast } from '../ui'

export function BudgetList() {
  const [params, setParams] = useSearchParams()
  const month = params.get('month') || ''
  const year = params.get('year') || ''
  const state = useApi(`/budgets?month=${month}&year=${year}`)
  const [deleting, setDeleting] = useState(null)
  const toast = useToast()

  function filter(name, value) {
    const next = { month, year, [name]: value }
    setParams(Object.fromEntries(Object.entries(next).filter(([, v]) => v)), { replace: true })
  }

  async function remove() {
    try {
      toast((await api(`/budgets/${deleting.id}`, { method: 'DELETE' })).message)
      state.reload()
    } catch (err) {
      toast(err.message, true)
    }
  }

  return (
    <>
      <PageHeader title={t('Ngân sách')}>
        <Link className="button primary" to="/budgets/add">{t('Thiết lập ngân sách')}</Link>
      </PageHeader>
      <div className="filters">
        <Field label={t('Tháng')}>
          {(p) => (
            <Dropdown {...p} value={month} options={[['', t('Tất cả')], ...Object.entries(MONTHS)]} onChange={(value) => filter('month', value)} />
          )}
        </Field>
        <Field label={t('Năm')}>
          {(p) => <input {...p} type="number" min="2020" max="2100" placeholder={t('Tất cả')} value={year} onChange={(e) => filter('year', e.target.value)} />}
        </Field>
        {(month || year) && <button className="button" onClick={() => setParams({}, { replace: true })}>{t('Xóa bộ lọc')}</button>}
      </div>
      <Loadable state={state}>
        {({ items }) => items.length === 0 ? (
          month || year ? <Empty>{t('Không có ngân sách nào khớp bộ lọc.')}</Empty>
            : <Empty to="/budgets/add" action={t('Thiết lập ngân sách đầu tiên')}>{t('Chưa có ngân sách nào.')}</Empty>
        ) : (
          <div className="table-wrap" tabIndex={0} role="region" aria-label={t('Bảng ngân sách')}>
            <table className="cards">
              <thead>
                <tr><th>{t('Danh mục')}</th><th>{t('Tháng')}</th><th className="num">{t('Số tiền')}</th><th><span className="sr-only">{t('Thao tác')}</span></th></tr>
              </thead>
              <tbody>
                {items.map((b) => (
                  <tr key={b.id}>
                    <td className="main">{EXPENSE_CATEGORIES[b.category] || b.category}</td>
                    <td data-label={t('Tháng ')}>{formatPeriod(b.month, b.year)}</td>
                    <td className="num lead">{formatMoney(b.amount)}</td>
                    <td className="row-actions">
                      <Link to={`/budgets/add?month=${b.month}&year=${b.year}&category=${b.category}`}>{t('Sửa')}</Link>
                      <button className="text-button" onClick={() => setDeleting(b)}>{t('Xóa')}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Loadable>
      {deleting && (
        <ConfirmDialog title={t('Xóa ngân sách?')} confirmLabel={t('Xóa ngân sách')} onConfirm={remove} onClose={() => setDeleting(null)}>
          {t('Ngân sách {category} tháng {period}. Giao dịch không bị ảnh hưởng.', {
            category: EXPENSE_CATEGORIES[deleting.category], period: formatPeriod(deleting.month, deleting.year),
          })}
        </ConfirmDialog>
      )}
    </>
  )
}

export function BudgetForm() {
  const state = useApi('/budgets')
  return (
    <div className="narrow">
      <PageHeader title={t('Thiết lập ngân sách')} />
      <Loadable state={state}>{({ items }) => <BudgetFields budgets={items} />}</Loadable>
    </div>
  )
}

function BudgetFields({ budgets }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const now = new Date()
  const find = (v) => budgets.find((b) => b.category === v.category && b.month === Number(v.month) && b.year === Number(v.year))
  const start = {
    category: params.get('category') || 'food',
    month: params.get('month') || String(now.getMonth() + 1),
    year: params.get('year') || String(now.getFullYear()),
  }
  const existing = params.get('category') && find(start)
  const form = useForm({ ...start, amount: existing ? String(existing.amount) : '' }, async (values) => {
    toast((await api('/budgets', { method: 'POST', body: values })).message)
    navigate(`/budgets?month=${values.month}&year=${values.year}`)
  })
  const { bind, errors, values } = form
  const replaced = find(values)
  return (
    <form className="card" onSubmit={form.onSubmit} noValidate>
      <Field label={t('Danh mục')} error={errors.category}>{(p) => <Select {...p} {...bind('category')} options={EXPENSE_CATEGORIES} />}</Field>
      <div className="grid-2">
        <Field label={t('Tháng')} error={errors.month}>{(p) => <Select {...p} {...bind('month')} options={MONTHS} />}</Field>
        <Field label={t('Năm')} error={errors.year}>{(p) => <input {...p} type="number" min="2020" max="2100" {...bind('year')} />}</Field>
      </div>
      <Field label={t('Số tiền')} error={errors.amount} hint={replaced && t('Đang là {amount}. Lưu sẽ thay bằng số mới.', { amount: formatMoney(replaced.amount) })}>
        {(p) => <MoneyInput {...p} value={values.amount} onChange={(v) => form.set('amount', v)} />}
      </Field>
      <div className="actions">
        <Link className="button" to="/budgets">{t('Hủy')}</Link>
        <button className="button primary" disabled={form.busy}>{form.busy ? t('Đang lưu...') : t('Lưu ngân sách')}</button>
      </div>
    </form>
  )
}
