import calendar
from collections import defaultdict
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from flask import Blueprint, jsonify, request
from flask_login import current_user, login_required
from sqlalchemy import func

from app import db
from app.i18n import is_english, t
from app.models import Budget, Task, Transaction
from app.routes.tasks import task_json
from app.routes.wallet import wallets_with_balance
from app.scheduler import CATEGORY_MAP
from app.services.financial_planner import FinancialPlanner
from app.utils import iso_date, json_body

bp = Blueprint('api', __name__, url_prefix='/api')
VN_TZ = ZoneInfo('Asia/Ho_Chi_Minh')
HISTORY_DAYS = 28  # đúng 4 tuần, nên mỗi thứ trong tuần xuất hiện 4 lần
SHOWN_DAYS = 14


def format_vnd(amount):
    text = f'{amount:,.0f}'
    return f'{text} ₫' if is_english() else text.replace(',', '.') + ' đ'


def sum_by(column, user_id, *filters):
    rows = db.session.query(column, func.sum(Transaction.amount)) \
        .filter(Transaction.user_id == user_id, *filters).group_by(column).all()
    return {key: float(total) for key, total in rows}


def between(start, end):
    # func.date(): Turso trả cột date dạng chuỗi nên phải ép kiểu trước khi so sánh
    return func.date(Transaction.date) >= start, func.date(Transaction.date) <= end


def forecast_spending(daily, base, days=7):
    """
    Dự báo chi tiêu theo thói quen từng thứ trong tuần (weekday moving average).
    daily: {date: tổng chi trong ngày}. Ngày không chi tiêu tính là 0, kể từ ngày đầu có dữ liệu.
    """
    if not daily:
        return [0.0] * days
    first = min(daily)
    observed = [first + timedelta(days=i) for i in range((base - first).days + 1)]
    average = sum(daily.values()) / len(observed)
    result = []
    for i in range(1, days + 1):
        same_weekday = [daily.get(d, 0.0) for d in observed if d.weekday() == (base + timedelta(days=i)).weekday()]
        result.append(sum(same_weekday) / len(same_weekday) if same_weekday else average)
    return result


@bp.route('/dashboard-stats')
@login_required
def get_dashboard_stats():
    user_id = current_user.id
    today = datetime.now(VN_TZ).date()
    month, year = request.args.get('month', type=int), request.args.get('year', type=int)
    if month is None or year is None:
        # Mặc định: tháng này, hoặc tháng gần nhất có giao dịch nếu tháng này chưa có gì
        latest = db.session.query(func.max(Transaction.date)).filter(
            Transaction.user_id == user_id, func.date(Transaction.date) <= today).scalar()
        shown = date.fromisoformat(iso_date(latest)) if latest else today
        month, year = shown.month, shown.year
    if not (1 <= month <= 12 and 2000 <= year <= 2100):
        return jsonify(error=t('Tháng hoặc năm không hợp lệ.')), 400

    days_in_month = calendar.monthrange(year, month)[1]
    start, end = date(year, month, 1), date(year, month, days_in_month)
    is_current = (today.year, today.month) == (year, month)
    base = today if is_current else end
    days_elapsed = base.day

    totals = sum_by(Transaction.type, user_id)
    month_totals = sum_by(Transaction.type, user_id, *between(start, end))
    expenses = month_totals.get('expense', 0.0)
    spent = sum_by(Transaction.category, user_id, Transaction.type == 'expense', *between(start, end))
    budgets = {b.category: float(b.amount) for b in Budget.query.filter_by(user_id=user_id, month=month, year=year)}

    insights = []
    if spent:
        top = max(spent, key=spent.get)
        insights.append(t('{category} là khoản chi lớn nhất: {amount}, chiếm {percent}% tổng chi.',
                          category=t(CATEGORY_MAP.get(top, top)), amount=format_vnd(spent[top]),
                          percent=round(spent[top] / expenses * 100)))
    # Tháng hiện tại chưa kết thúc nên chỉ so với cùng số ngày của tháng trước
    prev_end = start - timedelta(days=1)
    prev_start = prev_end.replace(day=1)
    if is_current:
        prev_end = min(prev_end, prev_start + timedelta(days=days_elapsed - 1))
    previous = sum_by(Transaction.type, user_id, *between(prev_start, prev_end)).get('expense', 0.0)
    change = (expenses - previous) / previous * 100 if previous else None
    if change is not None and round(change):
        if is_current:
            text = 'Chi tiêu tăng {percent}% so với cùng kỳ tháng trước.' if change > 0 else 'Chi tiêu giảm {percent}% so với cùng kỳ tháng trước.'
        else:
            text = 'Chi tiêu tăng {percent}% so với tháng trước.' if change > 0 else 'Chi tiêu giảm {percent}% so với tháng trước.'
        insights.append(t(text, percent=round(abs(change))))
    over = [t(CATEGORY_MAP.get(c, c)) for c, limit in budgets.items() if spent.get(c, 0) > limit]
    if over:
        insights.append(t('Vượt ngân sách: {categories}.', categories=', '.join(over)))

    history_start = base - timedelta(days=HISTORY_DAYS - 1)
    daily = defaultdict(float)
    for day, total in sum_by(Transaction.date, user_id, Transaction.type == 'expense', *between(history_start, base)).items():
        daily[date.fromisoformat(iso_date(day))] += total
    shown_days = [base - timedelta(days=i) for i in reversed(range(SHOWN_DAYS))]
    forecast = forecast_spending(daily, base)

    wallets = wallets_with_balance(user_id)
    unassigned = db.session.query(func.count(), func.sum(
        db.case((Transaction.type == 'income', Transaction.amount), else_=-Transaction.amount)
    )).filter(Transaction.user_id == user_id, Transaction.wallet_id.is_(None)).one()
    upcoming = Task.query.filter_by(user_id=user_id).filter(Task.status != 'done') \
        .order_by(Task.deadline, Task.id).limit(5).all()
    daily_avg = expenses / days_elapsed

    return jsonify({
        'month': month,
        'year': year,
        'is_current': is_current,
        'income': month_totals.get('income', 0.0),
        'expenses': expenses,
        'balance': totals.get('income', 0.0) - totals.get('expense', 0.0),
        'total_assets': sum(w['balance'] for w in wallets),
        'wallets': wallets,
        'unassigned': {'count': unassigned[0], 'net': float(unassigned[1] or 0)},
        'budgets': budgets,
        'cat_expenses': spent,
        'insights': insights,
        'burn_rate': {'daily_avg': daily_avg, 'projected': daily_avg * days_in_month},
        'history': [{'date': d.isoformat(), 'amount': daily.get(d, 0.0)} for d in shown_days],
        'forecast': [{'date': (base + timedelta(days=i)).isoformat(), 'amount': amount}
                     for i, amount in enumerate(forecast, 1)],
        'tasks': [task_json(t) for t in upcoming],
    })


@bp.route('/financial-plan', methods=['POST'])
@login_required
def financial_plan():
    data = json_body()
    try:
        income = float(data.get('monthly_income'))
    except (TypeError, ValueError):
        income = 0
    if not 0 < income <= 1_000_000_000_000:  # điều kiện này cũng loại NaN
        return jsonify(error=t('Thu nhập không hợp lệ (phải lớn hơn 0).')), 400
    savings = data.get('category_savings')
    planner = FinancialPlanner(current_user.id, db.session)
    return jsonify(planner.suggest_budgets(
        monthly_income=income,
        category_savings=savings if isinstance(savings, dict) else None,
        region='global' if data.get('region') == 'global' else 'vn',
    ))
