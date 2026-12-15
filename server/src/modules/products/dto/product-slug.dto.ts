import { z } from 'zod';

export const productSlugParamSchema = z
  .string()
  .trim()
  .min(1, 'El slug del producto es obligatorio')
  .max(150, 'El slug del producto es demasiado largo');
