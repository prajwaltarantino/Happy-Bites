/**
 * HAPPY BITES temporary Google Sheets controls.
 * Public endpoint exposes ONLY restaurant status and product availability.
 * Do not put customer details, phone numbers, passwords or order data in this sheet.
 */
function doGet(e) {
  var callback = (e && e.parameter && e.parameter.callback) || '';
  if (!/^__[A-Za-z0-9_]+$/.test(callback)) {
    return ContentService.createTextOutput('Invalid callback');
  }

  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Control');
    if (!sheet) throw new Error('Create a sheet tab named Control');

    var restaurantStatus = String(sheet.getRange('B2').getDisplayValue() || 'CLOSED').trim().toUpperCase();
    restaurantStatus = restaurantStatus === 'OPEN' ? 'OPEN' : 'CLOSED';

    var lastRow = sheet.getLastRow();
    var stock = {};
    if (lastRow >= 5) {
      var rows = sheet.getRange(5, 1, lastRow - 4, 2).getDisplayValues();
      rows.forEach(function(row) {
        var productId = String(row[0] || '').trim();
        var availability = String(row[1] || '').trim().toUpperCase();
        if (!productId) return;
        stock[productId] = !['OUT OF STOCK', 'NO', 'FALSE', '0', 'UNAVAILABLE'].includes(availability);
      });
    }

    var result = { ok: true, restaurantStatus: restaurantStatus, stock: stock };
    return ContentService.createTextOutput(callback + '(' + JSON.stringify(result) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  } catch (error) {
    var failure = { ok: false, error: String(error.message || error), restaurantStatus: 'CLOSED', stock: {} };
    return ContentService.createTextOutput(callback + '(' + JSON.stringify(failure) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
}
