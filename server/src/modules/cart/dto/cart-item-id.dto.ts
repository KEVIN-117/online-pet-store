import { z } from 'zod';

export const cartItemIdParamSchema = z
  .string()
  .trim()
  .regex(/^\d+$/, 'itemId debe ser un entero positivo.')
  .transform((val) => Number.parseInt(val, 10))
  .refine((val) => Number.isSafeInteger(val) && val >= 1, {
    message: 'itemId debe ser un entero positivo.',
  });
