import { z } from 'zod';

const PG_INT4_MAX = 2_147_483_647;

export const cartItemIdParamSchema = z
  .string()
  .trim()
  .regex(/^\d+$/, 'itemId debe ser un entero positivo.')
  .transform((val) => Number.parseInt(val, 10))
  .refine(
    (val) => Number.isSafeInteger(val) && val >= 1 && val <= PG_INT4_MAX,
    {
      message: 'itemId debe ser un entero positivo válido.',
    },
  );
