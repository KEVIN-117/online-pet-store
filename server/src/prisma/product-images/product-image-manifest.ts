import { SEED_BRANDS, SEED_PRODUCTS } from '../seed-data';
import type { SeedProduct } from '../interfaces/seed.interface';
import type {
  ImageViewPosition,
  ProductImageManifestEntry,
} from './interfaces/product-images.interface';

interface CategoryPromptTemplate {
  /** Qué tipo de objeto es, para dar contexto al modelo de imagen. */
  kind: string;
  /** Qué mostrar en el primer plano de la vista 2. */
  detail: string;
}

const CATEGORY_TEMPLATES: Readonly<Record<string, CategoryPromptTemplate>> = {
  'alimento-perros': {
    kind: 'a plain unbranded pet food bag or can for dogs',
    detail: 'the dry kibble or wet food texture and its natural ingredients',
  },
  'snacks-perros': {
    kind: 'dog treats arranged next to a plain unbranded pouch',
    detail: 'the shape and texture of the treats',
  },
  'juguetes-perros': {
    kind: 'a dog toy',
    detail: 'the material, stitching and texture of the toy',
  },
  'camas-perros': {
    kind: 'a dog bed or blanket',
    detail: 'the fabric weave, padding and seams',
  },
  'higiene-perros': {
    kind: 'a dog grooming or hygiene product in a plain unlabeled container',
    detail: 'the product texture, bristles or foam, close to the lens',
  },
  'alimento-gatos': {
    kind: 'a plain unbranded cat food bag, pouch or can',
    detail: 'the kibble or pâté texture and its natural ingredients',
  },
  'arena-gatos': {
    kind: 'a cat litter product or litter box',
    detail: 'the granules of litter, or the filter and inner surface',
  },
  'rascadores-gatos': {
    kind: 'a cat toy, tunnel or scratching post',
    detail: 'the sisal rope, plush or fabric texture and its fastenings',
  },
  'higiene-gatos': {
    kind: 'a cat grooming or hygiene product in a plain unlabeled container',
    detail: 'the product texture, blades or foam, close to the lens',
  },
  'alimento-aves': {
    kind: 'a bird product: seed mix, natural wood perch or swing',
    detail: 'the seeds, grain or wood grain and its natural texture',
  },
  'acuarios-peces': {
    kind: 'an aquarium product: fish food flakes or an aquarium filter',
    detail: 'the flakes, carbon granules or the filter body material',
  },
  'habitat-roedores': {
    kind: 'a small rodent habitat product: hay or an exercise wheel',
    detail: 'the hay strands or the surface and structure of the wheel',
  },
};

const FALLBACK_TEMPLATE: CategoryPromptTemplate = {
  kind: 'a pet care product',
  detail: 'the material and texture of the product',
};

const EXCLUSIONS =
  'No logos, no legible text, no brand marks, no labels with writing, no people.';

const VIEW_ALT: Readonly<Record<ImageViewPosition, string>> = {
  1: 'vista principal',
  2: 'detalle',
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripBrands(text: string): string {
  const terms = SEED_BRANDS.flatMap((brand) => [brand.name, brand.slug]);
  const pattern = new RegExp(terms.map(escapeRegExp).join('|'), 'gi');
  return text.replace(pattern, ' ').replace(/\s+/g, ' ').trim();
}

function buildPrompt(
  productName: string,
  categorySlug: string,
  position: ImageViewPosition,
): string {
  const template = CATEGORY_TEMPLATES[categorySlug] ?? FALLBACK_TEMPLATE;
  const subject = `"${productName}" (${template.kind})`;
  if (position === 1) {
    return [
      `Studio product photograph of ${subject}.`,
      'The whole product is visible, centered in a square frame, on a plain light neutral background, with soft diffused lighting and a gentle natural shadow.',
      'Realistic, sharp, high-quality e-commerce photo.',
      EXCLUSIONS,
    ].join(' ');
  }
  return [
    `Close-up macro photograph of ${template.detail} of ${subject}.`,
    'Square frame, shallow depth of field, soft diffused lighting, on a plain light neutral background.',
    'Realistic, sharp, high-quality e-commerce photo.',
    EXCLUSIONS,
  ].join(' ');
}

export function buildProductImageManifest(
  products: readonly SeedProduct[] = SEED_PRODUCTS,
): ProductImageManifestEntry[] {
  const positions: readonly ImageViewPosition[] = [1, 2];
  return products.flatMap((product) => {
    const productName = stripBrands(product.name);
    return positions.map((position) => ({
      slug: product.slug,
      position,
      fileName: `${product.slug}-${position}.webp`,
      alt: `${product.name} — ${VIEW_ALT[position]}`,
      prompt: buildPrompt(productName, product.categorySlug, position),
    }));
  });
}
