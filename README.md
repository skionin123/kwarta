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
