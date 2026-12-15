import { listProductsQuerySchema } from './list-products.dto';

describe('listProductsQuerySchema', () => {
  it('aplica defaults de paginación y ordenamiento', () => {
    const result = listProductsQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        sort: 'relevance',
        page: 1,
        limit: 12,
      });
    }
  });

  it('coacciona enteros y booleanos estrictos correctamente', () => {
    const result = listProductsQuerySchema.safeParse({
      pet_type: 'perro',
      category: 'alimento',
      precio_min: '2000',
      precio_max: '9000',
      in_stock: 'true',
      on_sale: 'false',
      q: 'croquetas',
      sort: 'price_asc',
      page: '2',
      limit: '12',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        pet_type: 'perro',
        category: 'alimento',
        precio_min: 2000,
        precio_max: 9000,
        in_stock: true,
        on_sale: false,
        q: 'croquetas',
        sort: 'price_asc',
        page: 2,
        limit: 12,
      });
    }
  });

  it('rechaza precio_min > precio_max reportando el error en precio_min', () => {
    const result = listProductsQuerySchema.safeParse({
      precio_min: '8000',
      precio_max: '5000',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      expect(fieldErrors.precio_min?.length).toBeGreaterThan(0);
    }
  });

  it('rechaza booleanos inválidos o decimales en precios y trata solo espacios como vacío', () => {
    const badBool = listProductsQuerySchema.safeParse({ in_stock: 'yes' });
    expect(badBool.success).toBe(false);

    const badPrice = listProductsQuerySchema.safeParse({ precio_min: '54.90' });
    expect(badPrice.success).toBe(false);

    const blankSpace = listProductsQuerySchema.safeParse({
      precio_max: '   ',
      page: ' ',
    });
    expect(blankSpace.success).toBe(true);
    if (blankSpace.success) {
      expect(blankSpace.data.precio_max).toBeUndefined();
      expect(blankSpace.data.page).toBe(1);
    }
  });
});
