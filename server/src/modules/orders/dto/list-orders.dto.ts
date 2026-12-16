import { z } from 'zod';

export const listOrdersQuerySchema = z
  .object({
    page: z.coerce
      .number()
      .int()
      .min(1, 'La página debe ser mayor o igual a 1.')
      .default(1),
    limit: z.coerce
      .number()
      .int()
      .min(1, 'El límite debe ser mayor o igual a 1.')
      .max(48, 'El límite máximo es 48.')
      .default(12),
  })
  .strip();

export const orderIdParamSchema = z.coerce
  .number({
    invalid_type_error:
      'El identificador del pedido debe ser un entero positivo.',
  })
  .int('El identificador del pedido debe ser un entero positivo.')
  .min(1, 'El identificador del pedido debe ser un entero positivo.');

export type ListOrdersQueryDto = z.infer<typeof listOrdersQuerySchema>;
