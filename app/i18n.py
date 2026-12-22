"""Chữ tiếng Việt trong code chính là khóa; thiếu bản dịch thì test_translations_are_complete báo lỗi."""
from flask import has_request_context, request

EN = {
    # Tên danh mục, loại, cột: phải là tên mà phần nhập CSV hiểu được
    'Ăn uống': 'Food', 'Di chuyển': 'Transport', 'Học tập': 'Education', 'Giải trí': 'Entertainment',
    'Mua sắm': 'Shopping', 'Hóa đơn': 'Bills', 'Khác': 'Other', 'Lương': 'Salary',
    'Chi tiêu': 'Expense', 'Thu nhập': 'Income',
    'Ngày': 'Date', 'Mô tả': 'Description', 'Số tiền': 'Amount', 'Danh mục': 'Category', 'Loại': 'Type',

    # Lỗi chung
    'Vui lòng kiểm tra lại thông tin.': 'Please check the details below.',
    'Bạn thao tác quá nhiều lần. Vui lòng thử lại sau {minutes} phút.': 'Too many attempts. Please try again in {minutes} min.',
    'Vui lòng đăng nhập để tiếp tục.': 'Please log in to continue.',
    'Phiên làm việc đã hết hạn. Vui lòng tải lại trang.': 'Your session has expired. Please reload the page.',
    'Không tìm thấy dữ liệu.': 'Not found.',
    'File quá lớn (tối đa 5 MB).': 'The file is too large (5 MB maximum).',
    'Máy chủ gặp lỗi. Vui lòng thử lại sau.': 'Something went wrong on our side. Please try again later.',

    # Form
    'Vui lòng nhập trường này.': 'This field is required.',
    'Email không hợp lệ.': 'Enter a valid email address.',
    'Mật khẩu phải có ít nhất 6 ký tự.': 'The password must be at least 6 characters.',
    'Mật khẩu xác nhận không khớp.': 'The passwords do not match.',
    'Tên đăng nhập phải từ 3 đến 64 ký tự.': 'The username must be 3 to 64 characters.',
    'Email không được vượt quá 120 ký tự.': 'The email must be 120 characters or fewer.',
    'Tên đăng nhập đã tồn tại.': 'This username is taken.',
    'Email đã được sử dụng.': 'This email is already in use.',
    'Vui lòng nhập tên ví.': 'Enter a wallet name.',
    'Tên ví không được vượt quá 100 ký tự.': 'The wallet name must be 100 characters or fewer.',
    'Số dư không hợp lệ.': 'Enter a valid balance.',
    'Vui lòng chọn ngày giao dịch.': 'Choose a date.',
    'Vui lòng nhập mô tả cho giao dịch này.': 'Enter a description.',
    'Mô tả không được vượt quá 200 ký tự.': 'The description must be 200 characters or fewer.',
    'Vui lòng nhập số tiền giao dịch.': 'Enter an amount.',
    'Số tiền phải từ 1.000 đến 10.000.000.000 VNĐ.': 'The amount must be between 1,000 and 10,000,000,000 VND.',
    'Vui lòng chọn danh mục cho giao dịch.': 'Choose a category.',
    'Vui lòng chọn loại giao dịch.': 'Choose a type.',
    'Loại giao dịch không hợp lệ.': 'Choose a valid type.',
    'Thu nhập chỉ có thể là "Lương" hoặc "Khác".': 'Income can only be "Salary" or "Other".',
    'Danh mục "Lương" không áp dụng cho chi tiêu.': 'The "Salary" category cannot be used for expenses.',
    'Năm phải từ 2020 đến 2100.': 'The year must be between 2020 and 2100.',
    'Số tiền phải từ 1.000 đến 1.000.000.000.000 VNĐ.': 'The amount must be between 1,000 and 1,000,000,000,000 VND.',
    'Tiêu đề không được vượt quá 100 ký tự.': 'The title must be 100 characters or fewer.',
    'Tiến độ phải từ 0 đến 100.': 'Progress must be between 0 and 100.',

    # Tài khoản
    'Đăng ký thành công! Vui lòng đăng nhập.': 'Account created. Please log in.',
    'Email hoặc mật khẩu không chính xác.': 'Incorrect email or password.',
    'Bạn đã đăng xuất.': 'You have been logged out.',
    'Nếu email này có tài khoản, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu.': 'If this email has an account, you will receive instructions to reset your password.',
    'Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.': 'This password reset link is invalid or has expired.',
    'Mật khẩu đã được cập nhật. Bạn có thể đăng nhập ngay.': 'Your password has been updated. You can log in now.',
    'Không thể đổi mật khẩu của tài khoản dùng thử.': 'You cannot change the password of a demo account.',
    'Mật khẩu cũ không chính xác.': 'The current password is incorrect.',
    'Đổi mật khẩu thành công. Các thiết bị khác đã bị đăng xuất.': 'Password changed. Your other devices have been logged out.',

    # Email đặt lại mật khẩu
    'Yêu cầu đặt lại mật khẩu': 'Password reset request',
    'Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản <strong>Personal Planner</strong> dùng email này.': 'We received a request to reset the password of the <strong>Personal Planner</strong> account that uses this email.',
    'Đặt lại mật khẩu': 'Reset password',
    'Link có hiệu lực trong 1 giờ và chỉ dùng được một lần. Nếu nút không hoạt động, hãy mở đường dẫn sau:': 'The link is valid for 1 hour and works only once. If the button does not work, open this address:',
    'Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.': 'If you did not make this request, please ignore this email.',
    'Để đặt lại mật khẩu, vui lòng truy cập:': 'To reset your password, open:',

    # Liên hệ
    'Tối đa {limit} ký tự.': 'Use {limit} characters or fewer.',
    'Chức năng gửi mail chưa được cấu hình. Vui lòng liên hệ qua email hoặc hotline.': 'Sending messages is not set up. Please contact us by email or phone.',
    'Đã tiếp nhận tin nhắn. Tôi sẽ phản hồi sớm nhất có thể!': 'Message received. I will reply as soon as I can!',

    # Giao dịch
    'Đã cập nhật giao dịch.': 'Transaction updated.',
    'Đã thêm giao dịch.': 'Transaction added.',
    'Đã xóa giao dịch.': 'Transaction deleted.',
    'Vui lòng chọn ví.': 'Choose a wallet.',
    'Ví này đang bị ẩn.': 'This wallet is hidden.',
    'Đã gán {count} giao dịch vào ví "{name}".': 'Transactions moved to wallet "{name}": {count}.',
    'Ăn sáng': 'Breakfast',
    'Lương tháng 5': 'May salary',
    'template_giao_dich.csv': 'transactions_template.csv',
    'ngày phải có dạng YYYY-MM-DD': 'the date must look like YYYY-MM-DD',
    'ngày không tồn tại': 'the date does not exist',
    'số tiền không hợp lệ': 'the amount is not valid',
    'mô tả trống hoặc dài quá 200 ký tự': 'the description is empty or longer than 200 characters',
    'loại phải là "Chi tiêu" hoặc "Thu nhập"': 'the type must be "Expense" or "Income"',
    'danh mục không khớp với loại giao dịch': 'the category does not match the type',
    'Chưa có file nào được tải lên.': 'No file was uploaded.',
    'File CSV thiếu cột: {columns}. Hãy tải file mẫu để xem cấu trúc.': 'The CSV file is missing columns: {columns}. Download the template to see the structure.',
    'Dòng {line}: {reason}': 'Line {line}: {reason}',
    'Không đọc được file CSV. Hãy kiểm tra lại định dạng.': 'The CSV file could not be read. Please check its format.',

    # Ví, ngân sách, công việc
    'Tên ví này đã tồn tại.': 'You already have a wallet with this name.',
    'Tên ví này đã tồn tại (đang nằm trong Ví đã ẩn).': 'You already have a wallet with this name (it is hidden).',
    'Đã cập nhật thông tin ví.': 'Wallet updated.',
    'Đã thêm ví mới.': 'Wallet added.',
    'Đã khôi phục ví "{name}".': 'Wallet "{name}" restored.',
    'Đã ẩn ví "{name}".': 'Wallet "{name}" hidden.',
    'Đã xóa vĩnh viễn ví "{name}" và {count} giao dịch.': 'Wallet "{name}" permanently deleted, along with its transactions ({count}).',
    'Đã lưu ngân sách tháng {month}/{year}.': 'Budget for {month}/{year} saved.',
    'Đã xóa ngân sách.': 'Budget deleted.',
    'Đã cập nhật công việc.': 'Task updated.',
    'Đã thêm công việc mới.': 'Task added.',
    'Đã xóa công việc.': 'Task deleted.',
    'Tiến độ không hợp lệ.': 'Enter a valid progress value.',

    # Tổng quan
    'Tháng hoặc năm không hợp lệ.': 'Invalid month or year.',
    'Thu nhập không hợp lệ (phải lớn hơn 0).': 'Enter an income greater than 0.',
    '{category} là khoản chi lớn nhất: {amount}, chiếm {percent}% tổng chi.': '{category} is your largest expense: {amount}, {percent}% of all spending.',
    'Chi tiêu tăng {percent}% so với tháng trước.': 'Spending is up {percent}% on last month.',
    'Chi tiêu giảm {percent}% so với tháng trước.': 'Spending is down {percent}% on last month.',
    'Chi tiêu tăng {percent}% so với cùng kỳ tháng trước.': 'Spending is up {percent}% on the same days last month.',
    'Chi tiêu giảm {percent}% so với cùng kỳ tháng trước.': 'Spending is down {percent}% on the same days last month.',
    'Vượt ngân sách: {categories}.': 'Over budget: {categories}.',

    # Dữ liệu mẫu của tài khoản dùng thử
    'Dùng thử {key}': 'Demo {key}',
    'Tiền mặt': 'Cash', 'Ngân hàng': 'Bank', 'Ví điện tử': 'E-wallet',
    'Ăn trưa': 'Lunch', 'Đi chợ': 'Groceries', 'Đổ xăng': 'Petrol', 'Xem phim': 'Cinema', 'Mua sách': 'Books',
    'Mua quần áo': 'Clothes', 'Tiền điện nước': 'Electricity and water',
    'Nộp báo cáo': 'Submit the report', 'Mua quà sinh nhật': 'Buy a birthday present', 'Ôn thi chứng chỉ': 'Study for the certificate exam',
}


def is_english():
    return has_request_context() and request.cookies.get('lang') == 'en'


def t(text, **values):
    if is_english():
        text = EN.get(text, text)
    return text.format(**values) if values else text
