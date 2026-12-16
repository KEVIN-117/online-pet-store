import { renderOrderConfirmationEmail } from './order-confirmation-email.template';

describe('renderOrderConfirmationEmail', () => {
  it('C2 y Seguridad: incluye número de pedido, productos, total, dirección y escapa HTML', () => {
    const rendered = renderOrderConfirmationEmail({
      orderId: 42,
      orderNumber: 'PS-2026-000042',
      userId: 10,
      customerName: 'Ana <script>alert(1)</script>',
      customerEmail: 'ana@petshop.local',
      shippingAddress: {
        firstName: 'Ana',
        lastName: 'Pérez',
        email: 'ana@petshop.local',
        phone: '+591 70000000',
        city: 'La Paz',
        address: 'Av. Arce <b>1234</b>',
        references: 'Piso 3',
      },
      items: [
        {
          productName: 'Croquetas Perro Adulto',
          presentation: '3 kg',
          sku: 'DOG-CROQ-3KG',
          unitPrice: 5490,
          quantity: 2,
          lineTotal: 10980,
        },
      ],
      subtotal: 10980,
      discount: 1098,
      shipping: 0,
      total: 9882,
      createdAt: '2026-12-16T04:00:00.000Z',
    });

    expect(rendered.subject).toContain('PS-2026-000042');
    expect(rendered.text).toContain('PS-2026-000042');
    expect(rendered.text).toContain('Croquetas Perro Adulto (3 kg) x2');
    expect(rendered.text).toContain('$98.82');
    expect(rendered.text).toContain('La Paz');
    expect(rendered.text).toContain('Av. Arce <b>1234</b>');

    expect(rendered.html).toContain('PS-2026-000042');
    expect(rendered.html).toContain('Croquetas Perro Adulto');
    expect(rendered.html).toContain('$98.82');
    expect(rendered.html).not.toContain('<script>');
    expect(rendered.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(rendered.html).toContain('Av. Arce &lt;b&gt;1234&lt;/b&gt;');
  });
});
