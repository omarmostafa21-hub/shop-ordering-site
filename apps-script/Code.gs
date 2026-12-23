/**
 * Order endpoint for the shop ordering site.
 *
 * Paste this file into an Apps Script project as Code.gs, set OWNER_EMAIL,
 * then deploy it as a Web app (execute as: me, access: anyone) and put the
 * deployment URL in ORDER_ENDPOINT at the top of js/site.js.
 *
 * The front end posts a JSON order as text/plain so the browser does not send
 * a CORS preflight, which Apps Script does not answer. It replies {ok: true}.
 *
 * The production backend also serves ?action=products, ?action=policies and
 * ?action=reviews from Script Properties, plus the admin actions used by
 * admin/index.html. Those are not part of this demo.
 */

var OWNER_EMAIL = 'owner@example.com';
var SHOP_NAME = 'Shop';
var MAX_QTY = 10;

function doPost(e) {
  var order;
  try {
    order = JSON.parse(e.postData.contents);
  } catch (err) {
    return json({ ok: false, error: 'bad_json' });
  }

  var problem = validate(order);
  if (problem) return json({ ok: false, error: problem });

  var number = orderNumber();
  var lines = order.items.map(function (item) {
    return item.name + ' x ' + item.quantity + ' = ' + item.total + ' EGP';
  });

  MailApp.sendEmail({
    to: OWNER_EMAIL,
    subject: '[' + SHOP_NAME + '] Order ' + number + ' - ' + order.customer_name,
    body: [
      'Order number: ' + number,
      '',
      'Name: ' + order.customer_name,
      'Phone: ' + order.customer_phone,
      'Address: ' + (order.customer_address || '-'),
      'Note: ' + (order.customer_note || '-'),
      '',
      'Items:',
      lines.join('\n'),
      '',
      'Total: ' + order.total + ' EGP'
    ].join('\n'),
    name: SHOP_NAME
  });

  return json({ ok: true, order_number: number });
}

function validate(order) {
  if (!order || !order.items || !order.items.length) return 'empty_order';
  if (!order.customer_name || String(order.customer_name).trim().length < 2) return 'bad_name';
  var digits = String(order.customer_phone || '').replace(/[^0-9]/g, '');
  if (digits.length < 10) return 'bad_phone';
  for (var i = 0; i < order.items.length; i++) {
    var qty = Number(order.items[i].quantity);
    if (!qty || qty < 1 || qty > MAX_QTY) return 'bad_quantity';
  }
  return null;
}

function orderNumber() {
  var stamp = Utilities.formatDate(new Date(), 'GMT+2', 'yyMMdd');
  return stamp + '-' + Math.floor(Math.random() * 9000 + 1000);
}

function json(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}
