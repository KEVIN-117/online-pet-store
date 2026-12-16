import type {
  OrderConfirmationMailJob,
  RenderedOrderEmail,
} from '../interfaces/mail.interface';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatCentsUsd(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.trunc(cents) : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const dollars = Math.floor(abs / 100);
  const remainder = String(abs % 100).padStart(2, '0');
  return `${sign}$${dollars}.${remainder}`;
}

export function renderOrderConfirmationEmail(
  payload: OrderConfirmationMailJob,
): RenderedOrderEmail {
  const subject = `Confirmación de tu pedido ${payload.orderNumber} — PetShop`;

  const addressLines = [
    `${payload.shippingAddress.firstName} ${payload.shippingAddress.lastName}`,
    payload.shippingAddress.address,
    payload.shippingAddress.city,
    payload.shippingAddress.references
      ? `Referencias: ${payload.shippingAddress.references}`
      : null,
    `Teléfono: ${payload.shippingAddress.phone}`,
  ].filter((line): line is string => line !== null);

  const textItems = payload.items
    .map(
      (item) =>
        `- ${item.productName} (${item.presentation}) x${item.quantity}: ${formatCentsUsd(item.lineTotal)}`,
    )
    .join('\n');

  const text = [
    `Hola ${payload.customerName},`,
    '',
    `¡Gracias por tu compra en PetShop! Confirmamos tu pedido ${payload.orderNumber}.`,
    '',
    'Productos:',
    textItems,
    '',
    `Subtotal: ${formatCentsUsd(payload.subtotal)}`,
    `Descuento: -${formatCentsUsd(payload.discount)}`,
    `Envío: ${formatCentsUsd(payload.shipping)}`,
    `Total: ${formatCentsUsd(payload.total)}`,
    '',
    'Dirección de envío:',
    ...addressLines,
  ].join('\n');

  const htmlItems = payload.items
    .map(
      (item) =>
        `<tr>` +
        `<td>${escapeHtml(item.productName)} (${escapeHtml(item.presentation)})</td>` +
        `<td>${item.quantity}</td>` +
        `<td>${formatCentsUsd(item.lineTotal)}</td>` +
        `</tr>`,
    )
    .join('');

  const htmlAddress = addressLines
    .map((line) => `<div>${escapeHtml(line)}</div>`)
    .join('');

  const html = [
    `<h1>¡Gracias por tu compra, ${escapeHtml(payload.customerName)}!</h1>`,
    `<p>Confirmamos tu pedido <strong>${escapeHtml(payload.orderNumber)}</strong>.</p>`,
    `<table><thead><tr><th>Producto</th><th>Cantidad</th><th>Subtotal</th></tr></thead><tbody>${htmlItems}</tbody></table>`,
    `<p>Subtotal: ${formatCentsUsd(payload.subtotal)}<br/>`,
    `Descuento: -${formatCentsUsd(payload.discount)}<br/>`,
    `Envío: ${formatCentsUsd(payload.shipping)}<br/>`,
    `<strong>Total: ${formatCentsUsd(payload.total)}</strong></p>`,
    `<h2>Dirección de envío</h2>`,
    `<div>${htmlAddress}</div>`,
  ].join('');

  return { subject, text, html };
}
