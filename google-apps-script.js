/**
 * Offside Exports — Google Drive + Google Sheets Backend (Google Apps Script)
 *
 * Setup:
 * 1. Create a Google Sheet and open Extensions -> Apps Script.
 * 2. Paste this entire file into Code.gs.
 * 3. Replace DRIVE_FOLDER_ID with your Google Drive folder ID.
 * 4. Change ADMIN_PIN to your own secret PIN.
 * 5. Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 */

const DRIVE_FOLDER_ID = '1iyb7IEiW4kkk0K0-TaF5rJpUS5xw5oAr';
const SHEET_NAME = 'Products';
const ADMIN_PIN = '1234'; // Change this to your secret PIN

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['id', 'name', 'imageUrl', 'status', 'updatedAt']);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * Scans the Google Drive folder (and its subfolders) for image files and adds any new ones to the Sheet.
 */
function syncDriveToSheet() {
  const sheet = getOrCreateSheet();
  const rootFolder = DriveApp.getFolderById(DRIVE_FOLDER_ID);

  const existingData = sheet.getDataRange().getValues();
  const existingIds = new Set();
  for (let i = 1; i < existingData.length; i++) {
    existingIds.add(String(existingData[i][0]));
  }

  let addedCount = 0;

  function processFolder(folder, categoryPrefix) {
    const files = folder.getFiles();
    while (files.hasNext()) {
      const file = files.next();
      const mime = file.getMimeType();
      if (!mime.startsWith('image/')) continue;

      const fileId = file.getId();
      if (existingIds.has(fileId)) continue;
      existingIds.add(fileId);

      try {
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (err) {}

      let cleanName = file.getName().replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
      if (categoryPrefix && !cleanName.toLowerCase().includes(categoryPrefix.toLowerCase())) {
        cleanName = categoryPrefix + ' - ' + cleanName;
      }
      const imageUrl = 'https://lh3.googleusercontent.com/d/' + fileId + '=w1000';

      sheet.appendRow([fileId, cleanName, imageUrl, 'Available', new Date().toISOString()]);
      addedCount++;
    }

    const subFolders = folder.getFolders();
    while (subFolders.hasNext()) {
      const sub = subFolders.next();
      processFolder(sub, sub.getName());
    }
  }

  processFolder(rootFolder, '');
  return addedCount;
}

/**
 * GET endpoint: returns all products as JSON.
 * Optional query param: ?action=sync to sync Drive before returning.
 */
function doGet(e) {
  const action = e && e.parameter && e.parameter.action;
  if (action === 'sync') {
    syncDriveToSheet();
  }

  const sheet = getOrCreateSheet();
  const rows = sheet.getDataRange().getValues();
  const products = [];

  for (let i = 1; i < rows.length; i++) {
    const [id, name, imageUrl, status, updatedAt] = rows[i];
    if (!id) continue;
    products.push({
      id: String(id),
      name: String(name || 'Product'),
      imageUrl: String(imageUrl || ''),
      status: String(status || 'Available'),
      updatedAt: String(updatedAt || '')
    });
  }

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, products }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * POST endpoint: updates product status (Available / Sold Out) or triggers sync.
 */
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.pin !== ADMIN_PIN) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: false, error: 'Invalid Admin PIN' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (body.action === 'sync') {
      const added = syncDriveToSheet();
      return ContentService
        .createTextOutput(JSON.stringify({ ok: true, added }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (body.action === 'toggleStatus') {
      const sheet = getOrCreateSheet();
      const rows = sheet.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(body.id)) {
          const newStatus = body.status === 'Sold Out' ? 'Sold Out' : 'Available';
          sheet.getRange(i + 1, 4).setValue(newStatus);
          sheet.getRange(i + 1, 5).setValue(new Date().toISOString());
          return ContentService
            .createTextOutput(JSON.stringify({ ok: true, id: body.id, status: newStatus }))
            .setMimeType(ContentService.MimeType.JSON);
        }
      }
      return ContentService
        .createTextOutput(JSON.stringify({ ok: false, error: 'Product not found' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    if (body.action === 'updateName') {
      const sheet = getOrCreateSheet();
      const rows = sheet.getDataRange().getValues();
      for (let i = 1; i < rows.length; i++) {
        if (String(rows[i][0]) === String(body.id)) {
          const newName = String(body.name || '').trim() || 'Product';
          sheet.getRange(i + 1, 2).setValue(newName);
          sheet.getRange(i + 1, 5).setValue(new Date().toISOString());
          return ContentService
            .createTextOutput(JSON.stringify({ ok: true, id: body.id, name: newName }))
            .setMimeType(ContentService.MimeType.JSON);
        }
      }
      return ContentService
        .createTextOutput(JSON.stringify({ ok: false, error: 'Product not found' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: 'Unknown action' }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
