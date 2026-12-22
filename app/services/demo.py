import secrets
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from app import db
from app.i18n import t
from app.models import DEMO_DOMAIN, Budget, Task, Transaction, User, Wallet, utc_now

LIFETIME = timedelta(hours=24)

# (cách nhau bao nhiêu ngày, mô tả, danh mục, số tiền, ví)
SPENDING = [
    (1, 'Ăn trưa', 'food', 45000, 0),
    (2, 'Đi chợ', 'food', 120000, 0),
    (3, 'Đổ xăng', 'transport', 70000, 2),
    (7, 'Xem phim', 'entertainment', 150000, 2),
    (10, 'Mua sách', 'education', 180000, 1),
    (13, 'Mua quần áo', 'shopping', 450000, 1),
    (30, 'Tiền điện nước', 'bills', 650000, 1),
]


def delete_expired_demos():
    expired = db.and_(User.email.endswith(DEMO_DOMAIN), User.created_at < utc_now() - LIFETIME)
    # Lọc ngay trong câu DELETE: đọc danh sách id trước rồi mới xóa thì một lượt chạy song song
    # có thể đã xóa và cấp lại id đó cho người mới.
    ids = db.select(User.id).where(expired)
    for model in (Transaction, Budget, Task, Wallet):  # giao dịch trước ví vì có khóa ngoại
        model.query.filter(model.user_id.in_(ids)).delete(synchronize_session=False)
    User.query.filter(expired).delete(synchronize_session=False)


def create_demo_user():
    """Mỗi lượt dùng thử là một tài khoản riêng kèm dữ liệu mẫu; tự xóa sau 24 giờ."""
    today = datetime.now(ZoneInfo('Asia/Ho_Chi_Minh')).date()
    key = secrets.token_hex(8)
    user = User(username=t('Dùng thử {key}', key=key), email=key + DEMO_DOMAIN)
    user.set_password(secrets.token_hex(16))  # không ai biết: chỉ vào được bằng phiên hiện tại
    delete_expired_demos()  # sau khi băm mật khẩu: từ đây tới commit là giữ khóa ghi của database
    db.session.add(user)
    db.session.flush()

    wallets = [
        Wallet(user_id=user.id, name=t('Tiền mặt'), wallet_type='cash', initial_balance=8000000),
        Wallet(user_id=user.id, name=t('Ngân hàng'), wallet_type='bank', initial_balance=12000000),
        Wallet(user_id=user.id, name=t('Ví điện tử'), wallet_type='ewallet', initial_balance=4000000),
    ]
    db.session.add_all(wallets)
    db.session.flush()

    def transaction(date, description, category, amount, wallet, type_='expense'):
        return Transaction(user_id=user.id, wallet_id=wallets[wallet].id, date=date, description=t(description),
                           category=category, amount=amount, type=type_)

    first = today.replace(day=1)
    previous = (first - timedelta(days=1)).replace(day=1)
    db.session.add_all(transaction(day, 'Lương', 'salary', 12000000, 1, 'income') for day in (previous, first))
    db.session.add_all(
        transaction(today - timedelta(days=i), description, category, amount, wallet)
        for every, description, category, amount, wallet in SPENDING for i in range(0, 60, every))
    db.session.add_all(
        Budget(user_id=user.id, category=category, month=today.month, year=today.year, amount=amount)
        for category, amount in (('food', 3500000), ('transport', 800000), ('entertainment', 500000), ('shopping', 400000)))
    db.session.add_all(
        Task(user_id=user.id, title=t(title), deadline=datetime.combine(today + timedelta(days=days), time()),
             milestone=milestone, progress=progress, status='in_progress' if progress else 'pending')
        for title, days, milestone, progress in (
            ('Nộp báo cáo', 1, True, 60), ('Mua quà sinh nhật', 2, False, 0), ('Ôn thi chứng chỉ', 14, True, 25)))
    db.session.commit()
    return user
