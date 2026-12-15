import { UnprocessableEntityException } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

describe('ZodValidationPipe', () => {
  const schema = z
    .object({
      precio_min: z.coerce.number().int().min(0).optional(),
      precio_max: z.coerce.number().int().min(0).optional(),
    })
    .refine(
      (data) =>
        data.precio_min === undefined ||
        data.precio_max === undefined ||
        data.precio_min <= data.precio_max,
      {
        message: 'precio_min no puede ser mayor que precio_max',
        path: ['precio_min'],
      },
    );

  const pipe = new ZodValidationPipe(schema);

  it('retorna el valor parseado cuando el esquema es válido', () => {
    expect(pipe.transform({ precio_min: '1000', precio_max: '5000' })).toEqual({
      precio_min: 1000,
      precio_max: 5000,
    });
  });

  it('lanza UnprocessableEntityException (422) con errores agrupados por campo', () => {
    try {
      pipe.transform({ precio_min: '8000', precio_max: '5000' });
      fail('Debió lanzar UnprocessableEntityException');
    } catch (error) {
      expect(error).toBeInstanceOf(UnprocessableEntityException);
      const response = (error as UnprocessableEntityException).getResponse();
      expect(response).toEqual({
        statusCode: 422,
        message: 'Validation failed',
        errors: {
          precio_min: ['precio_min no puede ser mayor que precio_max'],
        },
      });
    }
  });
});
