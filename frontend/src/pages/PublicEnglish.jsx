/** Bản tiếng Anh của phần nội dung dài trong Public.jsx; sửa bên này thì sửa cả bên kia. */
export function GuideText() {
  return (
    <>
      <h2>1. Record transactions</h2>
      <ul>
        <li>Create a wallet under <strong>Wallets</strong> with its starting balance, so your total assets are correct.</li>
        <li>Go to <strong>Transactions</strong>, choose <strong>Add transaction</strong>, then enter the amount, category, wallet and date.</li>
        <li>If your data is already in Excel, use <strong>Import CSV</strong>. The file structure is described at the bottom of the Transactions page.</li>
      </ul>
      <h2>2. Set budgets</h2>
      <ul>
        <li>Go to <strong>Budgets</strong>, choose a category, month and year, then enter a limit.</li>
        <li>The Overview page compares your spending with your limits. Categories over the limit turn red and show the amount over.</li>
      </ul>
      <h2>3. Manage tasks</h2>
      <ul>
        <li>Go to <strong>Tasks</strong>, choose <strong>Add task</strong>, set a due date and tick <strong>Important</strong> if needed.</li>
        <li>Tasks due in 3 days or less count as urgent. Each task is labelled Do now, Schedule, Quick win or Normal automatically.</li>
      </ul>
    </>
  )
}

export function PrivacyText() {
  return (
    <>
      <p className="muted">Last updated: November 2026</p>
      <h2>1. Data we collect</h2>
      <ul>
        <li><strong>Account information:</strong> Username and email address.</li>
        <li><strong>Financial data:</strong> The transactions (amount, category, date), wallets and budgets that you enter.</li>
        <li><strong>Task data:</strong> Your tasks, their due dates and progress.</li>
      </ul>
      <h2>2. How we use your data</h2>
      <ul>
        <li>To show your dashboard and personal charts.</li>
        <li>To forecast your spending and suggest budgets.</li>
        <li>To email you password reset links (when you ask for one), task reminders and over-budget alerts.</li>
      </ul>
      <h2>3. Security</h2>
      <ul>
        <li>Your password is hashed one way before it is stored. Not even an administrator can see it.</li>
        <li>We <strong>never sell, trade or share</strong> your personal data with any third party for commercial purposes.</li>
      </ul>
      <h2>4. Your rights</h2>
      <p>You are in full control of your data. You can delete individual transactions, or contact us to have your account and personal data removed completely.</p>
    </>
  )
}
