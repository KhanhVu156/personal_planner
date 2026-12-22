import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { api, useApi } from '../api'
import { useForm } from '../form'
import { formatMoney, WALLET_TYPES } from '../format'
import { ConfirmDialog, Empty, Field, Loadable, MoneyInput, PageHeader, Select, useToast } from '../ui'

export function WalletList() {
  const [params] = useSearchParams()
  const hidden = params.get('show_hidden') === '1'
  const state = useApi(`/wallets?hidden=${hidden ? 1 : 0}`)
  const [deleting, setDeleting] = useState(null)
  const toast = useToast()

  async function run(path, method = 'POST') {
    try {
      toast((await api(path, { method })).message)
      state.reload()
    } catch (err) {
      toast(err.message, true)
    }
  }

  return (
    <>
      <PageHeader title="Ví tiền">
        <Link className="button primary" to="/wallets/add">Thêm ví</Link>
      </PageHeader>
      <div className="tabs">
        <Link to="/wallets" aria-current={hidden ? undefined : 'page'}>Đang hoạt động</Link>
        <Link to="/wallets?show_hidden=1" aria-current={hidden ? 'page' : undefined}>Đã ẩn</Link>
      </div>
      <Loadable state={state}>
        {({ items }) => items.length === 0 ? (
          hidden ? <Empty>Không có ví nào bị ẩn.</Empty>
            : <Empty to="/wallets/add" action="Tạo ví đầu tiên">Chưa có ví nào đang hoạt động.</Empty>
        ) : (
          <div className="table-wrap" tabIndex={0} role="region" aria-label="Bảng ví">
            <table className="cards">
              <thead>
                <tr><th>Tên ví</th><th>Loại</th><th className="num">Giao dịch</th><th className="num">Số dư</th><th><span className="sr-only">Thao tác</span></th></tr>
              </thead>
              <tbody>
                {items.map((w) => (
                  <tr key={w.id}>
                    <td className="wrap main">{w.name}</td>
                    <td>{WALLET_TYPES[w.wallet_type]}</td>
                    <td className="num" data-label="Giao dịch: ">{w.transaction_count}</td>
                    <td className="num lead">{formatMoney(w.balance)}</td>
                    <td className="row-actions">
                      {hidden ? (
                        <button className="text-button" onClick={() => run(`/wallets/${w.id}/restore`)}>Khôi phục</button>
                      ) : (
                        <>
                          <Link to={`/wallets/edit/${w.id}`} aria-label={`Sửa ví ${w.name}`}>Sửa</Link>
                          <button className="text-button" onClick={() => run(`/wallets/${w.id}/hide`)} aria-label={`Ẩn ví ${w.name}`}>Ẩn</button>
                        </>
                      )}
                      <button className="text-button" onClick={() => setDeleting(w)} aria-label={`Xóa ví ${w.name}`}>Xóa</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Loadable>
      {deleting && (
        <ConfirmDialog
          title={`Xóa vĩnh viễn ví “${deleting.name}”?`}
          confirmLabel="Xóa vĩnh viễn"
          onConfirm={() => run(`/wallets/${deleting.id}`, 'DELETE')}
          onClose={() => setDeleting(null)}
        >
          {deleting.transaction_count > 0 && <strong>{deleting.transaction_count} giao dịch trong ví cũng sẽ bị xóa. </strong>}
          Không thể hoàn tác. Nếu muốn giữ lịch sử giao dịch, hãy ẩn ví thay vì xóa.
        </ConfirmDialog>
      )}
    </>
  )
}

export function WalletForm() {
  const { id } = useParams()
  const state = useApi('/wallets')
  return (
    <div className="narrow">
      <PageHeader title={id ? 'Sửa ví' : 'Thêm ví'} />
      <Loadable state={state}>
        {({ items }) => {
          const wallet = items.find((w) => String(w.id) === id)
          if (id && !wallet) return <Empty to="/wallets" action="Về danh sách ví">Không tìm thấy ví này trong các ví đang hoạt động.</Empty>
          return <WalletFields wallet={wallet} />
        }}
      </Loadable>
    </div>
  )
}

function WalletFields({ wallet }) {
  const navigate = useNavigate()
  const toast = useToast()
  const form = useForm({
    name: wallet?.name || '',
    wallet_type: wallet?.wallet_type || 'cash',
    initial_balance: wallet ? String(wallet.initial_balance) : '',
  }, async (values) => {
    toast((await api(wallet ? `/wallets/${wallet.id}` : '/wallets', { method: wallet ? 'PUT' : 'POST', body: values })).message)
    navigate('/wallets')
  })
  const { bind, errors, values } = form
  return (
    <form className="card" onSubmit={form.onSubmit} noValidate>
      <Field label="Tên ví" error={errors.name}>{(p) => <input {...p} {...bind('name')} maxLength={100} placeholder="VD: Tiền mặt, VietinBank, Momo" />}</Field>
      <Field label="Loại ví" error={errors.wallet_type}>{(p) => <Select {...p} {...bind('wallet_type')} options={WALLET_TYPES} />}</Field>
      <Field label="Số dư ban đầu" error={errors.initial_balance} hint="Số dư hiện tại = số dư ban đầu + thu − chi.">
        {(p) => <MoneyInput {...p} value={values.initial_balance} onChange={(v) => form.set('initial_balance', v)} />}
      </Field>
      <div className="actions">
        <Link className="button" to="/wallets">Hủy</Link>
        <button className="button primary" disabled={form.busy}>{form.busy ? 'Đang lưu...' : 'Lưu ví'}</button>
      </div>
    </form>
  )
}
