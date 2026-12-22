from html import escape

from flask import current_app
from sqlalchemy import func
from app import apscheduler, db, cache, send_email
from app.i18n import EN
from app.models import REAL_USERS, User, Task, Budget, Transaction
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import calendar

# TƯ DUY XỬ LÝ TIMEZONE (CRITICAL FIX):
# - Server (Render) chạy giờ UTC (chậm hơn VN 7 tiếng).
# - Task.deadline lưu giờ VN (do user nhập).
# - Nếu dùng datetime.now() trên server để so sánh với Task.deadline, 
#   sẽ bị lệch 7 tiếng -> Scheduler chạy sai giờ hoặc bỏ sót task.
# - Giải pháp: Ép mọi tính toán "hiện tại" trong Scheduler phải dùng giờ VN.
VN_TZ = ZoneInfo('Asia/Ho_Chi_Minh')


def _vn_now():
    """Trả về thời gian hiện tại theo múi giờ Việt Nam (Naive datetime)."""
    return datetime.now(VN_TZ).replace(tzinfo=None)


def _send_once(key, *email):
    """Gửi tối đa một lần. Giành khóa trước khi gửi vì các bản app cùng chạy job một lúc."""
    key = f'sent_mail_{key}'
    if not cache.add(key, '1', timeout=86400):
        return
    if not send_email(*email):
        cache.delete(key)  # gửi lỗi thì lượt sau thử lại


def _bilingual_body(username, vi, en):
    """Trả về (html, text) của email nhắc nhở, tiếng Việt trước, tiếng Anh sau."""
    paragraphs = [f'Chào {username},', vi, f'Hello {username},', en, 'Personal Planner']
    html = ''.join(f'<p>{escape(p)}</p>' for p in paragraphs)
    return f'<div style="font-family: Arial, sans-serif; padding: 20px;">{html}</div>', '\n\n'.join(paragraphs)


# Dictionary ánh xạ tên danh mục từ tiếng Anh sang tiếng Việt để hiển thị trong email
CATEGORY_MAP = {
    'food': 'Ăn uống',
    'transport': 'Di chuyển',
    'education': 'Học tập',
    'entertainment': 'Giải trí',
    'shopping': 'Mua sắm',
    'bills': 'Hóa đơn',
    'other': 'Khác',
    'salary': 'Lương'
}


def check_deadlines():
    """Gửi email nhắc task sắp đến hạn (trong 24h tới). Mỗi task 1 email/ngày."""
    with apscheduler.app.app_context():  # job chạy ở thread riêng, current_app chưa tồn tại
        now = _vn_now()
        soon = now + timedelta(days=1)
        
        # TƯ DUY TỐI ƯU: Sử dụng ngày hiện tại làm một phần của key cache.
        # Điều này đảm bảo dù Scheduler chạy lúc 23h59 hôm nay, thì 0h01 ngày mai nó vẫn gửi được mail mới.
        today_str = now.strftime('%Y-%m-%d')

        try:
            # TƯ DUY TỐI ƯU QUERY: Sử dụng JOIN để lấy thông tin User cùng lúc với Task.
            # Tránh lỗi N+1 Query (gọi database 1000 lần nếu có 1000 task).
            # Đồng thời, lấy cả các task đã quá hạn (deadline < now) để nhắc nhở.
            results = db.session.query(Task, User).join(User, Task.user_id == User.id).filter(
                Task.status.in_(['pending', 'in_progress']), # Chỉ nhắc task chưa hoàn thành
                Task.deadline <= soon, # Lấy cả task quá hạn và task trong 24h tới
                REAL_USERS
            ).all()
        except Exception as e:
            current_app.logger.error(f"Lỗi truy vấn Database trong check_deadlines: {e}")
            return

        for task, user in results:
            # Key bao gồm ngày cụ thể, đảm bảo 1 ngày chỉ gửi 1 lần cho task này
            key = f'task:{task.id}:{today_str}'

            # Xác định xem task đã quá hạn chưa để đổi nội dung email
            is_overdue = task.deadline.date() < now.date()  # hạn chót chỉ có ngày, trong ngày vẫn còn hạn
            
            # Job chạy ngoài request nên không biết người dùng đang chọn ngôn ngữ nào: gửi cả hai
            deadline = task.deadline.strftime('%d/%m/%Y')
            deadline_en = task.deadline.strftime('%d %b %Y')
            if is_overdue:
                subject = 'Công việc đã quá hạn / Task overdue'
                vi = f'Công việc "{task.title}" của bạn đã quá hạn từ ngày {deadline}.'
                en = f'Your task "{task.title}" was due on {deadline_en}.'
            else:
                subject = 'Công việc sắp đến hạn / Task due soon'
                vi = f'Công việc "{task.title}" của bạn sẽ đến hạn vào ngày {deadline}.'
                en = f'Your task "{task.title}" is due on {deadline_en}.'
            html_content, text_content = _bilingual_body(user.username, vi, en)

            # Gửi mail nếu hôm nay chưa có bản app nào gửi
            _send_once(key, subject, user.email, html_content, text_content)


def check_budgets():
    """Gửi email cảnh báo vượt ngân sách. Mỗi (user, category) 1 email/ngày."""
    with apscheduler.app.app_context():  # job chạy ở thread riêng, current_app chưa tồn tại
        now = _vn_now()
        month, year = now.month, now.year
        today_str = now.strftime('%Y-%m-%d')

        # Tối ưu Date Range: Dùng start_date và end_date thay vì hàm extract() 
        # để tận dụng Index trên cột Transaction.date.
        start_date = datetime(year, month, 1).date()
        last_day = calendar.monthrange(year, month)[1]
        end_date = datetime(year, month, last_day).date()

        try:
            users = User.query.filter(REAL_USERS).all()
        except Exception as e:
            current_app.logger.error(f"Lỗi truy vấn User trong check_budgets: {e}")
            return

        for user in users:
            # Bọc từng user trong try-except để nếu 1 user lỗi, các user khác vẫn được xử lý
            try:
                budgets = Budget.query.filter_by(user_id=user.id, month=month, year=year).all()
                if not budgets:
                    continue

                cats = [b.category for b in budgets]
                
                # Tối ưu N+1 Query: Query 1 lần duy nhất lấy tổng chi tiêu của tất cả các category
                rows = db.session.query(
                    Transaction.category,
                    func.coalesce(func.sum(Transaction.amount), 0),
                ).filter(
                    Transaction.user_id == user.id,
                    Transaction.type == 'expense',
                    Transaction.category.in_(cats),
                    Transaction.date >= start_date,
                    Transaction.date <= end_date,
                ).group_by(Transaction.category).all()
                
                spent_by_cat = {cat: float(total) for cat, total in rows}

                for b in budgets:
                    spent = spent_by_cat.get(b.category, 0.0)
                    if spent <= float(b.amount):
                        continue # Chưa vượt ngân sách

                    # Key bao gồm ngày cụ thể để đảm bảo gửi đúng 1 lần/ngày
                    key = f'budget:{user.id}:{b.category}:{today_str}'
                    if not user.email:
                        continue

                    # Sử dụng Dictionary để dịch tên danh mục sang tiếng Việt
                    cat_name = CATEGORY_MAP.get(b.category, b.category)
                    
                    subject = 'Vượt quá ngân sách / Over budget'
                    vi = (f'Bạn đã chi {spent:,.0f} VND cho "{cat_name}" trong tháng này, '
                          f'vượt mức ngân sách {float(b.amount):,.0f} VND.')
                    en = (f'You have spent {spent:,.0f} VND on "{EN.get(cat_name, cat_name)}" this month, '
                          f'over your budget of {float(b.amount):,.0f} VND.')
                    html_content, text_content = _bilingual_body(user.username, vi, en)

                    # Gửi mail nếu hôm nay chưa có bản app nào gửi
                    _send_once(key, subject, user.email, html_content, text_content)
            except Exception as e:
                current_app.logger.error(f"Lỗi xử lý ngân sách cho user {user.id}: {e}")
                continue
