# HAPPY BITES – Google Sheets stock and restaurant status (temporary launch setup)

This is a lightweight control system for the existing website. It does not create an admin dashboard.

## 1. Create the Google Sheet

Create a Google Sheet named `HAPPY BITES – Live Controls`. Rename the first tab to exactly `Control`.

Enter this layout:

| Cell | Value |
|---|---|
| A1 | SETTING |
| B1 | VALUE |
| A2 | restaurant_status |
| B2 | OPEN |
| A4 | product_id |
| B4 | availability |

Starting at row 5, paste these product IDs in column A and set column B to `AVAILABLE`:

- veg-burger
- chicken-burger
- paneer-sandwich
- corn-sandwich
- chicken-sandwich
- plain-bun
- chocolate-bun
- gulkan-bun
- jam-bun
- veg-roll
- paneer-roll
- chicken-roll
- veg-nuggets
- corn-nuggets
- chicken-nuggets
- fries
- simelly
- stars
- combo1
- combo2
- combo3
- combo4

To mark an item unavailable, change its column B value to `OUT OF STOCK`. To restore it, change it to `AVAILABLE`.

To close the kitchen, change B2 to `CLOSED`. To reopen, change B2 to `OPEN`.

## 2. Add the Apps Script

In the Google Sheet, open **Extensions → Apps Script**. Replace the editor contents with the complete code from `backend/Code.gs`, then Save.

## 3. Deploy as a web app

1. Click **Deploy → New deployment**.
2. Select type **Web app**.
3. Description: `Happy Bites live controls`.
4. Execute as: **Me**.
5. Who has access: **Anyone** (the website must read the public status endpoint).
6. Click Deploy and complete Google's authorisation prompts.
7. Copy the Web app URL ending in `/exec`.

The endpoint exposes only OPEN/CLOSED and product availability. Do not store private information in this spreadsheet.

## 4. Connect the website

Open `js/config.js` and replace `PASTE_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE` with the deployed `/exec` URL. Keep the URL inside the quotation marks.

## 5. Test before publishing

- Set B2 to `CLOSED`, refresh the website: the closed page should cover the website and checkout should be blocked.
- Set B2 to `OPEN`, refresh: normal menu should return.
- Set one product to `OUT OF STOCK`, refresh: its order button should be disabled.
- Put that product in a cart first, then mark it out of stock and try checkout: checkout should block the order.
- Restore it to `AVAILABLE` and test again.

The website checks the sheet when it loads, every 30 seconds while open, when the tab becomes active, and again at checkout. If the configured sheet endpoint cannot be reached, the site fails closed to avoid accepting orders without a status check.

## Notes

- Google Sheets changes are not instantaneous on a customer's already-open screen; allow up to about 30 seconds for the automatic refresh. Refreshing the page checks immediately.
- This is a temporary launch control, not a secure order-management backend. It only controls restaurant status and product availability.
- It does not save orders to Google Sheets.
