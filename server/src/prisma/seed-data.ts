import { fakerES as faker } from '@faker-js/faker';
import type {
  SeedBrand,
  SeedCategory,
  SeedCoupon,
  SeedImage,
  SeedPetType,
  SeedProduct,
  SeedVariant,
} from './interfaces/seed.interface';

export const DEFAULT_FAKER_SEED = 20261216;

export const SEED_PET_TYPES: readonly SeedPetType[] = [
  { name: 'Perros', slug: 'perros', active: true },
  { name: 'Gatos', slug: 'gatos', active: true },
  { name: 'Aves', slug: 'aves', active: true },
  { name: 'Peces', slug: 'peces', active: true },
  { name: 'Roedores', slug: 'roedores', active: true },
];

export const SEED_CATEGORIES: readonly SeedCategory[] = [
  {
    name: 'Alimento para Perros',
    slug: 'alimento-perros',
    petTypeSlug: 'perros',
  },
  { name: 'Snacks y Premios', slug: 'snacks-perros', petTypeSlug: 'perros' },
  {
    name: 'Juguetes para Perros',
    slug: 'juguetes-perros',
    petTypeSlug: 'perros',
  },
  { name: 'Camas y Descanso', slug: 'camas-perros', petTypeSlug: 'perros' },
  { name: 'Higiene y Cuidado', slug: 'higiene-perros', petTypeSlug: 'perros' },
  { name: 'Alimento para Gatos', slug: 'alimento-gatos', petTypeSlug: 'gatos' },
  { name: 'Arena y Sanitarios', slug: 'arena-gatos', petTypeSlug: 'gatos' },
  {
    name: 'Rascadores y Juguetes',
    slug: 'rascadores-gatos',
    petTypeSlug: 'gatos',
  },
  { name: 'Higiene Felina', slug: 'higiene-gatos', petTypeSlug: 'gatos' },
  {
    name: 'Alimento y Jaulas para Aves',
    slug: 'alimento-aves',
    petTypeSlug: 'aves',
  },
  {
    name: 'Acuarios y Alimento para Peces',
    slug: 'acuarios-peces',
    petTypeSlug: 'peces',
  },
  {
    name: 'Heno y Hábitat para Roedores',
    slug: 'habitat-roedores',
    petTypeSlug: 'roedores',
  },
];

export const SEED_BRANDS: readonly SeedBrand[] = [
  { name: 'NutriPaws', slug: 'nutripaws' },
  { name: 'VitalCan', slug: 'vitalcan' },
  { name: 'MiauCare', slug: 'miaucare' },
  { name: 'PawPlay', slug: 'pawplay' },
  { name: 'CleanFur', slug: 'cleanfur' },
  { name: 'CozyPet', slug: 'cozypet' },
  { name: 'AquaLife', slug: 'aqualife' },
  { name: 'BioWing', slug: 'biowing' },
];

const CATEGORY_GENERATION_SPECS: ReadonlyArray<{
  categorySlug: string;
  petTypeSlug: string;
  skuPrefix: string;
  brandSlugs: readonly string[];
  titles: readonly string[];
  presentations: readonly string[];
  priceRangeCents: readonly [number, number];
  count: number;
}> = [
  {
    categorySlug: 'alimento-perros',
    petTypeSlug: 'perros',
    skuPrefix: 'DOG-ALI',
    brandSlugs: ['nutripaws', 'vitalcan'],
    titles: [
      'Croquetas cachorro raza mediana',
      'Alimento hipoalergénico salmón y arroz',
      'Alimento húmedo estofado de res para perro',
    ],
    presentations: ['2 kg', '7.5 kg', '15 kg'],
    priceRangeCents: [1290, 6890],
    count: 3,
  },
  {
    categorySlug: 'snacks-perros',
    petTypeSlug: 'perros',
    skuPrefix: 'DOG-SNK',
    brandSlugs: ['nutripaws', 'vitalcan'],
    titles: [
      'Snacks dentales menta y clorofila',
      'Galletas horneadas de avena y manzana',
      'Tiras deshidratadas de pechuga de pollo',
    ],
    presentations: ['120 g', '250 g', '500 g'],
    priceRangeCents: [590, 2290],
    count: 3,
  },
  {
    categorySlug: 'juguetes-perros',
    petTypeSlug: 'perros',
    skuPrefix: 'DOG-TOY',
    brandSlugs: ['pawplay'],
    titles: [
      'Cuerda trenzada de algodón para tiro',
      'Pelota interactiva dispensadora de premios',
    ],
    presentations: ['Talla S', 'Talla M', 'Talla L'],
    priceRangeCents: [750, 1890],
    count: 2,
  },
  {
    categorySlug: 'camas-perros',
    petTypeSlug: 'perros',
    skuPrefix: 'DOG-BED',
    brandSlugs: ['cozypet'],
    titles: [
      'Cama ortopédica con funda lavable',
      'Manta térmica reversible de felpa',
    ],
    presentations: ['Mediana', 'Grande'],
    priceRangeCents: [1490, 6290],
    count: 2,
  },
  {
    categorySlug: 'higiene-perros',
    petTypeSlug: 'perros',
    skuPrefix: 'DOG-HIG',
    brandSlugs: ['cleanfur'],
    titles: [
      'Shampoo hidratante de avena y aloe vera',
      'Cepillo carda autolimpiante para pelaje',
    ],
    presentations: ['250 ml', '500 ml'],
    priceRangeCents: [890, 1790],
    count: 2,
  },
  {
    categorySlug: 'alimento-gatos',
    petTypeSlug: 'gatos',
    skuPrefix: 'CAT-ALI',
    brandSlugs: ['miaucare', 'nutripaws'],
    titles: [
      'Alimento seco para gato esterilizado',
      'Croquetas gatito crecimiento saludable',
      'Paté gourmet de atún y salmón para gato',
      'Alimento control bolas de pelo para gato',
    ],
    presentations: ['1 kg', '3 kg', '7.5 kg'],
    priceRangeCents: [790, 5990],
    count: 4,
  },
  {
    categorySlug: 'arena-gatos',
    petTypeSlug: 'gatos',
    skuPrefix: 'CAT-ARE',
    brandSlugs: ['miaucare', 'cozypet', 'cleanfur'],
    titles: [
      'Arenero cerrado con filtro de carbón',
      'Arena ecológica biodegradable de tofu',
    ],
    presentations: ['6 L', '10 L', 'Estándar'],
    priceRangeCents: [1490, 4690],
    count: 2,
  },
  {
    categorySlug: 'rascadores-gatos',
    petTypeSlug: 'gatos',
    skuPrefix: 'CAT-RAS',
    brandSlugs: ['pawplay', 'cozypet'],
    titles: [
      'Varita interactiva con plumas y cascabel',
      'Túnel plegable crujiente para gato',
    ],
    presentations: ['Estándar', 'Deluxe'],
    priceRangeCents: [890, 2690],
    count: 2,
  },
  {
    categorySlug: 'higiene-gatos',
    petTypeSlug: 'gatos',
    skuPrefix: 'CAT-HIG',
    brandSlugs: ['cleanfur'],
    titles: [
      'Espuma limpiadora en seco para gatos',
      'Cortaúñas de precisión con tope de seguridad',
    ],
    presentations: ['150 ml', '300 ml'],
    priceRangeCents: [850, 1990],
    count: 2,
  },
  {
    categorySlug: 'alimento-aves',
    petTypeSlug: 'aves',
    skuPrefix: 'AVE-PRO',
    brandSlugs: ['biowing'],
    titles: [
      'Mezcla premium de semillas para periquitos',
      'Columpio natural de madera y percha mineral',
    ],
    presentations: ['500 g', '1.5 kg'],
    priceRangeCents: [550, 1590],
    count: 2,
  },
  {
    categorySlug: 'acuarios-peces',
    petTypeSlug: 'peces',
    skuPrefix: 'PEC-PRO',
    brandSlugs: ['aqualife'],
    titles: [
      'Alimento en escamas multivitamínico para peces',
      'Filtro interno silencioso con carbón activo',
    ],
    presentations: ['Compacto', 'Estándar'],
    priceRangeCents: [690, 3490],
    count: 2,
  },
  {
    categorySlug: 'habitat-roedores',
    petTypeSlug: 'roedores',
    skuPrefix: 'ROE-PRO',
    brandSlugs: ['biowing', 'pawplay'],
    titles: [
      'Heno natural Timothy de primer corte',
      'Rueda silenciosa con soporte para hámster',
    ],
    presentations: ['500 g', '1.5 kg'],
    priceRangeCents: [790, 2190],
    count: 2,
  },
];

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function placeholderImages(slug: string, name: string): SeedImage[] {
  return [
    {
      url: `/images/products/${slug}-1.svg`,
      alt: `${name} — vista principal`,
      position: 0,
    },
    {
      url: `/images/products/${slug}-2.svg`,
      alt: `${name} — detalle del empaque`,
      position: 1,
    },
  ];
}

function createShowcaseProducts(): SeedProduct[] {
  return [
    {
      name: 'Alimento seco para perro adulto',
      slug: 'alimento-seco-perro-adulto',
      description:
        'Nutrición balanceada con proteína de pollo real, omega 3 y prebióticos para perros adultos de todas las razas.',
      brandSlug: 'nutripaws',
      categorySlug: 'alimento-perros',
      petTypeSlug: 'perros',
      rating: 5,
      active: true,
      variants: [
        { presentation: '3 kg', sku: 'NP-DOG-ADU-3KG', price: 1690, stock: 24 },
        {
          presentation: '7.5 kg',
          sku: 'NP-DOG-ADU-7KG',
          price: 3490,
          previousPrice: 3990,
          stock: 15,
        },
        {
          presentation: '15 kg',
          sku: 'NP-DOG-ADU-15KG',
          price: 5490,
          previousPrice: 6490,
          stock: 12,
        },
      ],
      images: placeholderImages(
        'alimento-seco-perro-adulto',
        'Alimento seco para perro adulto',
      ),
    },
    {
      name: 'Arena aglomerante para gato 10 L',
      slug: 'arena-aglomerante-gato',
      description:
        'Bentonita natural ultra aglomerante con carbón activado, libre de polvo y control de olores por 30 días.',
      brandSlug: 'miaucare',
      categorySlug: 'arena-gatos',
      petTypeSlug: 'gatos',
      rating: 4,
      active: true,
      variants: [
        { presentation: '5 L', sku: 'MC-ARE-AGL-5L', price: 1090, stock: 28 },
        { presentation: '10 L', sku: 'MC-ARE-AGL-10L', price: 1850, stock: 20 },
        {
          presentation: '20 L',
          sku: 'MC-ARE-AGL-20L',
          price: 3390,
          previousPrice: 3690,
          stock: 7,
        },
      ],
      images: placeholderImages(
        'arena-aglomerante-gato',
        'Arena aglomerante para gato 10 L',
      ),
    },
    {
      name: 'Rascador torre de 3 niveles',
      slug: 'rascador-torre-3-niveles',
      description:
        'Postes revestidos en sisal natural, cueva acogedora y plataformas acolchadas con pompón colgante.',
      brandSlug: 'cozypet',
      categorySlug: 'rascadores-gatos',
      petTypeSlug: 'gatos',
      rating: 5,
      active: true,
      variants: [
        {
          presentation: 'Arena / Beige',
          sku: 'CP-RAS-3NV-BEI',
          price: 7900,
          stock: 8,
        },
        {
          presentation: 'Gris Grafito',
          sku: 'CP-RAS-3NV-GRI',
          price: 7900,
          previousPrice: 8900,
          stock: 5,
        },
      ],
      images: placeholderImages(
        'rascador-torre-3-niveles',
        'Rascador torre de 3 niveles',
      ),
    },
    {
      name: 'Juguete mordedor de caucho natural',
      slug: 'juguete-mordedor-caucho-natural',
      description:
        'Mordedor resistente de caucho natural no tóxico, rellenable con premios para estimulación mental.',
      brandSlug: 'pawplay',
      categorySlug: 'juguetes-perros',
      petTypeSlug: 'perros',
      rating: 4,
      active: true,
      variants: [
        {
          presentation: 'Talla M',
          sku: 'PP-TOY-CAU-M',
          price: 1290,
          stock: 25,
        },
        {
          presentation: 'Talla L',
          sku: 'PP-TOY-CAU-L',
          price: 1690,
          stock: 14,
        },
      ],
      images: placeholderImages(
        'juguete-mordedor-caucho-natural',
        'Juguete mordedor de caucho natural',
      ),
    },
  ];
}

export function buildSeedProducts(
  seed = DEFAULT_FAKER_SEED,
): readonly SeedProduct[] {
  faker.seed(seed);

  const products: SeedProduct[] = createShowcaseProducts();
  const seenSlugs = new Set<string>(products.map((p) => p.slug));
  const seenSkus = new Set<string>(
    products.flatMap((p) => p.variants.map((v) => v.sku)),
  );

  for (const spec of CATEGORY_GENERATION_SPECS) {
    for (let i = 0; i < spec.count; i++) {
      const name = spec.titles[i] ?? faker.commerce.productName();
      let slug = slugify(name);
      while (seenSlugs.has(slug)) {
        slug = `${slug}-${faker.string.alphanumeric({ length: 4, casing: 'lower' })}`;
      }
      seenSlugs.add(slug);

      const brandSlug = faker.helpers.arrayElement(spec.brandSlugs);
      const [minPrice, maxPrice] = spec.priceRangeCents;
      const basePrice =
        Math.round(faker.number.int({ min: minPrice, max: maxPrice }) / 10) *
        10;

      const variants: SeedVariant[] = spec.presentations.map(
        (presentation, variantIdx) => {
          let sku = `${spec.skuPrefix}-${faker.string.alphanumeric({ length: 6, casing: 'upper' })}`;
          while (seenSkus.has(sku)) {
            sku = `${spec.skuPrefix}-${faker.string.alphanumeric({ length: 6, casing: 'upper' })}`;
          }
          seenSkus.add(sku);

          const scaledPrice =
            basePrice +
            variantIdx * faker.number.int({ min: 30, max: 90 }) * 10;
          const hasDiscount = faker.datatype.boolean({ probability: 0.35 });
          const previousPrice = hasDiscount
            ? scaledPrice + faker.number.int({ min: 20, max: 100 }) * 10
            : undefined;

          // La primera variante siempre tiene stock > 0; las secundarias pueden probar estado "Agotado"
          const stock =
            variantIdx === 0
              ? faker.number.int({ min: 8, max: 35 })
              : faker.datatype.boolean({ probability: 0.15 })
                ? 0
                : faker.number.int({ min: 4, max: 24 });

          return {
            presentation,
            sku,
            price: scaledPrice,
            ...(previousPrice !== undefined ? { previousPrice } : {}),
            stock,
          };
        },
      );

      products.push({
        name,
        slug,
        description: `${name}. ${faker.commerce.productDescription()}`,
        brandSlug,
        categorySlug: spec.categorySlug,
        petTypeSlug: spec.petTypeSlug,
        rating: faker.number.int({ min: 4, max: 5 }),
        active: true,
        variants,
        images: placeholderImages(slug, name),
      });
    }
  }

  // 1 producto inactivo para probar filtrado de catálogo y carrito
  products.push({
    name: 'Collar edición limitada temporada anterior',
    slug: 'collar-edicion-limitada-temporada-anterior',
    description:
      'Producto descontinuado incluido inactivo para pruebas de visibilidad en catálogo y carrito.',
    brandSlug: 'cozypet',
    categorySlug: 'higiene-perros',
    petTypeSlug: 'perros',
    rating: 4,
    active: false,
    variants: [
      { presentation: 'Talla S', sku: 'CP-COL-DIS-S', price: 990, stock: 0 },
      { presentation: 'Talla M', sku: 'CP-COL-DIS-M', price: 1090, stock: 0 },
    ],
    images: placeholderImages(
      'collar-edicion-limitada-temporada-anterior',
      'Collar edición limitada temporada anterior',
    ),
  });

  return products;
}

export const SEED_PRODUCTS: readonly SeedProduct[] = buildSeedProducts();

export const SEED_COUPONS: readonly SeedCoupon[] = [
  {
    code: 'BIENVENIDO10',
    type: 'percent',
    value: 10,
    minPurchase: 3000,
    maxUses: 500,
    active: true,
    startsAt: new Date('2026-01-01T00:00:00Z'),
    expiresAt: new Date('2028-12-31T23:59:59Z'),
  },
  {
    code: 'PETSHOP500',
    type: 'fixed',
    value: 500,
    minPurchase: 2500,
    maxUses: 200,
    active: true,
    startsAt: new Date('2026-01-01T00:00:00Z'),
    expiresAt: new Date('2028-12-31T23:59:59Z'),
  },
  {
    code: 'VENCIDO2025',
    type: 'percent',
    value: 20,
    minPurchase: 0,
    maxUses: 100,
    active: true,
    startsAt: new Date('2025-01-01T00:00:00Z'),
    expiresAt: new Date('2025-12-31T23:59:59Z'),
  },
];
