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

## Layout (new look, Dec 14 2026)

Dark green is the default theme, with a lime accent. Settings → Look switches to Light or Match phone. Spacing follows an 8px grid, and inputs stay at 16px so iPhone doesn't zoom.

- **Home:** a dark green card on top with all the money you have now, a 30-day trend line, and how much extra or short you are until the next sweldo (tap it to open Plan). Under it, pill tabs switch between Wallets (with Update per wallet) and This month (left, income, spent, saved, debt paid). Then Coming up and Recent.
- **Records:** month picker and the month summary on top, then pill tabs: Entries (search, filter, tap to edit) and Analytics (where it went, by wallet, plan vs actual).
- **+ (Add):** chat or photo, or a form. Expense, income, savings, debt payment or transfer.
- **Utang:** total left on top, with a paid vs left bar and what's still due this month. Then each debt, the add form and the payoff plan.
- **Plan:** money now vs what's coming first, then the per-payday split, then income settings, category budgets, Ipon goals, tips and Ask AI.
- **Settings (gear icon):** Look, your name and PIN, wallets, repeating items (sweldo, subscriptions, bills), backup and CSV, and the AI key.

## AI reader (optional)

If you've saved an OpenAI key in Settings → AI key, the + Add chat can use it to sort what you type (English, Bisaya, Tagalog or Taglish) and to read receipt photos and GCash or bank screenshots. It picks the type (expense, income, savings, utang payment, new utang, repeating, transfer), category, wallet, amount and date from your own lists. You always see the entry and can change it before Save. Questions stay on the phone. If the key is missing, the switch is off or OpenAI doesn't answer, Kwarta uses its own reader. Each use takes a little of your OpenAI credit.

## Coming up and AI planning (Dec 2026)
- Home → Coming up has a range picker (7 days, 2 weeks, 1 month, 3 months or a custom number of days). "See all" opens the full list grouped by month, with overdue items on top.
- Add one-time dues (tuition, a fee, a padala) on a set date in Coming up. "Paid" or "Got it" records it and removes it.
- With an OpenAI key, questions in the chat ("pila akong gasto?", "pwede ko mopalit ani?") are answered by the AI from your own numbers, in the language you wrote in.
- With a key, Plan → Kada sweldo is split by the AI. Edit any amount, tap Refresh for a new split, or Use basic plan to go back to the fixed rules. Without a key, or if OpenAI fails, the app uses its own rules and answers.
- Home → Money you have now shows the total in all wallets. Tap Update beside a wallet to type what's really in it. The difference is saved as a "Balance fix" in Records, which doesn't count as income or spending. With no wallets yet, Home shows + Cash, + GCash, + Maya and + Bank buttons.
- Plan → Money now vs what's coming: money in each wallet, bills, utang and one-time dues before the next sweldo, and your daily spending pace. It shows Extra or Short. With a key, Ask AI about this gives advice.
- When money is short, Plan shows what to pay now: daily needs first, then the utang payment (part is fine), then a small ipon, then subscriptions. Change any amount, or Make AI plan with a key. Tapping Paid on an utang saves the payment in Records and moves the unpaid rest to the next sweldo.
- Utang shows each debt's current due (paid so far and still to pay, including any unpaid part from last month) and its payment history.
- Records → Where it went shows a month-end estimate at your pace, and By wallet shows spending per wallet.

## Bug check (Dec 14 2026)
- Twice-a-month items now keep their own days (10 and 25, 5 and 20, 15 and 30, 15 and month end), including February.
- Bills and subscriptions with no wallet set now come out of your default wallet, so Money you have now goes down.
- Coming up never lists more utang than is still left to pay.
- Utang "Paid" counts what you really paid, and paying more than is left shows a warning.
- Moving a 31st bill's date to the 30th keeps it on month end.
- Backup restore works on phones without Blob.text; old saved data loads with nothing lost.

## 3D icon look (Dec 14 2026)
- Soft 3D icons on every category, wallet (Cash, GCash/Maya, bank), utang, bill, subscription, goal, menu and settings row. They are drawn in icons.js, so nothing loads from outside.
- Home: balance card with Spent today, Spent this month and Utang left, an eye button to hide amounts, and four big tiles: Add expense, Add income, Pay utang, Transfer.
- Records and Settings open with icon grids. The Add form picks a category from an icon grid.
- Dark green stays the default. Light is now a soft pastel look.

## Leave a big utang out of totals (Dec 14 2026)
- Each utang has a "Leave out of totals" button on its card, and the same switch in Edit.
- When it's on, its balance isn't counted in Utang left (Home and the Utang tab) or the paid bar. Its monthly payment still shows in Coming up and Plan, unless you also tick "Also leave its monthly payment out of Coming up and Plan".
- Left-out utang sit in a folded "Left out of totals" section at the bottom of the Utang tab.
- Debts can be sorted: smallest left first (default), biggest first, next due date, or name.

## Plan layout, planned entries, status bar (Dec 14 2026)
- Plan: icon menu on top, then Money now vs what's coming (Extra/Short on top, wallet chips, tap to see each bill), Kada sweldo (short-money advice first when short), a folded Income and spending money, Budgets, Ipon goals, Tips and AI. All rows share one layout with an icon. Fixed budget rows where the icon sat above the name.
- Entries dated after today are planned: not taken from wallets or counted as spent until that day, shown in Coming up with a "planned" tag and a Paid button that records it as of today. Planned utang payments cover that month's due so it isn't listed twice.
- Money going out shows with a minus sign in Coming up.
- A solid bar now covers the iPhone status bar so content doesn't scroll under the clock.

### "Mark as paid" buttons
Items in Coming up and the money-is-short list that aren't paid yet show a green "✓ Mark as paid" button (or "Mark as received" for income). It's an action, not a status: the "planned" tag shows the item isn't paid yet. Tapping it records the payment as of today.
After tapping Mark as paid, the message at the bottom has an **Undo** button for about 7 seconds. Later on, open Records, tap the entry, set its date back, and save; a date after today makes it planned again.

### Dec 14: Short before sweldo, simpler look, income check
- Plan's money check now also shows the sweldo that comes after: "Then sweldo +₱17,500 on Dec 20, so you end at +₱X", plus an After sweldo row. When short, the advice names planned buys (like an oven) and offers a Move to [sweldo date] button, with Undo.
- The status bar cover is now built by app.js with inline styles, so an old cached app.css or index.html can't leave it out. The service worker loads the newest files when online (cache only when offline or slow) and checks for updates each time the app comes back to the screen. Settings shows the version at the bottom.
- Simpler look: smaller, flatter icons; the four quick actions are one row of small cards; plain icons in the bottom bar.
- Income: a sweldo already typed in by hand (same amount, within 3 days) is linked to the repeating sweldo instead of being added twice. Records shows when entries have no wallet, since those count in Records but not in wallet balances.
