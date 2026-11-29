# Partner Forms

Google Forms–style form builder for Banking, Loan, DSA, and Referral Partners.

## Run

```bash
npm install
npm run dev
```

Open the local URL shown in the terminal (usually `http://localhost:5173`).

## Workflow

1. **Home** — start from Blank Form or a banking template  
2. **Builder** — add questions, sections, conditionals; auto-saves  
3. **Settings** — presentation, open/close, WhatsApp & email delivery  
4. **Share** — copy link or partner-tagged link (`?partner=xyz`)  
5. **Public form** — partners fill and submit  
6. **Delivery** — WhatsApp / email open with structured response  
7. **Export** — Excel (.xlsx) or CSV from Recent Forms  

## Notes

- Forms and responses are stored in the browser (`localStorage`).
- WhatsApp and email delivery use `wa.me` and `mailto:` with the configured recipients.
- File uploads (PDF/JPG/PNG) are stored with the response and included in exports as data URLs.
