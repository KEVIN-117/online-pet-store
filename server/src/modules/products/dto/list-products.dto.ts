import { z } from 'zod';

const strictQueryBoolean = z.preprocess((val) => {
  if (val === undefined || val === null || val === '') {
    return undefined;
  }
  if (val === true || val === 'true') {
    return true;
  }
  if (val === false || val === 'false') {
    return false;
  }
  return val;
}, z.boolean().optional());

const optionalIntParam = z.preprocess((val) => {
  if (val === undefined || val === null) {
    return undefined;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed === '') {
      return undefined;
    }
    if (!/^\d+$/.test(trimmed)) {
      return val;
    }
    return Number(trimmed);
  }
  return val;
}, z.number().int().min(0).optional());

const positiveIntParam = (defaultValue: number, max?: number) => {
  let schema = z.number().int().min(1);
  if (max !== undefined) {
    schema = schema.max(max);
  }
  return z.preprocess((val) => {
    if (val === undefined || val === null) {
      return defaultValue;
    }
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed === '') {
        return defaultValue;
      }
      if (!/^\d+$/.test(trimmed)) {
        return val;
      }
      return Number(trimmed);
    }
    return val;
  }, schema);
};

export const PRODUCT_SORT_OPTIONS = [
  'relevance',
  'price_asc',
  'price_desc',
  'rating_desc',
  'bestsellers',
] as const;

export type ProductSortOption = (typeof PRODUCT_SORT_OPTIONS)[number];

export const listProductsQuerySchema = z
  .object({
    pet_type: z.string().trim().min(1).max(80).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    precio_min: optionalIntParam,
    precio_max: optionalIntParam,
    in_stock: strictQueryBoolean,
    on_sale: strictQueryBoolean,
    q: z.string().trim().min(1).max(100).optional(),
    sort: z.enum(PRODUCT_SORT_OPTIONS).default('relevance'),
    page: positiveIntParam(1),
    limit: positiveIntParam(12, 48),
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

export type ListProductsQueryDto = z.infer<typeof listProductsQuerySchema>;
