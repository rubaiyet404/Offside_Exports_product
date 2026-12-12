# Offside Exports — Google Drive Product Catalog

## Setup Guide (5 Minutes)

### 1. Create Google Drive Folder
1. Go to Google Drive and create a folder (e.g. `Offside Exports Products`).
2. Copy the **Folder ID** from the URL (`https://drive.google.com/drive/folders/<FOLDER_ID>`).
3. Upload your product images into this folder. (The image filename becomes the product name on the website.)

### 2. Setup Google Sheet + Apps Script
1. Create a new **Google Sheet** (e.g. `Offside Exports Inventory`).
2. Go to **Extensions -> Apps Script**.
3. Delete any existing code and paste the contents of `google-apps-script.js`.
4. Replace `PASTE_YOUR_GOOGLE_DRIVE_FOLDER_ID_HERE` with your Folder ID.
5. Change `ADMIN_PIN` from `'1234'` to your own secret PIN.
6. Click **Save**.

### 3. Deploy as Web App
1. Click **Deploy -> New deployment**.
2. Select type: **Web app**.
3. Set **Execute as**: `Me`.
4. Set **Who has access**: `Anyone`.
5. Click **Deploy**, authorize permissions, and copy the **Web app URL**.

### 4. Connect the Website
1. Open `index.html` and replace `PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE` with your Web app URL.
2. Open `index.html` in your browser (or host it free on Vercel / Netlify / GitHub Pages).
3. Click **Admin Mode**, enter your PIN, and click **Sync Drive** to pull all your Drive images!
4. Whenever a product sells out, click **Mark Sold Out** right on the card.
