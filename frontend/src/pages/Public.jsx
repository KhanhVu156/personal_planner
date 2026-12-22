import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { useAuth, useLeaveSession } from '../auth'
import { useForm } from '../form'
import { isEnglish, t } from '../i18n'
import * as English from './PublicEnglish'
import { Field, PageHeader, useToast } from '../ui'

export function Landing() {
  const { user, startDemo } = useAuth()
  const leave = useLeaveSession()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  async function tryDemo() {
    setBusy(true)
    try {
      await startDemo() // user đổi -> hiện nút vào không gian làm việc
    } catch (err) {
      toast(err.message, true)
    }
    setBusy(false)
  }

  return (
    <>
      <section className="hero">
        <h1>{t('Tiền bạc và công việc, gọn trong một nơi')}</h1>
        <p>{t('Ghi lại thu chi, đặt ngân sách cho từng khoản và sắp xếp việc cần làm mỗi ngày.')}</p>
        <div className="actions">
          {user ? (
            <>
              <Link className="button primary" to="/dashboard">{t('Vào không gian làm việc')}</Link>
              {user.is_demo && <button className="button" onClick={() => leave('/register')}>{t('Tạo tài khoản riêng')}</button>}
            </>
          ) : (
            <>
              <Link className="button primary" to="/register">{t('Tạo tài khoản')}</Link>
              <button className="button" onClick={tryDemo} disabled={busy}>{busy ? t('Đang mở...') : t('Dùng thử không cần đăng ký')}</button>
            </>
          )}
        </div>
      </section>
      <section className="grid-3">
        <div className="card tint"><h2>{t('Chi tiêu#tổng')}</h2><p>{t('Theo dõi thu nhập, chi tiêu theo từng ví và danh mục. Nhập hàng loạt từ file CSV.')}</p></div>
        <div className="card tint"><h2>{t('Ngân sách')}</h2><p>{t('Đặt hạn mức cho từng danh mục mỗi tháng và thấy ngay khoản nào sắp vượt.')}</p></div>
        <div className="card tint"><h2>{t('Công việc')}</h2><p>{t('Tự phân loại việc theo mức quan trọng và hạn chót để biết nên làm gì trước.')}</p></div>
      </section>
    </>
  )
}

function GuideText() {
  return (
    <>
      <h2>1. Ghi giao dịch</h2>
      <ul>
        <li>Tạo ví ở mục <strong>{t('Ví tiền')}</strong> với số dư ban đầu, để tổng tài sản được tính đúng.</li>
        <li>Vào <strong>{t('Giao dịch')}</strong>, chọn <strong>{t('Thêm giao dịch')}</strong>, nhập số tiền, danh mục, ví và ngày.</li>
        <li>Có sẵn dữ liệu trong Excel thì dùng <strong>{t('Nhập CSV')}</strong>. Cấu trúc file nằm ở cuối trang Giao dịch.</li>
      </ul>
      <h2>2. Lập ngân sách</h2>
      <ul>
        <li>Vào <strong>{t('Ngân sách')}</strong>, chọn danh mục, tháng, năm và nhập hạn mức.</li>
        <li>Trang Tổng quan so sánh chi tiêu với hạn mức. Khoản vượt mức chuyển sang màu đỏ kèm số tiền vượt.</li>
      </ul>
      <h2>3. Quản lý công việc</h2>
      <ul>
        <li>Vào <strong>{t('Công việc')}</strong>, chọn <strong>{t('Thêm công việc')}</strong>, điền hạn chót và đánh dấu <strong>{t('Quan trọng')}</strong> nếu cần.</li>
        <li>Việc còn từ 3 ngày trở xuống được coi là gấp. Hệ thống tự gắn nhãn Làm ngay, Lên lịch, Nhanh gọn hoặc Bình thường.</li>
      </ul>
    </>
  )
}

export function Guide() {
  const { user } = useAuth()
  return (
    <article className="prose">
      <PageHeader title={t('Hướng dẫn sử dụng')} />
      {isEnglish ? <English.GuideText /> : <GuideText />}
      {!user && <Link className="button primary" to="/register">{t('Tạo tài khoản')}</Link>}
    </article>
  )
}

function PrivacyText() {
  return (
    <>
      <p className="muted">Cập nhật lần cuối: Tháng 11 năm 2026</p>
      <h2>1. Dữ liệu chúng tôi thu thập</h2>
      <ul>
        <li><strong>Thông tin tài khoản:</strong> Tên đăng nhập, địa chỉ Email.</li>
        <li><strong>Dữ liệu tài chính:</strong> Các giao dịch (số tiền, danh mục, ngày tháng), thông tin ví và ngân sách do bạn tự nhập.</li>
        <li><strong>Dữ liệu công việc:</strong> Danh sách các task, hạn chót và tiến độ.</li>
      </ul>
      <h2>2. Mục đích sử dụng dữ liệu</h2>
      <ul>
        <li>Hiển thị bảng điều khiển và các biểu đồ thống kê cá nhân.</li>
        <li>Tính toán dự báo chi tiêu và đưa ra các gợi ý lập ngân sách.</li>
        <li>Gửi email khôi phục mật khẩu (nếu bạn yêu cầu), nhắc công việc đến hạn và cảnh báo vượt ngân sách.</li>
      </ul>
      <h2>3. Cam kết bảo mật</h2>
      <ul>
        <li>Mật khẩu của bạn được mã hóa một chiều (hashing) trước khi lưu. Ngay cả quản trị viên cũng không thể xem mật khẩu của bạn.</li>
        <li>Chúng tôi <strong>tuyệt đối không bán, trao đổi hoặc chia sẻ</strong> dữ liệu cá nhân của bạn cho bất kỳ bên thứ ba nào vì mục đích thương mại.</li>
      </ul>
      <h2>4. Quyền của bạn</h2>
      <p>Bạn có toàn quyền kiểm soát dữ liệu của mình. Bạn có thể xóa từng giao dịch, hoặc liên hệ với chúng tôi để yêu cầu xóa hoàn toàn tài khoản và dữ liệu cá nhân khỏi hệ thống.</p>
    </>
  )
}

export function Privacy() {
  return (
    <article className="prose">
      <PageHeader title={t('Chính sách dữ liệu')} />
      {isEnglish ? <English.PrivacyText /> : <PrivacyText />}
    </article>
  )
}

export function Contact() {
  const toast = useToast()
  const form = useForm({ name: '', email: '', message: '' }, async (values) => {
    toast((await api('/contact', { method: 'POST', body: values })).message)
    form.setValues({ name: '', email: '', message: '' })
  })
  const { bind, errors } = form
  return (
    <div className="narrow">
      <PageHeader title={t('Liên hệ hỗ trợ')} />
      <form className="card" onSubmit={form.onSubmit} noValidate>
        <p className="muted">
          {t('Hoặc liên hệ trực tiếp:')} <a href="mailto:dk1562006@gmail.com">dk1562006@gmail.com</a>, hotline <a href="tel:0793249871">0793249871</a> ({t('giờ hành chính')}).
        </p>
        <Field label={t('Họ và tên')} error={errors.name}>{(p) => <input {...p} autoComplete="name" maxLength={100} {...bind('name')} />}</Field>
        <Field label={t('Email của bạn')} error={errors.email}>{(p) => <input {...p} type="email" autoComplete="email" maxLength={120} {...bind('email')} />}</Field>
        <Field label={t('Nội dung cần hỗ trợ')} error={errors.message}>{(p) => <textarea {...p} rows="5" maxLength={5000} {...bind('message')} />}</Field>
        <button className="button primary" disabled={form.busy}>{form.busy ? t('Đang gửi...') : t('Gửi yêu cầu')}</button>
      </form>
    </div>
  )
}

export function NotFound() {
  return (
    <div className="empty">
      <h1>{t('Không tìm thấy trang')}</h1>
      <Link className="button" to="/">{t('Về trang chủ')}</Link>
    </div>
  )
}
