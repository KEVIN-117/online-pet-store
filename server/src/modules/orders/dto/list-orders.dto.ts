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
      .max(50, 'El límite máximo es 50.')
      .default(12),
  })
  .strip();

export type ListOrdersQueryDto = z.infer<typeof listOrdersQuerySchema>;
