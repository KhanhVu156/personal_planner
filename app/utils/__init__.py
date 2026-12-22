import re
import threading
import time
from decimal import Decimal

from flask import abort, current_app, jsonify, request
from flask_login import current_user
from werkzeug.datastructures import MultiDict

from app.i18n import t


def parse_vnd_amount(value):
    """Đọc số tiền: "10.000.000", "40,000", "50000.00" hoặc số. Trả về None nếu không hiểu được."""
    if value is None or isinstance(value, (int, float, Decimal)):
        return value
    text = re.sub(r'\s|₫|đ|vnđ|vnd', '', str(value).lower())
    # Dấu phân cách theo sau bởi đúng 3 chữ số là hàng nghìn; 1-2 chữ số cuối là phần thập phân.
    match = re.fullmatch(r'(-?(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?:,\d{3})+))(?:[.,](\d{1,2}))?', text)
    if not match:
        return None
    whole = re.sub(r'[.,]', '', match[1])
    return Decimal(f'{whole}.{match[2] or 0}')


def json_body():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def json_form(form_class, **kwargs):
    """Dựng WTForm từ body JSON. Ép về chuỗi vì WTForms coi số 0 là 'chưa nhập'."""
    data = {k: str(v).lower() if isinstance(v, bool) else str(v) for k, v in json_body().items() if v is not None}
    return form_class(formdata=MultiDict(data), **kwargs)


def form_errors(form):
    return jsonify(error=t('Vui lòng kiểm tra lại thông tin.'), errors={k: t(v[0]) for k, v in form.errors.items()}), 400


def own_or_404(model, id):
    return model.query.filter_by(id=id, user_id=current_user.id).first_or_404('Không tìm thấy dữ liệu.')


def iso_date(value):
    """SQLite trả date/datetime, Turso có thể trả chuỗi: cả hai đều bắt đầu bằng YYYY-MM-DD."""
    return str(value)[:10]


def client_ip():
    """None nếu không xác định được, để không gộp nhầm mọi người vào chung một IP của proxy."""
    header = current_app.config['CLIENT_IP_HEADER']
    return request.headers.get(header) if header else request.remote_addr


_rate_lock = threading.Lock()


def rate_limit(action, who, limit, minutes, store=None):
    """Trả 429 khi `who` gọi `action` quá `limit` lần trong mỗi khung `minutes` phút.

    `store` mặc định là cache chung, nên có Redis thì mọi bản app cùng đếm một số.
    """
    from app import cache  # tránh import vòng: app -> models/forms -> utils
    if not who:
        return
    window = minutes * 60
    key = f'rate:{action}:{who}:{int(time.time() // window)}'
    try:
        store = store or cache.cache
        redis = getattr(store, '_write_client', None)
        if redis:
            count = redis.pipeline().incr(key).expire(key, window).execute()[0]
        else:
            with _rate_lock:
                count = (store.get(key) or 0) + 1
                store.set(key, count, timeout=window)
    except Exception as e:  # Redis chết thì vẫn phải cho người dùng đăng nhập
        current_app.logger.error(f'[RateLimit] Không đếm được: {e}')
        return
    if count > limit:
        abort(429, t('Bạn thao tác quá nhiều lần. Vui lòng thử lại sau {minutes} phút.', minutes=minutes))
