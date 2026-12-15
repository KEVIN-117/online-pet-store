import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../app/core/prisma/prisma.service';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  let service: ProductsService;
  const createVariantMock = jest.fn();

  beforeEach(async () => {
    createVariantMock.mockReset();

    const prismaMock = {
      orm: {
        public: {
          ProductVariant: {
            create: createVariantMock,
          },
        },
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('calcula el porcentaje de descuento de una variante', () => {
    expect(service.getVariantDiscountPercent(5490, 6490)).toBe(15);
  });

  it('crea una variante válida y retorna el porcentaje de descuento calculado', async () => {
    createVariantMock.mockResolvedValueOnce({
      id: 1,
      productId: 10,
      presentation: '3 kg',
      sku: 'DOG-FOOD-3KG',
      price: 5490,
      previousPrice: 6490,
      stock: 12,
    });

    const result = await service.createVariant({
      productId: 10,
      presentation: '3 kg',
      sku: 'DOG-FOOD-3KG',
      price: 5490,
      previousPrice: 6490,
      stock: 12,
    });

    expect(createVariantMock).toHaveBeenCalledTimes(1);
    expect(result.discountPercent).toBe(15);
  });

  it('rechaza guardar una segunda variante con SKU duplicado con ConflictException', async () => {
    const pgUniqueError = Object.assign(
      new Error(
        'duplicate key value violates unique constraint "ProductVariant_sku_key"',
      ),
      { code: '23505' },
    );
    createVariantMock.mockRejectedValueOnce(pgUniqueError);

    await expect(
      service.createVariant({
        productId: 10,
        presentation: '3 kg',
        sku: 'DOG-FOOD-3KG',
        price: 5490,
        previousPrice: 6490,
        stock: 5,
      }),
    ).rejects.toThrow(ConflictException);
  });
});
