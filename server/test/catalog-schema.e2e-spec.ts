import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaModule } from '../src/app/core/prisma/prisma.module';
import { PrismaService } from '../src/app/core/prisma/prisma.service';
import { ProductsModule } from '../src/modules/products/products.module';
import { ProductsService } from '../src/modules/products/products.service';

const describeWithDb = process.env['DATABASE_URL'] ? describe : describe.skip;

describeWithDb('Catalog Schema & Uniqueness (e2e)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;
  let productsService: ProductsService;
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  let createdProductId: number | null = null;
  let createdCategoryId: number | null = null;
  let createdBrandId: number | null = null;
  let createdPetTypeId: number | null = null;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [PrismaModule, ProductsModule],
    }).compile();

    prisma = moduleRef.get(PrismaService);
    productsService = moduleRef.get(ProductsService);
  });

  afterAll(async () => {
    if (createdProductId !== null) {
      await prisma.orm.public.Product.where({ id: createdProductId }).delete();
    }
    if (createdCategoryId !== null) {
      await prisma.orm.public.Category.where({
        id: createdCategoryId,
      }).delete();
    }
    if (createdBrandId !== null) {
      await prisma.orm.public.Brand.where({ id: createdBrandId }).delete();
    }
    if (createdPetTypeId !== null) {
      await prisma.orm.public.PetType.where({ id: createdPetTypeId }).delete();
    }
    await moduleRef.close();
  });

  it('crea entidades del catálogo y rechaza SKU duplicado por unicidad en DB', async () => {
    const petType = await prisma.orm.public.PetType.create({
      name: 'Perro',
      slug: `perro-${suffix}`,
      active: true,
    });
    createdPetTypeId = petType.id;

    const category = await prisma.orm.public.Category.create({
      name: 'Alimento Seco',
      slug: `alimento-seco-${suffix}`,
      petTypeId: petType.id,
    });
    createdCategoryId = category.id;

    const brand = await prisma.orm.public.Brand.create({
      name: 'PetChoice',
      slug: `petchoice-${suffix}`,
    });
    createdBrandId = brand.id;

    const product = await prisma.orm.public.Product.create({
      name: 'Croquetas Adulto',
      slug: `croquetas-adulto-${suffix}`,
      description: 'Alimento balanceado para perro adulto',
      brandId: brand.id,
      categoryId: category.id,
      petTypeId: petType.id,
      rating: 480,
      active: true,
    });
    createdProductId = product.id;

    await prisma.orm.public.ProductImage.create({
      productId: product.id,
      url: 'https://cdn.petshop.local/croquetas-adulto.jpg',
      alt: 'Bolsa de croquetas adulto',
      position: 0,
    });

    const duplicateSku = `SKU-CROQ-3KG-${suffix}`;
    const firstVariant = await productsService.createVariant({
      productId: product.id,
      presentation: '3 kg',
      sku: duplicateSku,
      price: 5490,
      previousPrice: 6490,
      stock: 10,
    });

    expect(firstVariant.sku).toBe(duplicateSku);
    expect(firstVariant.discountPercent).toBe(15);

    await expect(
      productsService.createVariant({
        productId: product.id,
        presentation: '3 kg duplicado',
        sku: duplicateSku,
        price: 5490,
        previousPrice: 6490,
        stock: 5,
      }),
    ).rejects.toThrow(ConflictException);
  });
});
