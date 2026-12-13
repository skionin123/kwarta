# Kwarta

A private money tracker that runs fully on your phone: expenses, income, savings and debts (utang), with a chat box and receipt reading. No account, no server, no AI service. Your entries are stored only in your phone's browser; use **Plan > Save backup** now and then.

## Install on iPhone
1. Open the app's address in **Safari**.
2. Tap **Share**, then **Add to Home Screen**.
3. Open Kwarta from the home screen. After the first visit it works offline.

## What's inside
- `index.html`, `app.css`, `app.js`: the app
- `parse.js`: reads chat text (English and Bisaya) and receipt text on the device
- `sw.js`, `manifest.webmanifest`, `icons/`: offline support and home-screen icon
- `vendor/`: Tesseract.js 6.0.1 OCR engine and English language data (Apache-2.0), served from this site so receipts are read on the phone

## Newer features
- **Bills tab:** subscriptions, repeating bills and your sweldo (twice a month on the 15th and end of month, every 15 days, monthly, weekly, yearly). Each one logs itself when it comes due.
- **Every payday plan:** splits each sweldo into bills, each utang (minimums plus extra to one debt), savings and spending money, with a payoff date for every utang.
- **AI advice (optional):** paste your own OpenAI API key in Plan. It is kept only in the phone's storage, never in this code or in backups, and can be removed with one tap. Each question sends totals (no names unless you tick the box) straight from your phone to OpenAI and uses a little of your OpenAI credit.

## Update: wallets, goals, budgets, lock

- **Name:** Kwarta asks your name on first open and greets you by it. Change it in Plan → Settings. It stays on the phone only.
- **Wallets:** Cash, GCash, Maya, bank or any you add. Each entry can say which wallet it came from, and Transfer moves money between wallets.
- **Savings goals (Ipon):** a target and a date. Kwarta shows how much to put aside each payday. Savings entries can go to a goal.
- **Category budgets:** set a monthly limit per category in Plan. Home warns when a category goes over.
- **Home:** this month vs last month, ▲/▼ per category, search across all months, and a filter by kind.
- **Coming up:** bills, subscriptions and utang due dates.
- **PIN lock:** optional, in Plan → Settings. It locks the screen; it is not encryption. If you forget the PIN, the only way back in is to erase everything, so keep a backup.

## Layout (Dec 2026)

- **Home:** what's left this month, wallets, what's coming up in the next 2 weeks, and your 5 latest entries.
- **Records:** any month's report (summary, where it went, plan vs actual) and every entry, with search and filter.
- **+ (Add):** chat or photo, or a form. Expense, income, savings, debt payment or transfer.
- **Utang:** your debts and the payoff plan.
- **Plan:** income, the per-payday plan, category budgets, Ipon goals, tips and Ask AI.
- **Settings (gear icon):** your name and PIN, wallets, repeating items (sweldo, subscriptions, bills), backup and CSV, and the AI key.

## AI reader (optional)

If you've saved an OpenAI key in Settings → AI key, the + Add chat can use it to sort what you type (English, Bisaya, Tagalog or Taglish) and to read receipt photos and GCash or bank screenshots. It picks the type (expense, income, savings, utang payment, new utang, repeating, transfer), category, wallet, amount and date from your own lists. You always see the entry and can change it before Save. Questions stay on the phone. If the key is missing, the switch is off or OpenAI doesn't answer, Kwarta uses its own reader. Each use takes a little of your OpenAI credit.
