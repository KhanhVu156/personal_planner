import { useState } from 'react'
import { api } from '../api'
import { useForm } from '../form'
import { EXPENSE_CATEGORIES, formatMoney, LOCALE } from '../format'
import { t } from '../i18n'
import { Field, MoneyInput, Select } from '../ui'

const REGIONS = { vn: t('Việt Nam (lạm phát nội địa)'), global: t('Quốc tế (Global CPI)') }

export default function FinancialPlan() {
  const [plan, setPlan] = useState(null)
  const form = useForm({
    income: '',
    region: 'vn',
    ...Object.fromEntries(Object.keys(EXPENSE_CATEGORIES).map((c) => [c, '10'])),
  }, async ({ income, region, ...savings }) => {
    setPlan(await api('/financial-plan', {
      method: 'POST',
      body: { monthly_income: Number(income), region, category_savings: savings },
    }))
  })

  return (
    <section className="card">
      <h2>{t('Lập kế hoạch chi tiêu')}</h2>
      <p className="muted">{t('Gợi ý phân bổ thu nhập dựa trên lịch sử chi tiêu của bạn, có tính trượt giá.')}</p>
      <div className="grid-2 plan">
        <form onSubmit={form.onSubmit} noValidate>
          <Field label={t('Thu nhập hàng tháng')}>
            {(p) => <MoneyInput {...p} value={form.values.income} onChange={(v) => form.set('income', v)} />}
          </Field>
          <Field label={t('Khu vực kinh tế')}>{(p) => <Select {...p} {...form.bind('region')} options={REGIONS} />}</Field>
          <fieldset>
            <legend>{t('Tỷ lệ muốn cắt giảm ở từng danh mục')}</legend>
            <div className="savings">
              {Object.entries(EXPENSE_CATEGORIES).map(([key, label]) => (
                <Field key={key} label={label}>
                  {(p) => <div className="affix"><input {...p} type="number" min="0" max="95" {...form.bind(key)} /><span aria-hidden="true">%</span></div>}
                </Field>
              ))}
            </div>
          </fieldset>
          <button className="button primary" disabled={form.busy}>{form.busy ? t('Đang tính...') : t('Lập kế hoạch')}</button>
        </form>
        <div aria-live="polite">
          {plan ? (
            <table>
              <thead><tr><th>{t('Danh mục')}</th><th className="num">{t('Nên chi mỗi tháng')}</th></tr></thead>
              <tbody>
                {Object.entries(plan.budgets).sort((a, b) => b[1] - a[1]).map(([c, amount]) => (
                  <tr key={c}><td>{EXPENSE_CATEGORIES[c]}</td><td className="num">{formatMoney(amount)}</td></tr>
                ))}
              </tbody>
              <tfoot>
                <tr><td>{t('Để dành được')}</td><td className="num">{formatMoney(plan.savings)}</td></tr>
                <tr className="muted"><td>{t('Trượt giá áp dụng')}</td><td className="num">{t('{rate}%/năm', { rate: plan.inflation_rate.toLocaleString(LOCALE) })}</td></tr>
              </tfoot>
            </table>
          ) : <p className="empty muted">{t('Nhập thu nhập để xem gợi ý phân bổ.')}</p>}
        </div>
      </div>
    </section>
  )
}
