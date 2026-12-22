import csv
import io
import re
from collections import Counter
from datetime import datetime

from flask import Blueprint, jsonify, request, send_file
from flask_login import current_user, login_required
from sqlalchemy.orm import joinedload

from app import db
from app.forms import EXPENSE_CATEGORIES, INCOME_CATEGORIES, TransactionForm
from app.i18n import t
from app.models import Transaction, Wallet
from app.utils import form_errors, iso_date, json_body, json_form, own_or_404, parse_vnd_amount

bp = Blueprint('transactions', __name__, url_prefix='/api/transactions')

PER_PAGE = 20
MAX_AMOUNT = 10_000_000_000

COLUMN_MAP = {
    'ngày': 'date', 'ngay': 'date', 'date': 'date',
    'mô tả': 'description', 'mo ta': 'description', 'description': 'description',
    'số tiền': 'amount', 'so tien': 'amount', 'amount': 'amount',
    'danh mục': 'category', 'danh muc': 'category', 'category': 'category',
    'loại': 'type', 'loai': 'type', 'type': 'type',
}
COLUMN_LABELS = {'date': 'Ngày', 'description': 'Mô tả', 'amount': 'Số tiền', 'category': 'Danh mục', 'type': 'Loại'}
CATEGORY_MAP = {
    'ăn uống': 'food', 'an uong': 'food', 'food': 'food',
    'di chuyển': 'transport', 'di chuyen': 'transport', 'transport': 'transport',
    'học tập': 'education', 'hoc tap': 'education', 'education': 'education',
    'giải trí': 'entertainment', 'giai tri': 'entertainment', 'entertainment': 'entertainment',
    'mua sắm': 'shopping', 'mua sam': 'shopping', 'shopping': 'shopping',
    'hóa đơn': 'bills', 'hoa don': 'bills', 'bills': 'bills',
    'lương': 'salary', 'luong': 'salary', 'salary': 'salary',
    'khác': 'other', 'khac': 'other', 'other': 'other',
}
TYPE_MAP = {
    'chi tiêu': 'expense', 'chi tieu': 'expense', 'chi': 'expense', 'expense': 'expense',
    'thu nhập': 'income', 'thu nhap': 'income', 'thu': 'income', 'income': 'income',
}


def transaction_json(t):
    return {
        'id': t.id,
        'date': iso_date(t.date),
        'description': t.description,
        'amount': float(t.amount),
        'category': t.category,
        'type': t.type,
        'wallet': {'id': t.wallet.id, 'name': t.wallet.name} if t.wallet else None,
    }


@bp.route('')
@login_required
def list_transactions():
    page = Transaction.query.filter_by(user_id=current_user.id) \
        .options(joinedload(Transaction.wallet)) \
        .order_by(Transaction.date.desc(), Transaction.id.desc()) \
        .paginate(page=request.args.get('page', 1, type=int), per_page=PER_PAGE, error_out=False)
    return jsonify(items=[transaction_json(t) for t in page.items], page=page.page, pages=page.pages, total=page.total)


@bp.route('/<int:id>')
@login_required
def get_transaction(id):
    return jsonify(transaction_json(own_or_404(Transaction, id)))


@bp.route('', methods=['POST'])
@bp.route('/<int:id>', methods=['PUT'])
@login_required
def save_transaction(id=None):
    trans = own_or_404(Transaction, id) if id else Transaction(user_id=current_user.id)
    form = json_form(TransactionForm)
    # Chỉ nhận ví của chính user; giữ được ví hiện tại của giao dịch kể cả khi ví đó đã ẩn.
    wallet_ids = {w.id for w in Wallet.query.filter_by(user_id=current_user.id, is_active=True)}
    form.wallet_id.choices = [(i, '') for i in {0, trans.wallet_id or 0} | wallet_ids]
    if not form.validate():
        return form_errors(form)
    trans.date = form.date.data
    trans.description = form.description.data
    trans.amount = form.amount.data
    trans.category = form.category.data
    trans.type = form.type.data
    trans.wallet_id = form.wallet_id.data or None
    db.session.add(trans)
    db.session.commit()
    return jsonify(message=t('Đã cập nhật giao dịch.' if id else 'Đã thêm giao dịch.'))


@bp.route('/<int:id>', methods=['DELETE'])
@login_required
def delete_transaction(id):
    db.session.delete(own_or_404(Transaction, id))
    db.session.commit()
    return jsonify(message=t('Đã xóa giao dịch.'))


@bp.route('/assign-wallet', methods=['POST'])
@login_required
def assign_wallet():
    """Gán mọi giao dịch chưa có ví vào một ví đang hoạt động."""
    wallet_id = json_body().get('wallet_id')
    if type(wallet_id) is not int:
        return jsonify(error=t('Vui lòng chọn ví.')), 400
    wallet = own_or_404(Wallet, wallet_id)
    if not wallet.is_active:
        return jsonify(error=t('Ví này đang bị ẩn.')), 400
    count = Transaction.query.filter_by(user_id=current_user.id, wallet_id=None).update({'wallet_id': wallet.id})
    db.session.commit()
    return jsonify(message=t('Đã gán {count} giao dịch vào ví "{name}".', count=count, name=wallet.name))


@bp.route('/template')
@login_required
def download_template():
    # ="YYYY-MM-DD" ép Excel giữ cột ngày ở dạng văn bản; \ufeff để Excel nhận đúng UTF-8.
    rows = [
        [t(label) for label in COLUMN_LABELS.values()],
        ['="2024-05-20"', t('Ăn sáng'), '50000', t('Ăn uống'), t('Chi tiêu')],
        ['="2024-05-21"', t('Lương tháng 5'), '15000000', t('Lương'), t('Thu nhập')],
    ]
    content = '\ufeff' + ''.join(','.join(row) + '\r\n' for row in rows)
    return send_file(io.BytesIO(content.encode('utf-8')), mimetype='text/csv',
                     as_attachment=True, download_name=t('template_giao_dich.csv'))


def decode_csv(raw):
    if raw.startswith((b'\xff\xfe', b'\xfe\xff')):
        return raw.decode('utf-16', errors='replace')
    for encoding in ('utf-8-sig', 'cp1258'):  # cp1258: tiếng Việt kiểu cũ
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            pass
    return raw.decode('latin-1')


def row_key(date, description, amount, category, type_):
    return iso_date(date), description, float(amount), category, type_


def existing_keys(start, end):
    rows = db.session.query(Transaction.date, Transaction.description, Transaction.amount,
                            Transaction.category, Transaction.type).filter(
        Transaction.user_id == current_user.id,
        db.func.date(Transaction.date) >= start, db.func.date(Transaction.date) <= end)
    return Counter(row_key(*r) for r in rows)


def parse_row(row):
    """Chuyển một dòng CSV thành dữ liệu giao dịch; ValueError nếu dòng không hợp lệ."""
    values = {k: (row.get(k) or '').strip() for k in COLUMN_LABELS}
    match = re.search(r'\d{4}-\d{2}-\d{2}', values['date'])
    if not match:
        raise ValueError(t('ngày phải có dạng YYYY-MM-DD'))
    try:
        date = datetime.strptime(match.group(), '%Y-%m-%d').date()
    except ValueError:
        raise ValueError(t('ngày không tồn tại'))

    amount = abs(parse_vnd_amount(values['amount']) or 0)
    if not 0 < amount <= MAX_AMOUNT:
        raise ValueError(t('số tiền không hợp lệ'))
    if not 0 < len(values['description']) <= 200:
        raise ValueError(t('mô tả trống hoặc dài quá 200 ký tự'))

    type_ = TYPE_MAP.get(values['type'].lower())
    if not type_:
        raise ValueError(t('loại phải là "Chi tiêu" hoặc "Thu nhập"'))
    category = CATEGORY_MAP.get(values['category'].lower(), 'other')
    if category not in (INCOME_CATEGORIES if type_ == 'income' else EXPENSE_CATEGORIES):
        raise ValueError(t('danh mục không khớp với loại giao dịch'))
    return {'date': date, 'description': values['description'], 'amount': amount, 'category': category, 'type': type_}


@bp.route('/import', methods=['POST'])
@login_required
def import_csv():
    file = request.files.get('csv_file')
    if not file or not file.filename:
        return jsonify(error=t('Chưa có file nào được tải lên.')), 400
    text = decode_csv(file.read()).replace('\x00', '')

    header = text.split('\n', 1)[0]
    delimiter = max(',;\t', key=header.count)
    reader = csv.DictReader(io.StringIO(text, newline=''), delimiter=delimiter)
    names = [(f or '').strip().lower() for f in reader.fieldnames or []]
    reader.fieldnames = [COLUMN_MAP.get(n, n) for n in names]
    missing = [t(label) for key, label in COLUMN_LABELS.items() if key not in reader.fieldnames]
    if missing:
        return jsonify(error=t('File CSV thiếu cột: {columns}. Hãy tải file mẫu để xem cấu trúc.', columns=', '.join(missing))), 400

    wallet = Wallet.query.filter_by(user_id=current_user.id, is_active=True).order_by(Wallet.id).first()
    parsed, skipped = [], []
    try:
        for row in reader:
            try:
                parsed.append(parse_row(row))
            except ValueError as e:
                skipped.append(t('Dòng {line}: {reason}', line=reader.line_num, reason=e))
    except csv.Error:
        return jsonify(error=t('Không đọc được file CSV. Hãy kiểm tra lại định dạng.')), 400

    # Đếm theo số lần xuất hiện: hai ly cà phê giống nhau trong một file là hợp lệ,
    # còn nhập lại đúng file đó thì mọi dòng đều đã có.
    rows, duplicates = [], 0
    if parsed:
        dates = [values['date'] for values in parsed]
        existing = existing_keys(min(dates), max(dates))
        for values in parsed:
            key = row_key(values['date'], values['description'], values['amount'], values['category'], values['type'])
            if existing[key]:
                existing[key] -= 1
                duplicates += 1
            else:
                rows.append({'user_id': current_user.id, 'wallet_id': wallet.id if wallet else None, **values})

    if rows:
        db.session.execute(db.insert(Transaction), rows)
        db.session.commit()  # một lần duy nhất: hoặc vào hết, hoặc không dòng nào
    return jsonify(imported=len(rows), skipped=len(skipped), duplicates=duplicates, errors=skipped[:10], wallet=wallet.name if wallet else None)
