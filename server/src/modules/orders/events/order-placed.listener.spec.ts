import type {
  MailQueueLike,
  OrderPlacedEventPayload,
} from '../../mail/interfaces/mail.interface';
import { SEND_ORDER_CONFIRMATION_JOB } from '../../mail/mail.constants';
import { OrderPlacedListener } from './order-placed.listener';

function makePayload(): OrderPlacedEventPayload {
  return {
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
  };
}

describe('OrderPlacedListener', () => {
  it('C1: encola send-order-confirmation con jobId, reintentos y backoff exponencial y loguea sin PII', async () => {
    const queue: jest.Mocked<Pick<MailQueueLike, 'add'>> = {
      add: jest.fn().mockResolvedValue({ id: 'order-confirmation-42' }),
    };
    const listener = new OrderPlacedListener(queue);
    const logSpy = jest
      .spyOn(
        (listener as unknown as { logger: { log: (m: string) => void } })
          .logger,
        'log',
      )
      .mockImplementation(() => undefined);

    const payload = makePayload();
    await listener.handleOrderPlaced(payload);

    expect(queue.add).toHaveBeenCalledWith(
      SEND_ORDER_CONFIRMATION_JOB,
      payload,
      expect.objectContaining({
        jobId: 'order-confirmation-42',
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: true,
        removeOnFail: false,
      }),
    );

    const logMsg = logSpy.mock.calls[0][0];
    expect(logMsg).toContain('orderId=42');
    expect(logMsg).toContain('orderNumber=PS-2026-000042');
    expect(logMsg).not.toContain('ana@petshop.local');
    expect(logMsg).not.toContain('Av. Arce');
  });

  it('C3: absorbe errores de Redis al encolar sin propagar excepción al checkout', async () => {
    const queue: jest.Mocked<Pick<MailQueueLike, 'add'>> = {
      add: jest.fn().mockRejectedValue(new Error('ECONNREFUSED')),
    };
    const listener = new OrderPlacedListener(queue);
    const errorSpy = jest
      .spyOn(
        (listener as unknown as { logger: { error: (m: string) => void } })
          .logger,
        'error',
      )
      .mockImplementation(() => undefined);

    await expect(
      listener.handleOrderPlaced(makePayload()),
    ).resolves.toBeUndefined();
    const errMsg = errorSpy.mock.calls[0][0];
    expect(errMsg).toContain('orderId=42');
    expect(errMsg).toContain('ECONNREFUSED');
    expect(errMsg).not.toContain('ana@petshop.local');
  });
});
