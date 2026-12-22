import { useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { api, useApi } from '../api'
import { useForm } from '../form'
import { CATEGORIES, EXPENSE_CATEGORIES, formatDate, formatMoney, formatNumber, INCOME_CATEGORIES, todayIso, TYPES, WALLET_TYPES } from '../format'
import { ConfirmDialog, Empty, Field, Loadable, MoneyInput, PageHeader, Select, useToast } from '../ui'

export function TransactionList() {
  const [params, setParams] = useSearchParams()
  const page = Number(params.get('page')) || 1
  const state = useApi(`/transactions?page=${page}`)
  const [deleting, setDeleting] = useState(null)
  const [result, setResult] = useState(null) // kết quả nhập CSV có dòng không được nhập
  const toast = useToast()

  async function remove() {
    try {
      toast((await api(`/transactions/${deleting.id}`, { method: 'DELETE' })).message)
      // Vừa xóa dòng cuối của trang thì lùi về trang trước
      if (state.data.items.length === 1 && page > 1) setParams({ page: page - 1 })
      else state.reload()
    } catch (err) {
      toast(err.message, true)
    }
  }

  return (
    <>
      <PageHeader title="Lịch sử giao dịch">
        <ImportButton onDone={state.reload} onSkipped={setResult} />
        <Link className="button primary" to="/transactions/add">Thêm giao dịch</Link>
      </PageHeader>
      {result && (
        <div className="notice" role="alert">
          <strong>Đã nhập {result.imported} giao dịch{result.skipped > 0 && `, bỏ qua ${result.skipped} dòng lỗi`}</strong>
          {result.duplicates > 0 && <p>{result.duplicates} dòng trùng với giao dịch đã có nên không nhập lại.</p>}
          {result.skipped > 0 && <ul>{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
          {result.skipped > result.errors.length && <p>và {result.skipped - result.errors.length} dòng khác.</p>}
          <button className="text-button" onClick={() => setResult(null)}>Đóng</button>
        </div>
      )}
      <Loadable state={state}>
        {({ items, pages, total }) => items.length === 0 ? (
          <Empty to="/transactions/add" action="Thêm giao dịch đầu tiên">Chưa có giao dịch nào.</Empty>
        ) : (
          <>
            <div className="table-wrap" tabIndex={0} role="region" aria-label="Bảng giao dịch">
              <table className="cards">
                <thead>
                  <tr><th>Ngày</th><th>Mô tả</th><th>Danh mục</th><th>Ví</th><th className="num">Số tiền</th><th><span className="sr-only">Thao tác</span></th></tr>
                </thead>
                <tbody>
                  {items.map((t) => (
                    <tr key={t.id}>
                      <td className="nowrap">{formatDate(t.date)}</td>
                      <td className="wrap main">{t.description}</td>
                      <td>{CATEGORIES[t.category] || t.category}</td>
                      <td>{t.wallet?.name || <span className="muted">Chưa có ví</span>}</td>
                      <td className="num lead">
                        <span className="sr-only">{TYPES[t.type]} </span>
                        {t.type === 'income' ? '+' : '−'}{formatMoney(t.amount)}
                      </td>
                      <td className="row-actions">
                        <Link to={`/transactions/edit/${t.id}`} aria-label={`Sửa ${t.description}`}>Sửa</Link>
                        <button className="text-button" onClick={() => setDeleting(t)} aria-label={`Xóa ${t.description}`}>Xóa</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pager">
              <span className="muted">Trang {page}/{pages}, {formatNumber(total)} giao dịch</span>
              <div className="actions">
                <button className="button" disabled={page <= 1} onClick={() => setParams({ page: page - 1 })}>Trước</button>
                <button className="button" disabled={page >= pages} onClick={() => setParams({ page: page + 1 })}>Sau</button>
              </div>
            </div>
          </>
        )}
      </Loadable>
      <ImportGuide />
      {deleting && (
        <ConfirmDialog title="Xóa giao dịch?" confirmLabel="Xóa giao dịch" onConfirm={remove} onClose={() => setDeleting(null)}>
          “{deleting.description}”, {formatMoney(deleting.amount)}. Không thể hoàn tác.
        </ConfirmDialog>
      )}
    </>
  )
}

function ImportButton({ onDone, onSkipped }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  async function upload(e) {
    const file = e.target.files[0]
    e.target.value = '' // cho phép chọn lại đúng file đó sau khi sửa
    if (!file) return
    const body = new FormData()
    body.append('csv_file', file)
    setBusy(true)
    try {
      const res = await api('/transactions/import', { method: 'POST', body })
      const incomplete = res.skipped > 0 || res.duplicates > 0
      onSkipped(incomplete ? res : null)
      if (!incomplete) toast(`Đã nhập ${res.imported} giao dịch${res.wallet ? ` vào ví "${res.wallet}"` : ''}.`)
      if (res.imported) onDone()
    } catch (err) {
      toast(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <input ref={input} type="file" accept=".csv" hidden onChange={upload} />
      <button className="button" disabled={busy} onClick={() => input.current.click()}>{busy ? 'Đang nhập...' : 'Nhập CSV'}</button>
    </>
  )
}

const SAMPLE = [
  ['Ngày', 'Mô tả', 'Số tiền', 'Danh mục', 'Loại'],
  ['2024-05-20', 'Ăn sáng', '50000', 'Ăn uống', 'Chi tiêu'],
  ['2024-05-21', 'Lương tháng 5', '15000000', 'Lương', 'Thu nhập'],
]

function ImportGuide() {
  const toast = useToast()

  async function copy() {
    const text = SAMPLE.map((row) => row.join('\t')).join('\n')
    // mso-number-format ép Excel giữ cột ngày ở dạng văn bản
    const html = `<table>${SAMPLE.map((row) => `<tr>${row.map((c, i) => `<td${i ? '' : ` style="mso-number-format:'\\@'"`}>${c}</td>`).join('')}</tr>`).join('')}</table>`
    try {
      await navigator.clipboard.write([new ClipboardItem({
        'text/plain': new Blob([text], { type: 'text/plain' }),
        'text/html': new Blob([html], { type: 'text/html' }),
      })])
      toast('Đã sao chép dữ liệu mẫu. Dán vào ô A1 của Excel.')
    } catch {
      toast('Trình duyệt không cho sao chép tự động. Hãy tải file mẫu.', true)
    }
  }

  return (
    <details className="card">
      <summary>Hướng dẫn nhập file CSV</summary>
      <p>Dòng đầu là tiêu đề, đủ 5 cột như bảng dưới. Cột cách nhau bằng dấu phẩy, chấm phẩy hoặc tab. Nên lưu file dạng UTF-8 để không lỗi tiếng Việt, tối đa 5 MB.</p>
      <ul>
        <li><strong>Ngày:</strong> dạng YYYY-MM-DD.</li>
        <li><strong>Danh mục:</strong> {Object.values(EXPENSE_CATEGORIES).join(', ')}; riêng thu nhập dùng Lương hoặc Khác.</li>
        <li><strong>Loại:</strong> Chi tiêu hoặc Thu nhập.</li>
        <li>Giao dịch được gắn vào ví đang hoạt động tạo sớm nhất. Dòng trùng ngày, mô tả, số tiền, danh mục và loại với giao dịch đã có sẽ không được nhập lại.</li>
      </ul>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Dữ liệu mẫu">
        <table>
          <thead><tr>{SAMPLE[0].map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{SAMPLE.slice(1).map((row) => <tr key={row[0]}>{row.map((c) => <td key={c}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <div className="actions">
        <a className="button" href="/api/transactions/template" download>Tải file mẫu</a>
        <button className="button" onClick={copy}>Sao chép dữ liệu mẫu</button>
      </div>
    </details>
  )
}

export function TransactionForm() {
  const { id } = useParams()
  const wallets = useApi('/wallets')
  const existing = useApi(id ? `/transactions/${id}` : null)
  const ready = wallets.data && (!id || existing.data)
  const failed = [wallets, existing].find((s) => s.error)
  return (
    <div className="narrow">
      <PageHeader title={id ? 'Sửa giao dịch' : 'Thêm giao dịch'} />
      <Loadable state={failed || { ...wallets, data: ready ? wallets.data : null }}>
        {({ items }) => <TransactionFields id={id} item={existing.data} wallets={items} />}
      </Loadable>
    </div>
  )
}

function TransactionFields({ id, item, wallets }) {
  const navigate = useNavigate()
  const toast = useToast()
  const form = useForm({
    date: item?.date || todayIso(),
    type: item?.type || 'expense',
    amount: item ? String(item.amount) : '',
    category: item?.category || 'food',
    description: item?.description || '',
    // Thêm mới: chọn sẵn ví tạo sớm nhất, giống khi nhập CSV
    wallet_id: String((item ? item.wallet?.id : wallets.map((w) => w.id).sort((a, b) => a - b)[0]) || 0),
  }, async (values) => {
    toast((await api(id ? `/transactions/${id}` : '/transactions', { method: id ? 'PUT' : 'POST', body: values })).message)
    navigate('/transactions')
  })
  const { bind, errors, values } = form
  const categories = values.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
  const walletOptions = [['0', 'Không chọn ví'], ...wallets.map((w) => [String(w.id), `${w.name} (${WALLET_TYPES[w.wallet_type]})`])]
  // Giao dịch cũ có thể thuộc ví đã ẩn: vẫn hiện để không bị mất liên kết khi lưu
  if (item?.wallet && !wallets.some((w) => w.id === item.wallet.id)) walletOptions.push([String(item.wallet.id), `${item.wallet.name} (đã ẩn)`])

  function changeType(e) {
    const type = e.target.value
    const allowed = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
    form.setValues((v) => ({ ...v, type, category: v.category in allowed ? v.category : Object.keys(allowed)[0] }))
  }

  return (
    <form className="card" onSubmit={form.onSubmit} noValidate>
      <div className="grid-2">
        <Field label="Ngày" error={errors.date}>{(p) => <input {...p} type="date" {...bind('date')} />}</Field>
        <Field label="Loại" error={errors.type}>{(p) => <Select {...p} {...bind('type')} onChange={changeType} options={TYPES} />}</Field>
        <Field label="Số tiền" error={errors.amount}>
          {(p) => <MoneyInput {...p} value={values.amount} onChange={(v) => form.set('amount', v)} autoFocus={!id} />}
        </Field>
        <Field label="Danh mục" error={errors.category}>{(p) => <Select {...p} {...bind('category')} options={categories} />}</Field>
      </div>
      <Field label="Mô tả" error={errors.description}>{(p) => <input {...p} {...bind('description')} maxLength={200} />}</Field>
      <Field label="Ví" error={errors.wallet_id} hint="Giao dịch không chọn ví sẽ không tính vào tổng tài sản.">
        {(p) => (
          <select {...p} {...bind('wallet_id')}>
            {walletOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        )}
      </Field>
      <div className="actions">
        <Link className="button" to="/transactions">Hủy</Link>
        <button className="button primary" disabled={form.busy}>{form.busy ? 'Đang lưu...' : 'Lưu giao dịch'}</button>
      </div>
    </form>
  )
}
