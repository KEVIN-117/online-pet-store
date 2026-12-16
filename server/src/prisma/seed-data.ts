import type {
  SeedBrand,
  SeedCategory,
  SeedCoupon,
  SeedPetType,
  SeedProduct,
} from './interfaces/seed.interface';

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

function placeholderImages(slug: string, name: string) {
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

export const SEED_PRODUCTS: readonly SeedProduct[] = [
  // --- PERROS: Alimento (4) ---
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
    name: 'Croquetas cachorro raza mediana',
    slug: 'croquetas-cachorro-raza-mediana',
    description:
      'Fórmula rica en DHA, calcio y proteínas altamente digestibles para acompañar el crecimiento de cachorros.',
    brandSlug: 'vitalcan',
    categorySlug: 'alimento-perros',
    petTypeSlug: 'perros',
    rating: 5,
    active: true,
    variants: [
      { presentation: '2 kg', sku: 'VC-DOG-PUP-2KG', price: 1450, stock: 18 },
      {
        presentation: '8 kg',
        sku: 'VC-DOG-PUP-8KG',
        price: 4290,
        previousPrice: 4790,
        stock: 10,
      },
    ],
    images: placeholderImages(
      'croquetas-cachorro-raza-mediana',
      'Croquetas cachorro raza mediana',
    ),
  },
  {
    name: 'Alimento hipoalergénico salmón y arroz',
    slug: 'alimento-hipoalergenico-salmon-arroz',
    description:
      'Receta libre de granos pesados, formulada con salmón fresco para perros con piel o digestión sensible.',
    brandSlug: 'nutripaws',
    categorySlug: 'alimento-perros',
    petTypeSlug: 'perros',
    rating: 4,
    active: true,
    variants: [
      { presentation: '3 kg', sku: 'NP-DOG-SAL-3KG', price: 2290, stock: 14 },
      {
        presentation: '12 kg',
        sku: 'NP-DOG-SAL-12KG',
        price: 6890,
        previousPrice: 7490,
        stock: 6,
      },
    ],
    images: placeholderImages(
      'alimento-hipoalergenico-salmon-arroz',
      'Alimento hipoalergénico salmón y arroz',
    ),
  },
  {
    name: 'Alimento húmedo estofado de res para perro',
    slug: 'alimento-humedo-estofado-res-perro',
    description:
      'Trozos tiernos de carne de res en salsa natural sin conservantes artificiales.',
    brandSlug: 'vitalcan',
    categorySlug: 'alimento-perros',
    petTypeSlug: 'perros',
    rating: 4,
    active: true,
    variants: [
      {
        presentation: 'Pack x3 (340 g)',
        sku: 'VC-DOG-WET-3PK',
        price: 990,
        stock: 30,
      },
      {
        presentation: 'Pack x6 (340 g)',
        sku: 'VC-DOG-WET-6PK',
        price: 1850,
        previousPrice: 1980,
        stock: 16,
      },
    ],
    images: placeholderImages(
      'alimento-humedo-estofado-res-perro',
      'Alimento húmedo estofado de res para perro',
    ),
  },

  // --- PERROS: Snacks (3) ---
  {
    name: 'Snacks dentales menta y clorofila',
    slug: 'snacks-dentales-menta-clorofila',
    description:
      'Barritas masticables con textura estriada que ayudan a reducir el sarro y refrescan el aliento.',
    brandSlug: 'vitalcan',
    categorySlug: 'snacks-perros',
    petTypeSlug: 'perros',
    rating: 5,
    active: true,
    variants: [
      {
        presentation: '7 unidades',
        sku: 'VC-SNK-DEN-7U',
        price: 650,
        stock: 35,
      },
      {
        presentation: '28 unidades',
        sku: 'VC-SNK-DEN-28U',
        price: 2190,
        previousPrice: 2490,
        stock: 14,
      },
    ],
    images: placeholderImages(
      'snacks-dentales-menta-clorofila',
      'Snacks dentales menta y clorofila',
    ),
  },
  {
    name: 'Galletas horneadas de avena y manzana',
    slug: 'galletas-horneadas-avena-manzana',
    description:
      'Premios naturales horneados lentamente, ideales para entrenamiento diario.',
    brandSlug: 'nutripaws',
    categorySlug: 'snacks-perros',
    petTypeSlug: 'perros',
    rating: 4,
    active: true,
    variants: [
      { presentation: '250 g', sku: 'NP-SNK-AVE-250', price: 590, stock: 28 },
      { presentation: '500 g', sku: 'NP-SNK-AVE-500', price: 1050, stock: 19 },
    ],
    images: placeholderImages(
      'galletas-horneadas-avena-manzana',
      'Galletas horneadas de avena y manzana',
    ),
  },
  {
    name: 'Tiras deshidratadas de pechuga de pollo',
    slug: 'tiras-deshidratadas-pechuga-pollo',
    description:
      '100 % pechuga de pollo deshidratada al aire, alto aporte proteico y bajo contenido graso.',
    brandSlug: 'nutripaws',
    categorySlug: 'snacks-perros',
    petTypeSlug: 'perros',
    rating: 5,
    active: true,
    variants: [
      { presentation: '120 g', sku: 'NP-SNK-POL-120', price: 790, stock: 22 },
      {
        presentation: '300 g',
        sku: 'NP-SNK-POL-300',
        price: 1790,
        previousPrice: 1990,
        stock: 0,
      },
    ],
    images: placeholderImages(
      'tiras-deshidratadas-pechuga-pollo',
      'Tiras deshidratadas de pechuga de pollo',
    ),
  },

  // --- PERROS: Juguetes (3) ---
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
      { presentation: 'Talla M', sku: 'PP-TOY-CAU-M', price: 1290, stock: 25 },
      { presentation: 'Talla L', sku: 'PP-TOY-CAU-L', price: 1690, stock: 14 },
    ],
    images: placeholderImages(
      'juguete-mordedor-caucho-natural',
      'Juguete mordedor de caucho natural',
    ),
  },
  {
    name: 'Cuerda trenzada de algodón para tiro',
    slug: 'cuerda-trenzada-algodon-tiro',
    description:
      'Cuerda gruesa de algodón natural con doble nudo, perfecta para juegos interactivos.',
    brandSlug: 'pawplay',
    categorySlug: 'juguetes-perros',
    petTypeSlug: 'perros',
    rating: 4,
    active: true,
    variants: [
      { presentation: '35 cm', sku: 'PP-TOY-CUE-35', price: 750, stock: 30 },
      { presentation: '55 cm', sku: 'PP-TOY-CUE-55', price: 1090, stock: 17 },
    ],
    images: placeholderImages(
      'cuerda-trenzada-algodon-tiro',
      'Cuerda trenzada de algodón para tiro',
    ),
  },
  {
    name: 'Pelota interactiva dispensadora de premios',
    slug: 'pelota-interactiva-dispensadora-premios',
    description:
      'Pelota con laberinto interno que libera croquetas mientras tu perro juega y reduce la ansiedad.',
    brandSlug: 'pawplay',
    categorySlug: 'juguetes-perros',
    petTypeSlug: 'perros',
    rating: 5,
    active: true,
    variants: [
      {
        presentation: 'Diámetro 8 cm',
        sku: 'PP-TOY-PEL-8',
        price: 1150,
        stock: 20,
      },
      {
        presentation: 'Diámetro 11 cm',
        sku: 'PP-TOY-PEL-11',
        price: 1490,
        previousPrice: 1690,
        stock: 11,
      },
    ],
    images: placeholderImages(
      'pelota-interactiva-dispensadora-premios',
      'Pelota interactiva dispensadora de premios',
    ),
  },

  // --- PERROS: Camas y Descanso (2) ---
  {
    name: 'Cama ortopédica con funda lavable',
    slug: 'cama-ortopedica-funda-lavable',
    description:
      'Espuma viscoelástica de alta densidad que protege articulaciones, con funda desenfundable lavable.',
    brandSlug: 'cozypet',
    categorySlug: 'camas-perros',
    petTypeSlug: 'perros',
    rating: 5,
    active: true,
    variants: [
      {
        presentation: 'Mediana (75x55 cm)',
        sku: 'CP-BED-ORT-M',
        price: 4590,
        previousPrice: 5290,
        stock: 9,
      },
      {
        presentation: 'Grande (100x70 cm)',
        sku: 'CP-BED-ORT-L',
        price: 6290,
        previousPrice: 6990,
        stock: 5,
      },
    ],
    images: placeholderImages(
      'cama-ortopedica-funda-lavable',
      'Cama ortopédica con funda lavable',
    ),
  },
  {
    name: 'Manta térmica reversible de felpa',
    slug: 'manta-termica-reversible-felpa',
    description:
      'Manta suave y abrigadora de microfibra reversible para proteger sillones y camas.',
    brandSlug: 'cozypet',
    categorySlug: 'camas-perros',
    petTypeSlug: 'perros',
    rating: 4,
    active: true,
    variants: [
      {
        presentation: '80x100 cm',
        sku: 'CP-MAN-FEL-M',
        price: 1490,
        stock: 18,
      },
      {
        presentation: '120x150 cm',
        sku: 'CP-MAN-FEL-L',
        price: 2190,
        stock: 12,
      },
    ],
    images: placeholderImages(
      'manta-termica-reversible-felpa',
      'Manta térmica reversible de felpa',
    ),
  },

  // --- PERROS: Higiene y Cuidado (2) ---
  {
    name: 'Shampoo hidratante de avena y aloe vera',
    slug: 'shampoo-hidratante-avena-aloe',
    description:
      'Limpieza suave sin sulfatos ni parabenos que calma la piel sensible y deja brillo natural.',
    brandSlug: 'cleanfur',
    categorySlug: 'higiene-perros',
    petTypeSlug: 'perros',
    rating: 5,
    active: true,
    variants: [
      { presentation: '250 ml', sku: 'CF-SHP-AVE-250', price: 950, stock: 26 },
      {
        presentation: '500 ml',
        sku: 'CF-SHP-AVE-500',
        price: 1590,
        previousPrice: 1790,
        stock: 14,
      },
    ],
    images: placeholderImages(
      'shampoo-hidratante-avena-aloe',
      'Shampoo hidratante de avena y aloe vera',
    ),
  },
  {
    name: 'Cepillo carda autolimpiante para pelaje',
    slug: 'cepillo-carda-autolimpiante-pelaje',
    description:
      'Cerdas de acero con puntas protegidas y botón de liberación rápida para retirar el pelo muerto.',
    brandSlug: 'cleanfur',
    categorySlug: 'higiene-perros',
    petTypeSlug: 'perros',
    rating: 4,
    active: true,
    variants: [
      {
        presentation: 'Pelo corto',
        sku: 'CF-CEP-AUT-C',
        price: 1350,
        stock: 16,
      },
      {
        presentation: 'Pelo largo',
        sku: 'CF-CEP-AUT-L',
        price: 1490,
        stock: 13,
      },
    ],
    images: placeholderImages(
      'cepillo-carda-autolimpiante-pelaje',
      'Cepillo carda autolimpiante para pelaje',
    ),
  },

  // --- GATOS: Alimento (4) ---
  {
    name: 'Alimento seco para gato esterilizado',
    slug: 'alimento-seco-gato-esterilizado',
    description:
      'Control de peso y cuidado del tracto urinario con L-carnitina y proteínas magras de pavo.',
    brandSlug: 'miaucare',
    categorySlug: 'alimento-gatos',
    petTypeSlug: 'gatos',
    rating: 5,
    active: true,
    variants: [
      { presentation: '1.5 kg', sku: 'MC-CAT-EST-15', price: 1590, stock: 22 },
      {
        presentation: '3 kg',
        sku: 'MC-CAT-EST-3KG',
        price: 2890,
        previousPrice: 3290,
        stock: 16,
      },
      {
        presentation: '7.5 kg',
        sku: 'MC-CAT-EST-7KG',
        price: 5990,
        previousPrice: 6590,
        stock: 8,
      },
    ],
    images: placeholderImages(
      'alimento-seco-gato-esterilizado',
      'Alimento seco para gato esterilizado',
    ),
  },
  {
    name: 'Croquetas gatito crecimiento saludable',
    slug: 'croquetas-gatito-crecimiento-saludable',
    description:
      'Croquetas pequeñas con taurina, vitaminas y calostro para gatitos de 2 a 12 meses.',
    brandSlug: 'miaucare',
    categorySlug: 'alimento-gatos',
    petTypeSlug: 'gatos',
    rating: 5,
    active: true,
    variants: [
      { presentation: '1 kg', sku: 'MC-CAT-KIT-1KG', price: 1190, stock: 20 },
      { presentation: '3 kg', sku: 'MC-CAT-KIT-3KG', price: 3090, stock: 11 },
    ],
    images: placeholderImages(
      'croquetas-gatito-crecimiento-saludable',
      'Croquetas gatito crecimiento saludable',
    ),
  },
  {
    name: 'Paté gourmet de atún y salmón para gato',
    slug: 'pate-gourmet-atun-salmon-gato',
    description:
      'Alimento húmedo de textura cremosa que promueve la hidratación diaria del gato.',
    brandSlug: 'miaucare',
    categorySlug: 'alimento-gatos',
    petTypeSlug: 'gatos',
    rating: 4,
    active: true,
    variants: [
      {
        presentation: 'Pack x4 (85 g)',
        sku: 'MC-CAT-PAT-4PK',
        price: 790,
        stock: 34,
      },
      {
        presentation: 'Pack x12 (85 g)',
        sku: 'MC-CAT-PAT-12P',
        price: 2150,
        previousPrice: 2370,
        stock: 15,
      },
    ],
    images: placeholderImages(
      'pate-gourmet-atun-salmon-gato',
      'Paté gourmet de atún y salmón para gato',
    ),
  },
  {
    name: 'Alimento control bolas de pelo para gato',
    slug: 'alimento-control-bolas-pelo-gato',
    description:
      'Rico en fibras naturales y malta para favorecer el tránsito intestinal en gatos de pelo largo.',
    brandSlug: 'nutripaws',
    categorySlug: 'alimento-gatos',
    petTypeSlug: 'gatos',
    rating: 4,
    active: true,
    variants: [
      { presentation: '1.5 kg', sku: 'NP-CAT-HBL-15', price: 1690, stock: 17 },
      { presentation: '4 kg', sku: 'NP-CAT-HBL-4KG', price: 3890, stock: 9 },
    ],
    images: placeholderImages(
      'alimento-control-bolas-pelo-gato',
      'Alimento control bolas de pelo para gato',
    ),
  },

  // --- GATOS: Arena y Sanitarios (3) ---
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
    name: 'Arenero cerrado con filtro de carbón',
    slug: 'arenero-cerrado-filtro-carbon',
    description:
      'Bandeja sanitaria cubierta con puerta abatible, filtro antiolor reemplazable y pala incluida.',
    brandSlug: 'cozypet',
    categorySlug: 'arena-gatos',
    petTypeSlug: 'gatos',
    rating: 5,
    active: true,
    variants: [
      {
        presentation: 'Estándar',
        sku: 'CP-ARN-CER-STD',
        price: 3490,
        stock: 12,
      },
      {
        presentation: 'Jumbo',
        sku: 'CP-ARN-CER-JMB',
        price: 4690,
        previousPrice: 5190,
        stock: 6,
      },
    ],
    images: placeholderImages(
      'arenero-cerrado-filtro-carbon',
      'Arenero cerrado con filtro de carbón',
    ),
  },
  {
    name: 'Arena ecológica biodegradable de tofu',
    slug: 'arena-ecologica-biodegradable-tofu',
    description:
      'Pellets vegetales de rápida absorción, 100 % biodegradables y suaves para las patitas.',
    brandSlug: 'cleanfur',
    categorySlug: 'arena-gatos',
    petTypeSlug: 'gatos',
    rating: 5,
    active: true,
    variants: [
      {
        presentation: '6 L Natural',
        sku: 'CF-ARE-TOF-6N',
        price: 1590,
        stock: 19,
      },
      {
        presentation: '6 L Té Verde',
        sku: 'CF-ARE-TOF-6T',
        price: 1650,
        stock: 0,
      },
    ],
    images: placeholderImages(
      'arena-ecologica-biodegradable-tofu',
      'Arena ecológica biodegradable de tofu',
    ),
  },

  // --- GATOS: Rascadores y Juguetes (3) ---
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
    name: 'Varita interactiva con plumas y cascabel',
    slug: 'varita-interactiva-plumas-cascabel',
    description:
      'Estimula el instinto cazador de tu gato con mango ergonómico y 3 repuestos intercambiables.',
    brandSlug: 'pawplay',
    categorySlug: 'rascadores-gatos',
    petTypeSlug: 'gatos',
    rating: 4,
    active: true,
    variants: [
      {
        presentation: 'Set x1 + 3 repuestos',
        sku: 'PP-CAT-VAR-3R',
        price: 890,
        stock: 27,
      },
      {
        presentation: 'Set x2 + 6 repuestos',
        sku: 'PP-CAT-VAR-6R',
        price: 1590,
        stock: 14,
      },
    ],
    images: placeholderImages(
      'varita-interactiva-plumas-cascabel',
      'Varita interactiva con plumas y cascabel',
    ),
  },
  {
    name: 'Túnel plegable crujiente para gato',
    slug: 'tunel-plegable-crujiente-gato',
    description:
      'Túnel de poliéster resistente con papel crujiente interno y abertura central de exploración.',
    brandSlug: 'pawplay',
    categorySlug: 'rascadores-gatos',
    petTypeSlug: 'gatos',
    rating: 4,
    active: true,
    variants: [
      {
        presentation: 'Recto 120 cm',
        sku: 'PP-CAT-TUN-120',
        price: 1890,
        stock: 15,
      },
      {
        presentation: 'Forma T 130 cm',
        sku: 'PP-CAT-TUN-130T',
        price: 2490,
        stock: 9,
      },
    ],
    images: placeholderImages(
      'tunel-plegable-crujiente-gato',
      'Túnel plegable crujiente para gato',
    ),
  },

  // --- GATOS: Higiene Felina (2) ---
  {
    name: 'Espuma limpiadora en seco para gatos',
    slug: 'espuma-limpiadora-seco-gatos',
    description:
      'Limpieza sin enjuague con extracto de manzanilla, ideal para gatos que rechazan el agua.',
    brandSlug: 'cleanfur',
    categorySlug: 'higiene-gatos',
    petTypeSlug: 'gatos',
    rating: 4,
    active: true,
    variants: [
      { presentation: '150 ml', sku: 'CF-CAT-ESP-150', price: 1190, stock: 21 },
      { presentation: '300 ml', sku: 'CF-CAT-ESP-300', price: 1990, stock: 10 },
    ],
    images: placeholderImages(
      'espuma-limpiadora-seco-gatos',
      'Espuma limpiadora en seco para gatos',
    ),
  },
  {
    name: 'Cortaúñas de precisión con tope de seguridad',
    slug: 'cortaunas-precision-tope-seguridad',
    description:
      'Cuchillas de acero inoxidable con ángulo ergonómico para un corte limpio y seguro.',
    brandSlug: 'cleanfur',
    categorySlug: 'higiene-gatos',
    petTypeSlug: 'gatos',
    rating: 5,
    active: true,
    variants: [
      {
        presentation: 'Estándar',
        sku: 'CF-CAT-CUN-STD',
        price: 850,
        stock: 24,
      },
      {
        presentation: 'Con lima incluida',
        sku: 'CF-CAT-CUN-LIM',
        price: 1090,
        stock: 16,
      },
    ],
    images: placeholderImages(
      'cortaunas-precision-tope-seguridad',
      'Cortaúñas de precisión con tope de seguridad',
    ),
  },

  // --- AVES (2) ---
  {
    name: 'Mezcla premium de semillas para periquitos y agapornis',
    slug: 'mezcla-semillas-periquitos-agapornis',
    description:
      'Mijo seleccionado, alpiste y vitaminas minerales para plumaje brillante y energía diaria.',
    brandSlug: 'biowing',
    categorySlug: 'alimento-aves',
    petTypeSlug: 'aves',
    rating: 5,
    active: true,
    variants: [
      { presentation: '500 g', sku: 'BW-AVE-SEM-500', price: 550, stock: 30 },
      { presentation: '1.5 kg', sku: 'BW-AVE-SEM-15K', price: 1390, stock: 14 },
    ],
    images: placeholderImages(
      'mezcla-semillas-periquitos-agapornis',
      'Mezcla premium de semillas para periquitos y agapornis',
    ),
  },
  {
    name: 'Columpio natural de madera y percha mineral',
    slug: 'columpio-madera-percha-mineral',
    description:
      'Accesorio seguro para jaula que ejercita las patas y ayuda al desgaste natural del pico.',
    brandSlug: 'biowing',
    categorySlug: 'alimento-aves',
    petTypeSlug: 'aves',
    rating: 4,
    active: true,
    variants: [
      { presentation: 'Pequeño', sku: 'BW-AVE-COL-S', price: 690, stock: 18 },
      { presentation: 'Mediano', sku: 'BW-AVE-COL-M', price: 950, stock: 12 },
    ],
    images: placeholderImages(
      'columpio-madera-percha-mineral',
      'Columpio natural de madera y percha mineral',
    ),
  },

  // --- PECES (2) ---
  {
    name: 'Alimento en escamas multivitamínico para peces tropicales',
    slug: 'alimento-escamas-peces-tropicales',
    description:
      'Escamas flotantes de alta digestibilidad que realzan el color y no enturbian el agua.',
    brandSlug: 'aqualife',
    categorySlug: 'acuarios-peces',
    petTypeSlug: 'peces',
    rating: 5,
    active: true,
    variants: [
      { presentation: '50 g', sku: 'AL-PEC-ESC-50', price: 690, stock: 26 },
      { presentation: '150 g', sku: 'AL-PEC-ESC-150', price: 1590, stock: 13 },
    ],
    images: placeholderImages(
      'alimento-escamas-peces-tropicales',
      'Alimento en escamas multivitamínico para peces tropicales',
    ),
  },
  {
    name: 'Filtro interno silencioso con carbón activo',
    slug: 'filtro-interno-silencioso-carbon-activo',
    description:
      'Filtración mecánica y biológica continua para mantener el agua cristalina en acuarios domésticos.',
    brandSlug: 'aqualife',
    categorySlug: 'acuarios-peces',
    petTypeSlug: 'peces',
    rating: 4,
    active: true,
    variants: [
      {
        presentation: 'Hasta 60 L (300 L/h)',
        sku: 'AL-PEC-FIL-60',
        price: 2490,
        stock: 11,
      },
      {
        presentation: 'Hasta 120 L (600 L/h)',
        sku: 'AL-PEC-FIL-120',
        price: 3490,
        previousPrice: 3990,
        stock: 7,
      },
    ],
    images: placeholderImages(
      'filtro-interno-silencioso-carbon-activo',
      'Filtro interno silencioso con carbón activo',
    ),
  },

  // --- ROEDORES (2) ---
  {
    name: 'Heno natural Timothy de primer corte',
    slug: 'heno-natural-timothy-primer-corte',
    description:
      'Heno verde aromático rico en fibra larga, esencial para la digestión de conejos y cobayas.',
    brandSlug: 'biowing',
    categorySlug: 'habitat-roedores',
    petTypeSlug: 'roedores',
    rating: 5,
    active: true,
    variants: [
      { presentation: '500 g', sku: 'BW-ROE-HEN-500', price: 790, stock: 24 },
      {
        presentation: '1.5 kg',
        sku: 'BW-ROE-HEN-15K',
        price: 1890,
        previousPrice: 2150,
        stock: 12,
      },
    ],
    images: placeholderImages(
      'heno-natural-timothy-primer-corte',
      'Heno natural Timothy de primer corte',
    ),
  },
  {
    name: 'Rueda silenciosa con soporte para hámster',
    slug: 'rueda-silenciosa-soporte-hamster',
    description:
      'Superficie continua sin rejillas que protege las patas y rodamiento ultrasilencioso.',
    brandSlug: 'pawplay',
    categorySlug: 'habitat-roedores',
    petTypeSlug: 'roedores',
    rating: 4,
    active: true,
    variants: [
      { presentation: '17 cm', sku: 'PP-ROE-RUE-17', price: 1290, stock: 15 },
      { presentation: '22 cm', sku: 'PP-ROE-RUE-22', price: 1690, stock: 9 },
    ],
    images: placeholderImages(
      'rueda-silenciosa-soporte-hamster',
      'Rueda silenciosa con soporte para hámster',
    ),
  },

  // --- INACTIVO (1, para probar filtrado de catálogo activo) ---
  {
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
  },
];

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
