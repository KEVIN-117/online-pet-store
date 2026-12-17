import { listCategoriesQuerySchema } from './list-categories.dto';

describe('listCategoriesQuerySchema', () => {
  it('acepta la consulta sin pet_type', () => {
    const result = listCategoriesQuerySchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('acepta un slug válido de tipo de mascota', () => {
    const result = listCategoriesQuerySchema.safeParse({ pet_type: 'perro' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.pet_type).toBe('perro');
    }
  });

  it.each(['Perro', 'per ro', 'perro!', '', 'a'.repeat(81)])(
    'rechaza el slug inválido %j',
    (value) => {
      const result = listCategoriesQuerySchema.safeParse({ pet_type: value });
      expect(result.success).toBe(false);
    },
  );
});
