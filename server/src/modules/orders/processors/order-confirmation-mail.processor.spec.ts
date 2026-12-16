import type { Job } from 'bullmq';
import type { OrderConfirmationMailJob } from '../../mail/interfaces/mail.interface';
import { MailService } from '../../mail/mail.service';
import { OrderConfirmationMailProcessor } from './order-confirmation-mail.processor';

describe('OrderConfirmationMailProcessor', () => {
  it('C2 y Auditoría: procesa el job enviando correo con número de pedido y loguea sin contenido ni PII', async () => {
    const mailService: jest.Mocked<Pick<MailService, 'sendMail'>> = {
      sendMail: jest.fn().mockResolvedValue({ messageId: 'msg-001' }),
    };

    const processor = new OrderConfirmationMailProcessor(
      mailService as unknown as MailService,
    );
    const logSpy = jest
      .spyOn(
        (processor as unknown as { logger: { log: (m: string) => void } })
          .logger,
        'log',
      )
      .mockImplementation(() => undefined);

    const job = {
      id: 'order-confirmation-42',
      data: {
        orderId: 42,
        orderNumber: 'PS-2026-000042',
        userId: 10,
        customerName: 'Ana Pérez',
        customerEmail: 'ana@petshop.local',
        shippingAddress: {
          firstName: 'Ana',
          lastName: 'Pérez',
          email: 'ana@petshop.local',
          phone: '+591 70000000',
          city: 'La Paz',
          address: 'Av. Arce 1234',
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
      },
    } as unknown as Job<OrderConfirmationMailJob>;

    await processor.process(job);

    expect(mailService.sendMail).toHaveBeenCalledTimes(1);
    const sent = mailService.sendMail.mock.calls[0][0];
    expect(sent.to).toBe('ana@petshop.local');
    expect(sent.subject).toContain('PS-2026-000042');
    expect(sent.text).toContain('Croquetas Perro Adulto');
    expect(sent.text).toContain('$98.82');
    expect(sent.html).toContain('PS-2026-000042');
    expect(sent.html).toContain('Av. Arce 1234');

    const logMsg = logSpy.mock.calls[0][0];
    expect(logMsg).toContain('orderId=42');
    expect(logMsg).toContain('orderNumber=PS-2026-000042');
    expect(logMsg).toContain('messageId=msg-001');
    expect(logMsg).not.toContain('Croquetas Perro Adulto');
    expect(logMsg).not.toContain('ana@petshop.local');
    expect(logMsg).not.toContain('Av. Arce');
  });
});
