import { z } from 'zod';

const PG_INT4_MAX = 2_147_483_647;

export const updateCartItemSchema = z
  .object({
    quantity: z
      .number({
        invalid_type_error: 'quantity debe ser un entero mayor o igual a 0.',
      })
      .int('quantity debe ser un entero mayor o igual a 0.')
      .min(0, 'quantity no puede ser negativo.')
      .max(PG_INT4_MAX, 'quantity supera el máximo permitido.'),
  })
  .strip();

export type UpdateCartItemDto = z.infer<typeof updateCartItemSchema>;
