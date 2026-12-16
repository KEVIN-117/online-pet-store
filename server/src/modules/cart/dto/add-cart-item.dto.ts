import { z } from 'zod';

const PG_INT4_MAX = 2_147_483_647;

export const addCartItemSchema = z
  .object({
    variantId: z
      .number({ invalid_type_error: 'variantId debe ser un entero positivo.' })
      .int('variantId debe ser un entero positivo.')
      .min(1, 'variantId debe ser un entero positivo.')
      .max(PG_INT4_MAX, 'variantId supera el máximo permitido.'),
    quantity: z
      .number({
        invalid_type_error: 'quantity debe ser un entero mayor o igual a 1.',
      })
      .int('quantity debe ser un entero mayor o igual a 1.')
      .min(1, 'quantity debe ser al menos 1.')
      .max(PG_INT4_MAX, 'quantity supera el máximo permitido.'),
  })
  .strip();

export type AddCartItemDto = z.infer<typeof addCartItemSchema>;
