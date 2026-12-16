import { UnprocessableEntityException } from '@nestjs/common';
import { NewsletterDao } from './dao/newsletter.dao';
import { NewsletterService } from './newsletter.service';

describe('NewsletterService', () => {
  let service: NewsletterService;
  let dao: jest.Mocked<NewsletterDao>;

  beforeEach(() => {
    dao = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    } as unknown as jest.Mocked<NewsletterDao>;

    service = new NewsletterService(dao);
  });

  it('C1 y Auditoría: suscribe un correo nuevo y registra log sin el correo completo', async () => {
    const subscribedAt = new Date('2026-12-16T17:00:00Z');
    dao.findByEmail.mockResolvedValueOnce(null);
    dao.create.mockResolvedValueOnce({
      id: 1,
      email: 'cliente@petshop.local',
      subscribedAt,
    });

    const logSpy = jest
      .spyOn(
        (service as unknown as { logger: { log: (m: string) => void } }).logger,
        'log',
      )
      .mockImplementation(() => undefined);

    const res = await service.subscribe({ email: 'cliente@petshop.local' });

    expect(res).toEqual({
      email: 'cliente@petshop.local',
      subscribedAt: '2026-12-16T17:00:00.000Z',
    });

    const logMsg = logSpy.mock.calls[0][0];
    expect(logMsg).toContain('subscriptionId=1');
    expect(logMsg).not.toContain('cliente@petshop.local');
  });

  it('C2: rechaza correo ya suscrito con 422 y errors.email', async () => {
    dao.findByEmail.mockResolvedValueOnce({
      id: 1,
      email: 'cliente@petshop.local',
      subscribedAt: new Date('2026-12-16T17:00:00Z'),
    });

    await expect(
      service.subscribe({ email: 'cliente@petshop.local' }),
    ).rejects.toMatchObject({
      response: {
        statusCode: 422,
        errors: {
          email: [expect.stringMatching(/ya está suscrito/i)],
        },
      },
    });
    expect(dao.create).toHaveBeenCalledTimes(0);
  });

  it('C2 concurrente: convierte error de unicidad 23505 en 422 con errors.email', async () => {
    dao.findByEmail.mockResolvedValueOnce(null);
    dao.create.mockRejectedValueOnce({ sqlState: '23505' });

    await expect(
      service.subscribe({ email: 'cliente@petshop.local' }),
    ).rejects.toThrow(UnprocessableEntityException);
  });
});
