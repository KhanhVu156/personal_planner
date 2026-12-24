"""Chạy: python -m pytest tests"""
import ast
import io
import os
import re
import threading
from datetime import date, datetime, timedelta
from decimal import Decimal
from pathlib import Path

import pytest

os.environ['RUN_SCHEDULER'] = 'false'

import app as app_module
from app import create_app, db
from app.i18n import EN
from app.models import User, Wallet
from app.routes.api import forecast_spending
from app.utils import parse_vnd_amount
from config import Config


@pytest.fixture
def app(tmp_path):
    class TestConfig(Config):
        TESTING = True
        PROPAGATE_EXCEPTIONS = False
        WTF_CSRF_ENABLED = False
        SQLALCHEMY_DATABASE_URI = f'sqlite:///{tmp_path}/test.db'

    app = create_app(TestConfig)
    # Không giữ app context khi chạy test: flask.g (user đang đăng nhập) sẽ bị dùng chung giữa các request
    with app.app_context():
        db.create_all()
    return app


def signup(app, name):
    client = app.test_client()
    email = f'{name}@example.com'
    body = {'username': name, 'email': email, 'password': 'secret1', 'confirm': 'secret1'}
    assert client.post('/api/register', json=body).status_code == 201
    assert client.post('/api/login', json={'email': email, 'password': 'secret1'}).status_code == 200
    return client


@pytest.fixture
def client(app):
    return signup(app, 'alice')


TX = {'date': '2026-12-01', 'wallet_id': 0, 'description': 'Ăn trưa', 'amount': 50000, 'category': 'food', 'type': 'expense'}


@pytest.mark.parametrize('text, expected', [
    ('10.000.000', 10_000_000), ('40,000', 40_000), ('50000.00', 50_000), ('50000.0', 50_000), ('1.234,56', Decimal('1234.56')),
    ('50000', 50_000), ('50.000 đ', 50_000), ('-50.000', -50_000), (Decimal('50000.00'), 50_000), (0, 0),
    ('abc', None), ('1.23.4', None), ('', None), ('nan', None), (None, None),
])
def test_parse_amount(text, expected):
    assert parse_vnd_amount(text) == expected


def test_edit_without_change_keeps_amounts(client):
    client.post('/api/transactions', json=TX)
    item = client.get('/api/transactions/1').json
    assert client.put('/api/transactions/1', json={**item, 'wallet_id': 0}).status_code == 200
    assert client.get('/api/transactions/1').json['amount'] == 50000

    client.post('/api/wallets', json={'name': 'Tiền mặt', 'wallet_type': 'cash', 'initial_balance': 1000000})
    wallet = client.get('/api/wallets').json['items'][0]
    assert client.put('/api/wallets/1', json=wallet).status_code == 200
    assert client.get('/api/wallets').json['items'][0]['initial_balance'] == 1000000


def test_transaction_validation(client):
    errors = client.post('/api/transactions', json={**TX, 'amount': 5, 'description': '', 'category': 'salary'}).json['errors']
    assert set(errors) == {'amount', 'description', 'category'}
    assert 'wallet_id' in client.post('/api/transactions', json={**TX, 'wallet_id': 99}).json['errors']


def test_data_is_private_to_owner(app, client):
    client.post('/api/transactions', json=TX)
    client.post('/api/tasks', json={'title': 'a', 'deadline': '2026-12-01', 'status': 'pending', 'progress': 0, 'milestone': 0})
    client.post('/api/wallets', json={'name': 'a', 'wallet_type': 'cash'})
    client.post('/api/budgets', json={'category': 'food', 'month': 12, 'year': 2026, 'amount': 50000})
    bob = signup(app, 'bob')
    for path in ('transactions', 'tasks', 'wallets', 'budgets'):
        assert bob.delete(f'/api/{path}/1').status_code == 404
        assert bob.get(f'/api/{path}').json['items'] == []
        assert len(client.get(f'/api/{path}').json['items']) == 1
    assert bob.put('/api/transactions/1', json=TX).status_code == 404
    assert bob.post('/api/wallets/1/hide').status_code == 404
    assert 'wallet_id' in bob.post('/api/transactions', json={**TX, 'wallet_id': 1}).json['errors']
    assert app.test_client().get('/api/transactions').status_code == 401


def test_hidden_wallet(client):
    client.post('/api/wallets', json={'name': 'Momo', 'wallet_type': 'ewallet', 'initial_balance': ''})
    client.post('/api/transactions', json={**TX, 'wallet_id': 1})
    assert client.post('/api/wallets/1/hide').status_code == 200
    # Giao dịch cũ vẫn sửa được mà không mất ví; giao dịch mới thì không dùng được ví ẩn
    assert client.put('/api/transactions/1', json={**TX, 'wallet_id': 1}).status_code == 200
    assert client.post('/api/transactions', json={**TX, 'wallet_id': 1}).status_code == 400
    assert 'Ví đã ẩn' in client.post('/api/wallets', json={'name': 'Momo', 'wallet_type': 'cash'}).json['errors']['name']
    assert client.post('/api/wallets/1/restore').status_code == 200
    assert client.get('/api/wallets').json['items'][0]['balance'] == -50000
    assert '1 giao dịch' in client.delete('/api/wallets/1').json['message']
    assert client.get('/api/transactions').json['total'] == 0


def test_budget_upsert(client):
    body = {'category': 'food', 'month': 12, 'year': 2026, 'amount': 3000000}
    client.post('/api/budgets', json=body)
    client.post('/api/budgets', json={**body, 'amount': 4000000})
    assert [b['amount'] for b in client.get('/api/budgets?month=12').json['items']] == [4000000]
    assert client.get('/api/budgets?year=2025').json['items'] == []


def test_tasks_sorted_by_matrix_with_done_last(client):
    for title, deadline, status, milestone in (('xong', '2026-12-01', 'done', 1), ('thường', '2026-12-02', 'pending', 0),
                                               ('quan trọng sau', '2026-12-09', 'pending', 1), ('quan trọng trước', '2026-12-03', 'pending', 1)):
        client.post('/api/tasks', json={'title': title, 'deadline': deadline, 'status': status, 'progress': 0, 'milestone': milestone})
    assert [i['title'] for i in client.get('/api/tasks').json['items']] == ['quan trọng trước', 'quan trọng sau', 'thường', 'xong']


def test_task_status_matches_progress(client):
    body = {'title': 'a', 'deadline': '2026-12-01', 'status': 'done', 'progress': 0, 'milestone': 1}
    assert client.post('/api/tasks', json=body).status_code == 200
    assert client.get('/api/tasks/1').json['progress'] == 100
    for progress, status in ((40, 'in_progress'), (0, 'pending'), (100, 'done')):
        assert client.post('/api/tasks/1/progress', json={'progress': progress}).json['status'] == status
    for bad in (101, -1, '5', None, True):
        assert client.post('/api/tasks/1/progress', json={'progress': bad}).status_code == 400


def upload(client, text):
    data = {'csv_file': (io.BytesIO(text if isinstance(text, bytes) else text.encode()), 'a.csv')}
    return client.post('/api/transactions/import', data=data, content_type='multipart/form-data')


def test_csv_import(client):
    result = upload(client, 'Ngày;Mô tả;Số tiền;Danh mục;Loại\n'
                            '2026-01-01;Phở, trà đá;50000.00;Ăn uống;Chi tiêu\n'
                            '2026-01-02;b;0;food;expense\n'
                            '2026-01-03;c;50000;Lương;Chi tiêu\n'
                            '2026-02-30;d;50000;food;expense\n'
                            '2026-01-05;e;1.500.000;Lương;Thu nhập\n').json
    assert (result['imported'], result['skipped']) == (2, 3)
    assert result['errors'][0].startswith('Dòng 3')
    assert [t['amount'] for t in client.get('/api/transactions').json['items']] == [1500000, 50000]
    assert upload(client, 'a,b\n1,2\n').status_code == 400
    assert upload(client, '').status_code == 400


def test_csv_template_can_be_imported(client):
    assert upload(client, client.get('/api/transactions/template').data).json['imported'] == 2


def test_forecast_averages_per_day_not_per_transaction():
    base = date(2026, 12, 20)
    daily = {base - timedelta(days=i): 0.0 for i in range(28)}
    daily[base - timedelta(days=6)] = 300000.0  # cùng thứ với ngày mai, 1 trong 4 tuần
    assert forecast_spending(daily, base) == [75000.0] + [0.0] * 6
    assert forecast_spending({}, base) == [0.0] * 7
    assert forecast_spending({base: 70000.0}, base) == [70000.0] * 7


def test_dashboard(client):
    today = datetime.now().date()
    for _ in range(3):
        client.post('/api/transactions', json={**TX, 'date': today.isoformat(), 'amount': 100000})
    client.post('/api/budgets', json={'category': 'food', 'month': today.month, 'year': max(today.year, 2020), 'amount': 200000})
    data = client.get('/api/dashboard-stats').json
    assert data['expenses'] == 300000 and data['cat_expenses'] == {'food': 300000}
    assert data['history'][-1] == {'date': today.isoformat(), 'amount': 300000}
    assert len(data['history']) == 14 and len(data['forecast']) == 7
    assert 'Vượt ngân sách: Ăn uống.' in data['insights']
    for query in ('month=13&year=2026', 'month=0&year=2026', 'month=1&year=99999'):
        assert client.get(f'/api/dashboard-stats?{query}').status_code == 400


def test_dashboard_defaults_to_latest_month_with_data(client):
    client.post('/api/transactions', json={**TX, 'date': '2024-02-10'})
    data = client.get('/api/dashboard-stats').json
    assert (data['month'], data['year'], data['expenses']) == (2, 2024, 50000)


def test_financial_plan(client):
    plan = client.post('/api/financial-plan', json={'monthly_income': 15000000, 'category_savings': {'food': 10}}).json
    assert sum(plan['budgets'].values()) + plan['savings'] == 15000000
    for bad in (0, -1, 'abc', None, 'nan'):
        assert client.post('/api/financial-plan', json={'monthly_income': bad}).status_code == 400


def test_reset_link_works_once_and_email_is_not_revealed(app, client, monkeypatch):
    sent = []
    monkeypatch.setattr('app.routes.auth.send_email', lambda *args: sent.append(args) or True)
    anonymous = app.test_client()
    replies = [anonymous.post('/api/forgot-password', json={'email': e}).json for e in ('alice@example.com', 'no@example.com')]
    assert replies[0] == replies[1] and len(sent) == 1
    token = sent[0][3].split('/reset-password/')[1].split()[0]
    body = {'password': 'newpass1', 'confirm': 'newpass1'}
    assert anonymous.post(f'/api/reset-password/{token}', json=body).status_code == 200
    assert anonymous.post(f'/api/reset-password/{token}', json=body).status_code == 400
    assert anonymous.post('/api/reset-password/rubbish', json=body).status_code == 400


def test_each_demo_is_private_and_has_sample_data(app):
    first, second = app.test_client(), app.test_client()
    assert first.post('/api/demo').json['user']['is_demo']
    second.post('/api/demo')
    data = first.get('/api/dashboard-stats').json
    assert data['expenses'] > 0 and data['budgets'] and data['tasks'] and data['unassigned']['count'] == 0
    assert all(w['balance'] > 0 for w in data['wallets'])
    before = second.get('/api/transactions').json['total']
    first.delete(f"/api/transactions/{first.get('/api/transactions').json['items'][0]['id']}")
    assert second.get('/api/transactions').json['total'] == before
    body = {'old_password': 'x', 'new_password': 'hacked1', 'confirm': 'hacked1'}
    assert first.post('/api/change-password', json=body).status_code == 403


def test_expired_demo_is_deleted_and_its_session_cannot_enter_a_reused_id(app, client):
    client.post('/api/transactions', json=TX)
    old = app.test_client()
    old.post('/api/demo')
    with app.app_context():
        demo = User.query.filter(User.email.endswith('@demo.invalid')).one()
        old_id = demo.id
        demo.created_at -= timedelta(hours=25)
        db.session.commit()
    app.test_client().post('/api/demo')
    with app.app_context():
        assert User.query.filter(User.email.endswith('@demo.invalid')).one().id == old_id  # SQLite cấp lại id
        assert Wallet.query.count() == 3
    assert old.get('/api/me').json['user'] is None
    assert client.get('/api/transactions').json['total'] == 1


def test_old_shared_demo_cannot_log_in(app):
    with app.app_context():
        user = User(username='Demo User', email='demo@personalplanner.com')
        user.set_password('demo_password_123')
        db.session.add(user)
        db.session.commit()
    body = {'email': 'demo@personalplanner.com', 'password': 'demo_password_123'}
    assert app.test_client().post('/api/login', json=body).status_code == 400


def test_changing_password_signs_out_other_devices(app, client):
    other = app.test_client()
    other.post('/api/login', json={'email': 'alice@example.com', 'password': 'secret1', 'remember': True})
    body = {'old_password': 'secret1', 'new_password': 'secret2', 'confirm': 'secret2'}
    assert client.post('/api/change-password', json=body).status_code == 200
    assert client.get('/api/me').json['user'] and other.get('/api/me').json['user'] is None


def test_rate_limits(app, client, monkeypatch):
    def attempt(email, ip, password='wrong'):
        return app.test_client().post('/api/login', json={'email': email, 'password': password},
                                      environ_base={'REMOTE_ADDR': ip}).status_code
    assert [attempt('alice@example.com', '1.1.1.1') for _ in range(11)] == [400] * 10 + [429]
    assert attempt('alice@example.com', '2.2.2.2', 'secret1') == 200  # chủ tài khoản ở nơi khác không bị khóa
    monkeypatch.setattr('app.routes.auth.send_email', lambda *args: True)
    replies = [client.post('/api/forgot-password', json={'email': 'alice@example.com'}).status_code for _ in range(4)]
    assert replies == [200, 200, 200, 429]
    assert [client.post('/api/demo').status_code for _ in range(31)][-1] == 429


def test_rate_limit_uses_proxy_header_and_survives_cache_failure(app, monkeypatch):
    app.config['CLIENT_IP_HEADER'] = 'CF-Connecting-IP'
    anonymous = app.test_client()
    for ip in ('1.1.1.1', '2.2.2.2'):
        for _ in range(30):
            assert anonymous.post('/api/demo', headers={'CF-Connecting-IP': ip}).status_code == 200
    assert anonymous.post('/api/demo', headers={'CF-Connecting-IP': '1.1.1.1'}).status_code == 429

    def broken(*args, **kwargs):
        raise ConnectionError
    monkeypatch.setattr(app.extensions['cache'][app_module.cache], 'get', broken)
    assert anonymous.post('/api/demo', headers={'CF-Connecting-IP': '1.1.1.1'}).status_code == 200


def test_assign_wallet_to_unassigned_transactions(app, client):
    client.post('/api/transactions', json=TX)
    client.post('/api/transactions', json={**TX, 'amount': 200000, 'type': 'income', 'category': 'other'})
    client.post('/api/wallets', json={'name': 'Momo', 'wallet_type': 'ewallet', 'initial_balance': 0})
    data = client.get('/api/dashboard-stats').json
    assert data['unassigned'] == {'count': 2, 'net': 150000} and data['total_assets'] == 0
    assert signup(app, 'bob').post('/api/transactions/assign-wallet', json={'wallet_id': 1}).status_code == 404
    assert client.post('/api/transactions/assign-wallet', json={}).status_code == 400
    assert client.post('/api/transactions/assign-wallet', json={'wallet_id': 1}).status_code == 200
    data = client.get('/api/dashboard-stats').json
    assert data['unassigned']['count'] == 0 and data['total_assets'] == 150000


def test_csv_skips_rows_already_imported(client):
    text = 'date,description,amount,category,type\n' + '2026-01-01,Cà phê,30000,food,expense\n' * 2
    first, again = upload(client, text).json, upload(client, text).json
    assert (first['imported'], first['duplicates']) == (2, 0)
    assert (again['imported'], again['duplicates']) == (0, 2)
    more = upload(client, text + '2026-01-01,Cà phê,30000,food,expense\n').json
    assert (more['imported'], more['duplicates']) == (1, 2)


def test_remember_cookie(app, client):
    def login(remember):
        c = app.test_client()
        c.post('/api/login', json={'email': 'alice@example.com', 'password': 'secret1', 'remember': remember})
        return c.get_cookie('remember_token')
    assert login(True) and not login(False)


def test_csrf_is_enforced(app, client):
    app.config['WTF_CSRF_ENABLED'] = True
    assert client.post('/api/transactions', json=TX).status_code == 400
    token = client.get('/api/me').json['csrf_token']
    assert client.post('/api/transactions', json=TX, headers={'X-CSRFToken': token}).status_code == 200


def test_contact_mail_escapes_html(app, monkeypatch):
    from app.routes.main import send_contact_email_async
    sent = []
    monkeypatch.setattr('app.routes.main.send_email', lambda *args: sent.append(args))
    send_contact_email_async(app, 'A', 'a@example.com', '<img src=x onerror=alert(1)>')
    assert '<img' not in sent[0][2]


def test_scheduler_jobs_run_outside_a_request(app, client, monkeypatch):
    client.post('/api/tasks', json={'title': '<b>x', 'deadline': date.today().isoformat(), 'status': 'pending', 'progress': 0, 'milestone': 0})
    today = date.today()
    client.post('/api/transactions', json={**TX, 'date': today.isoformat()})
    client.post('/api/budgets', json={'category': 'food', 'month': today.month, 'year': today.year, 'amount': 1000})
    from app import scheduler
    monkeypatch.setattr(app_module.apscheduler, 'app', app, raising=False)
    sent, errors = [], []
    monkeypatch.setattr(scheduler, 'send_email', lambda *args: sent.append(args) or True)

    def run():
        try:
            scheduler.check_deadlines()
            scheduler.check_budgets()
        except Exception as e:
            errors.append(e)
    for _ in range(2):  # lần 2 không được gửi trùng
        thread = threading.Thread(target=run)
        thread.start()
        thread.join()
    assert errors == [] and len(sent) == 2
    assert '&lt;b&gt;x' in sent[0][2]


def test_api_flood_from_one_ip_is_rejected(app):
    app.config['API_REQUESTS_PER_MINUTE'] = 5
    anonymous = app.test_client()
    assert [anonymous.get('/api/me').status_code for _ in range(6)] == [200] * 5 + [429]
    assert anonymous.get('/api/me', environ_base={'REMOTE_ADDR': '9.9.9.9'}).status_code == 200


@pytest.mark.parametrize('attack', ["' OR '1'='1' --", "x'; DROP TABLE user; --", "1 UNION SELECT password_hash FROM user"])
def test_sql_injection_is_treated_as_plain_text(app, client, attack):
    anonymous = app.test_client()
    for body in ({'email': attack, 'password': attack}, {'email': 'alice@example.com', 'password': attack}):
        assert anonymous.post('/api/login', json=body).status_code == 400
    assert client.post('/api/transactions', json={**TX, 'description': attack}).status_code == 200
    assert client.post('/api/transactions', json={**TX, 'category': attack, 'type': attack}).status_code == 400
    items = client.get('/api/transactions', query_string={'page': attack}).json['items']
    assert [t['description'] for t in items] == [attack]
    client.get('/api/dashboard-stats', query_string={'month': attack, 'year': attack})
    client.get('/api/budgets', query_string={'month': attack, 'year': attack})
    assert client.put(f'/api/transactions/{attack}', json=TX).status_code in (404, 405)
    assert signup(app, 'bob').get('/api/transactions').json['total'] == 0
    assert client.get('/api/me').json['user']


def test_email_is_sent_once_even_if_jobs_overlap(app, monkeypatch):
    from app import scheduler
    sent, results = [], [False, True, True]
    monkeypatch.setattr(scheduler, 'send_email', lambda *email: sent.append(email) or results.pop(0))
    with app.app_context():
        for _ in range(3):
            scheduler._send_once('task:1:2026-12-23', 'Tiêu đề', 'a@example.com', 'html', 'text')
    assert len(sent) == 2  # lần đầu lỗi nên được gửi lại, sau đó thì thôi


def test_english_messages_and_csv_template(app):
    english = app.test_client()
    english.set_cookie('lang', 'en')
    reply = english.post('/api/register', json={'username': 'ab', 'email': 'x', 'password': '1', 'confirm': '2'}).json
    assert reply['error'] == 'Please check the details below.'
    assert reply['errors']['password'] == 'The password must be at least 6 characters.'
    english.post('/api/demo')
    data = english.get('/api/dashboard-stats').json
    assert {w['name'] for w in data['wallets']} == {'Cash', 'Bank', 'E-wallet'}
    assert '₫' in data['insights'][0] and 'is your largest expense' in data['insights'][0]
    template = english.get('/api/transactions/template').data
    assert template.decode('utf-8-sig').startswith('Date,Description,Amount,Category,Type')
    assert upload(english, template).json['imported'] == 2  # file mẫu tiếng Anh nhập lại được
    assert upload(english, 'Date,Amount\n').json['error'].startswith('The CSV file is missing columns: Description, Category')


def test_translations_are_complete():
    root = Path(app_module.__file__).parent
    texts = set()
    for path in root.rglob('*.py'):
        for call in ast.walk(ast.parse(path.read_text(encoding='utf-8'))):
            if isinstance(call, ast.Call) and getattr(call.func, 'id', '') == 't' and call.args:
                texts |= {n.value for n in ast.walk(call.args[0]) if isinstance(n, ast.Constant) and isinstance(n.value, str)}
    forms = ast.walk(ast.parse((root / 'forms.py').read_text(encoding='utf-8')))
    texts |= {n.value for n in forms if isinstance(n, ast.Constant) and isinstance(n.value, str) and re.search(r'[^\x00-\x7f].*\.$', n.value) and '\n' not in n.value and not n.value.startswith('Form ')}
    assert not texts - EN.keys()
    for vi, en in EN.items():
        assert set(re.findall(r'{\w+}', vi)) == set(re.findall(r'{\w+}', en)), vi

    source = root.parent / 'frontend' / 'src'
    known = set(re.findall(r"'([^'\n]*)': ", (source / 'en.js').read_text(encoding='utf-8')))
    for path in source.rglob('*.jsx'):
        used = re.findall(r"\bt\('([^'\n]*)'", path.read_text(encoding='utf-8'))
        assert not set(used) - known, path


def test_reminder_email_has_both_languages(app, monkeypatch):
    from app import scheduler
    sent = []
    monkeypatch.setattr(scheduler, 'send_email', lambda *email: sent.append(email) or True)
    monkeypatch.setattr(scheduler.apscheduler, 'app', app, raising=False)
    client = signup(app, 'alice')
    today = datetime.now(scheduler.VN_TZ).date()
    client.post('/api/tasks', json={'title': 'Báo cáo <b>', 'deadline': str(today - timedelta(days=2)), 'status': 'pending', 'progress': 0, 'milestone': 0})
    client.post('/api/budgets', json={'category': 'food', 'month': today.month, 'year': today.year, 'amount': 10000})
    client.post('/api/transactions', json={**TX, 'date': str(today)})
    scheduler.check_deadlines()
    scheduler.check_budgets()
    assert [e[0] for e in sent] == ['Công việc đã quá hạn / Task overdue', 'Vượt quá ngân sách / Over budget']
    assert 'Báo cáo &lt;b&gt;' in sent[0][2] and 'was due on' in sent[0][3] and '"Food"' in sent[1][3]
