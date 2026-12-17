import { z } from 'zod';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const listCategoriesQuerySchema = z.object({
  pet_type: z
    .string()
    .trim()
    .min(1, 'El slug del tipo de mascota es obligatorio')
    .max(80, 'El slug del tipo de mascota es demasiado largo')
    .regex(
      SLUG_PATTERN,
      'El slug del tipo de mascota no tiene un formato válido',
    )
    .optional(),
});

export type ListCategoriesQueryDto = z.infer<typeof listCategoriesQuerySchema>;
