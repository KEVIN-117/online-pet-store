import { z } from 'zod';

export const updateCartItemSchema = z
  .object({
    quantity: z
      .number({
        invalid_type_error: 'quantity debe ser un entero mayor o igual a 0.',
      })
      .int('quantity debe ser un entero mayor o igual a 0.')
      .min(0, 'quantity no puede ser negativo.'),
  })
  .strip();

export type UpdateCartItemDto = z.infer<typeof updateCartItemSchema>;
