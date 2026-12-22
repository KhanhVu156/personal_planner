const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export default {
  // Khung trang
  'Tổng quan': 'Overview', 'Giao dịch': 'Transactions', 'Ví tiền': 'Wallets', 'Ngân sách': 'Budgets', 'Công việc': 'Tasks', 'Cá nhân': 'Profile',
  'Nền tối': 'Dark mode', 'Nền sáng': 'Light mode', 'Điều hướng chính': 'Main navigation', 'Đóng': 'Close',
  'Đăng xuất': 'Log out', 'Đăng nhập': 'Log in', 'Đăng ký': 'Sign up',
  'Bạn đang dùng thử với dữ liệu mẫu riêng. Tài khoản này tự xóa sau 24 giờ.': 'You are trying the app with your own sample data. This account is deleted after 24 hours.',
  'Tạo tài khoản riêng': 'Create your own account', 'Đang tải...': 'Loading...', 'Lỗi': 'Error', 'Hủy': 'Cancel', 'Thử lại': 'Try again',
  'Hướng dẫn sử dụng': 'User guide', 'Chính sách dữ liệu': 'Privacy policy', 'Liên hệ hỗ trợ': 'Contact support',
  'Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.': 'Could not reach the server. Check your connection and try again.',
  'Máy chủ gặp lỗi. Vui lòng thử lại sau.': 'Something went wrong on our side. Please try again later.',
  'Sửa': 'Edit', 'Xóa': 'Delete', 'Sửa {name}': 'Edit {name}', 'Xóa {name}': 'Delete {name}', 'Thao tác': 'Actions', 'Đang lưu...': 'Saving...',

  // Danh mục và nhãn
  'Ăn uống': 'Food', 'Di chuyển': 'Transport', 'Học tập': 'Education', 'Giải trí': 'Entertainment', 'Mua sắm': 'Shopping', 'Hóa đơn': 'Bills', 'Khác': 'Other', 'Lương': 'Salary',
  'Chi tiêu': 'Expense', 'Thu nhập': 'Income', 'Chi tiêu#tổng': 'Spending',
  'Tiền mặt': 'Cash', 'Ngân hàng': 'Bank', 'Ví điện tử': 'E-wallet', 'Thẻ tín dụng': 'Credit card',
  'Chờ xử lý': 'To do', 'Đang làm': 'In progress', 'Đã xong': 'Done',
  'Quá hạn': 'Overdue', 'Làm ngay': 'Do now', 'Lên lịch': 'Schedule', 'Nhanh gọn': 'Quick win', 'Bình thường': 'Normal',
  'Trễ {days} ngày': ({ days }) => `${plural(days, 'day')} late`, 'Hôm nay': 'Due today', 'Còn {days} ngày': ({ days }) => `${plural(days, 'day')} left`,
  'Ngày': 'Date', 'Mô tả': 'Description', 'Danh mục': 'Category', 'Ví': 'Wallet', 'Số tiền': 'Amount', 'Loại': 'Type', 'Tháng': 'Month', 'Năm': 'Year',

  // Tổng quan
  'Tổng quan tháng {period}': 'Overview for {period}', 'Trước': 'Prev', 'Sau': 'Next',
  'Chi tiêu so với ngân sách': 'Spending against budget', 'Chi tiêu mỗi ngày': 'Daily spending',
  'Tổng tài sản': 'Total assets', 'Số dư của các ví đang hoạt động, tính đến hiện tại': 'Current balance of your active wallets',
  'Còn lại trong tháng': 'Left this month', 'Chi trung bình mỗi ngày': 'Average spending per day', 'Ước tính chi cả tháng': 'Estimated spending this month',
  'Thu trừ chi từ trước đến nay': 'All-time income minus spending',
  'Ví#danh sách': 'Wallets', 'Quản lý ví': 'Manage wallets', 'Thêm ví để theo dõi số dư từng nguồn tiền.': 'Add a wallet to track the balance of each source of money.',
  '{count} giao dịch chưa có ví (thu trừ chi: {net}) nên chưa tính vào tổng tài sản.': ({ count, net }) => `${plural(count, 'transaction')} without a wallet (income minus spending: ${net}), not counted in your total assets.`,
  'Ví nhận các giao dịch này': 'Wallet to move these transactions to', 'Gán vào ví': 'Move to wallet',
  'Gán {count} giao dịch vào ví “{name}”?': ({ count, name }) => `Move ${plural(count, 'transaction')} to “${name}”?`,
  'Số dư ví sẽ đổi từ {before} thành {after}. Nếu số dư ban đầu của ví đã gồm các khoản này thì chúng sẽ bị tính hai lần. Muốn bỏ gán phải sửa từng giao dịch.': 'The wallet balance will change from {before} to {after}. If its starting balance already includes these amounts, they will be counted twice. To undo this, you have to edit each transaction.',
  'Công việc sắp tới': 'Upcoming tasks', 'Xem tất cả': 'View all', 'Không có công việc nào đang chờ.': 'No tasks waiting.',
  '{date}, {left}, xong {progress}%': '{date}, {left}, {progress}% done',

  // Biểu đồ
  'Tháng này chưa có chi tiêu hay ngân sách.': 'No spending or budgets this month.',
  'Đã chi': 'Spent', 'Đã chi, vượt mức': 'Spent, over budget', 'Hạn mức': 'Budget', 'Hạn mức {amount}': 'Budget {amount}',
  'Vượt {amount}': '{amount} over', 'Còn {amount}': '{amount} left', 'Đặt hạn mức': 'Set a budget', 'Dự báo': 'Forecast',
  'Cần ít nhất một khoản chi trong 28 ngày gần đây để vẽ biểu đồ và dự báo.': 'Add at least one expense from the last 28 days to see the chart and forecast.',
  'Dự báo 7 ngày tiếp theo': 'Next 7 days forecast',
  'Dự báo khoảng {amount} cho 7 ngày, tính theo mức chi trung bình của từng thứ trong 4 tuần gần nhất.': 'About {amount} expected over 7 days, based on your average for each weekday in the last 4 weeks.',
  'Xem dạng bảng': 'View as table', '{date} (dự báo)': '{date} (forecast)',

  // Lập kế hoạch
  'Việt Nam (lạm phát nội địa)': 'Vietnam (domestic inflation)', 'Quốc tế (Global CPI)': 'International (global CPI)',
  'Lập kế hoạch chi tiêu': 'Spending plan', 'Gợi ý phân bổ thu nhập dựa trên lịch sử chi tiêu của bạn, có tính trượt giá.': 'Suggests how to split your income, based on your past spending and inflation.',
  'Thu nhập hàng tháng': 'Monthly income', 'Khu vực kinh tế': 'Economic region', 'Tỷ lệ muốn cắt giảm ở từng danh mục': 'How much to cut in each category',
  'Đang tính...': 'Calculating...', 'Lập kế hoạch': 'Make a plan', 'Nên chi mỗi tháng': 'Suggested per month', 'Để dành được': 'Savings',
  'Trượt giá áp dụng': 'Inflation used', '{rate}%/năm': '{rate}%/year', 'Nhập thu nhập để xem gợi ý phân bổ.': 'Enter your income to see a suggested split.',

  // Giao dịch
  'Lịch sử giao dịch': 'Transactions', 'Thêm giao dịch': 'Add transaction', 'Thêm giao dịch đầu tiên': 'Add your first transaction', 'Sửa giao dịch': 'Edit transaction',
  'Đã nhập {count} giao dịch': ({ count }) => `${plural(count, 'transaction')} imported`,
  'Đã nhập {count} giao dịch, bỏ qua {skipped} dòng lỗi': ({ count, skipped }) => `${plural(count, 'transaction')} imported, ${plural(skipped, 'invalid line')} skipped`,
  '{count} dòng trùng với giao dịch đã có nên không nhập lại.': ({ count }) => `${plural(count, 'line')} already in your transactions, not imported again.`,
  'và {count} dòng khác.': 'and {count} more.',
  'Chưa có giao dịch nào.': 'No transactions yet.', 'Bảng giao dịch': 'Transactions table', 'Chưa có ví': 'No wallet',
  'Trang {page}/{pages}, {total} giao dịch': 'Page {page} of {pages}, {total} in total',
  'Xóa giao dịch?': 'Delete transaction?', 'Xóa giao dịch': 'Delete transaction', '“{name}”, {amount}. Không thể hoàn tác.': '“{name}”, {amount}. This cannot be undone.',
  'Đã nhập {count} giao dịch.': ({ count }) => `${plural(count, 'transaction')} imported.`,
  'Đã nhập {count} giao dịch vào ví "{wallet}".': ({ count, wallet }) => `${plural(count, 'transaction')} imported to wallet "${wallet}".`,
  'Đang nhập...': 'Importing...', 'Nhập CSV': 'Import CSV',
  'Ăn sáng': 'Breakfast', 'Lương tháng 5': 'May salary',
  'Đã sao chép dữ liệu mẫu. Dán vào ô A1 của Excel.': 'Sample data copied. Paste it into cell A1 in Excel.',
  'Trình duyệt không cho sao chép tự động. Hãy tải file mẫu.': 'Your browser blocked copying. Please download the template.',
  'Hướng dẫn nhập file CSV': 'How to import a CSV file',
  'Dòng đầu là tiêu đề, đủ 5 cột như bảng dưới. Cột cách nhau bằng dấu phẩy, chấm phẩy hoặc tab. Nên lưu file dạng UTF-8 để không lỗi tiếng Việt, tối đa 5 MB.': 'The first line holds the headers, with the 5 columns shown below. Separate columns with commas, semicolons or tabs. Save the file as UTF-8, 5 MB maximum.',
  'dạng YYYY-MM-DD.': 'in the form YYYY-MM-DD.',
  '{categories}; riêng thu nhập dùng Lương hoặc Khác.': '{categories}. Income uses Salary or Other.',
  'Chi tiêu hoặc Thu nhập.': 'Expense or Income.',
  'Giao dịch được gắn vào ví đang hoạt động tạo sớm nhất. Dòng trùng ngày, mô tả, số tiền, danh mục và loại với giao dịch đã có sẽ không được nhập lại.': 'Transactions go to your oldest active wallet. Lines with the same date, description, amount, category and type as an existing transaction are not imported again.',
  'Dữ liệu mẫu': 'Sample data', 'Tải file mẫu': 'Download template', 'Sao chép dữ liệu mẫu': 'Copy sample data',
  'Không chọn ví': 'No wallet', '{name} (đã ẩn)': '{name} (hidden)', 'Giao dịch không chọn ví sẽ không tính vào tổng tài sản.': 'Transactions without a wallet are not counted in your total assets.',
  'Lưu giao dịch': 'Save transaction',

  // Ví
  'Thêm ví': 'Add wallet', 'Sửa ví': 'Edit wallet', 'Đang hoạt động': 'Active', 'Đã ẩn': 'Hidden', 'Không có ví nào bị ẩn.': 'No hidden wallets.',
  'Tạo ví đầu tiên': 'Create your first wallet', 'Chưa có ví nào đang hoạt động.': 'No active wallets.', 'Bảng ví': 'Wallets table',
  'Tên ví': 'Wallet name', 'Số dư': 'Balance', 'Giao dịch: ': 'Transactions: ', 'Khôi phục': 'Restore', 'Ẩn': 'Hide',
  'Sửa ví {name}': 'Edit wallet {name}', 'Ẩn ví {name}': 'Hide wallet {name}', 'Xóa ví {name}': 'Delete wallet {name}',
  'Xóa vĩnh viễn ví “{name}”?': 'Permanently delete wallet “{name}”?', 'Xóa vĩnh viễn': 'Delete permanently',
  '{count} giao dịch trong ví cũng sẽ bị xóa.': ({ count }) => `${plural(count, 'transaction')} in this wallet will also be deleted.`,
  'Không thể hoàn tác. Nếu muốn giữ lịch sử giao dịch, hãy ẩn ví thay vì xóa.': 'This cannot be undone. To keep the transaction history, hide the wallet instead.',
  'Về danh sách ví': 'Back to wallets', 'Không tìm thấy ví này trong các ví đang hoạt động.': 'This wallet is not among your active wallets.',
  'VD: Tiền mặt, VietinBank, Momo': 'e.g. Cash, VietinBank, Momo', 'Loại ví': 'Wallet type', 'Số dư ban đầu': 'Starting balance',
  'Số dư hiện tại = số dư ban đầu + thu − chi.': 'Current balance = starting balance + income − spending.', 'Lưu ví': 'Save wallet',

  // Ngân sách
  'Thiết lập ngân sách': 'Set a budget', 'Tất cả': 'All', 'Xóa bộ lọc': 'Clear filters', 'Không có ngân sách nào khớp bộ lọc.': 'No budgets match these filters.',
  'Thiết lập ngân sách đầu tiên': 'Set your first budget', 'Chưa có ngân sách nào.': 'No budgets yet.', 'Bảng ngân sách': 'Budgets table', 'Tháng ': '',
  'Xóa ngân sách?': 'Delete budget?', 'Xóa ngân sách': 'Delete budget', 'Lưu ngân sách': 'Save budget',
  'Ngân sách {category} tháng {period}. Giao dịch không bị ảnh hưởng.': '{category} budget for {period}. Your transactions are not affected.',
  'Đang là {amount}. Lưu sẽ thay bằng số mới.': 'Currently {amount}. Saving will replace it.',

  // Công việc
  'Thêm công việc': 'Add task', 'Sửa công việc': 'Edit task', 'Tạo công việc đầu tiên': 'Create your first task', 'Chưa có công việc nào.': 'No tasks yet.', 'Bảng công việc': 'Tasks table',
  'Công việc#cột': 'Task', 'Ưu tiên': 'Priority', 'Hạn chót': 'Due date', 'Trạng thái': 'Status', 'Tiến độ': 'Progress',
  'Xóa công việc?': 'Delete task?', 'Xóa công việc': 'Delete task', '“{name}”. Không thể hoàn tác.': '“{name}”. This cannot be undone.',
  'Tiến độ {name}': 'Progress of {name}', 'Tiến độ: {progress}%': 'Progress: {progress}%', 'Tiêu đề': 'Title', 'Quan trọng': 'Important',
  '(đóng góp trực tiếp vào mục tiêu lớn của bạn)': '(contributes directly to your main goals)', 'Lưu công việc': 'Save task',

  // Tài khoản
  'Đang xử lý...': 'Please wait...', 'Mật khẩu': 'Password', 'Mật khẩu mới': 'New password', 'Nhập lại mật khẩu mới': 'Repeat new password',
  'Ghi nhớ đăng nhập trong 30 ngày': 'Keep me logged in for 30 days', 'Quên mật khẩu?': 'Forgot password?', 'Tạo tài khoản': 'Create account',
  'Tên đăng nhập': 'Username', 'Mật khẩu (ít nhất 6 ký tự)': 'Password (at least 6 characters)', 'Nhập lại mật khẩu': 'Repeat password',
  'Đã có tài khoản? Đăng nhập': 'Already have an account? Log in', 'Quên mật khẩu': 'Forgot password',
  'Nhập email đã đăng ký, chúng tôi sẽ gửi link đặt lại mật khẩu.': 'Enter the email you signed up with and we will send you a link to reset your password.',
  'Gửi link đặt lại': 'Send reset link', 'Quay lại đăng nhập': 'Back to log in', 'Đặt lại mật khẩu': 'Reset password', 'Đổi mật khẩu': 'Change password',
  'Mật khẩu hiện tại': 'Current password', 'Mật khẩu mới (ít nhất 6 ký tự)': 'New password (at least 6 characters)', 'Thành viên từ': 'Member since',

  // Trang công khai
  'Tiền bạc và công việc, gọn trong một nơi': 'Your money and your tasks, together in one place',
  'Ghi lại thu chi, đặt ngân sách cho từng khoản và sắp xếp việc cần làm mỗi ngày.': 'Record income and spending, set a budget for each category and organise what you need to do each day.',
  'Vào không gian làm việc': 'Open your workspace', 'Đang mở...': 'Opening...', 'Dùng thử không cần đăng ký': 'Try it without signing up',
  'Theo dõi thu nhập, chi tiêu theo từng ví và danh mục. Nhập hàng loạt từ file CSV.': 'Track income and spending by wallet and category. Import many at once from a CSV file.',
  'Đặt hạn mức cho từng danh mục mỗi tháng và thấy ngay khoản nào sắp vượt.': 'Set a monthly limit for each category and see right away which ones are close to it.',
  'Tự phân loại việc theo mức quan trọng và hạn chót để biết nên làm gì trước.': 'Tasks are sorted by importance and due date, so you know what to do first.',
  'Hoặc liên hệ trực tiếp:': 'Or contact us directly:', 'giờ hành chính': 'office hours',
  'Họ và tên': 'Full name', 'Email của bạn': 'Your email', 'Nội dung cần hỗ trợ': 'How can we help?', 'Đang gửi...': 'Sending...', 'Gửi yêu cầu': 'Send request',
  'Không tìm thấy trang': 'Page not found', 'Về trang chủ': 'Back to home',
}
