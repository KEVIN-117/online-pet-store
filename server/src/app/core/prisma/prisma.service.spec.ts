import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from './prisma.service';

describe('PrismaService', () => {
  let service: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PrismaService],
    }).compile();

    service = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should close connection on module destroy', async () => {
    const closeSpy = jest
      .spyOn(service.client, 'close')
      .mockResolvedValueOnce();

    await service.onModuleDestroy();

    expect(closeSpy).toHaveBeenCalledTimes(1);
  });
});
