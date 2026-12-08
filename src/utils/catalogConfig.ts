export type MainCategory = 'Pakaian' | 'Sepatu' | 'Tas' | 'Hijab' | 'Lainnya';

export type ConditionSeverity =
  | 'Mulus / Seperti baru'
  | 'Samar / Minim'
  | 'Sedang / Terlihat'
  | 'Cukup parah / Mencolok'
  | 'Rusak / Cacat berat';

export interface SeverityOption {
  value: ConditionSeverity;
  shortLabel: string;
  description: string;
  score: number;
}

export const CONDITION_SEVERITIES: SeverityOption[] = [
  {
    value: 'Mulus / Seperti baru',
    shortLabel: 'Mulus',
    description: 'Tidak ada cacat atau bekas pakai',
    score: 96,
  },
  {
    value: 'Samar / Minim',
    shortLabel: 'Minim',
    description: 'Hanya terlihat jika diamati dari dekat',
    score: 84,
  },
  {
    value: 'Sedang / Terlihat',
    shortLabel: 'Sedang',
    description: 'Bekas pakai normal, terlihat saat digunakan',
    score: 68,
  },
  {
    value: 'Cukup parah / Mencolok',
    shortLabel: 'Mencolok',
    description: 'Bekas pakai atau noda terlihat sangat jelas',
    score: 48,
  },
  {
    value: 'Rusak / Cacat berat',
    shortLabel: 'Rusak Berat',
    description: 'Memengaruhi fungsi atau bentuk asli',
    score: 22,
  },
];

export interface CategoryDefinition {
  id: MainCategory;
  label: string;
  description: string;
  subCategories: string[];
  aspects: string[];
  sizes: string[];
  materials: string[];
  capacities?: string[];
  finishings?: string[];
}

export const CATEGORIES: Record<MainCategory, CategoryDefinition> = {
  Pakaian: {
    id: 'Pakaian',
    label: 'Pakaian',
    description: 'Atasan, bawahan, celana, rok, jaket, dan dress preloved',
    subCategories: [
      'Kaos',
      'Kemeja',
      'Blouse',
      'Jaket',
      'Hoodie',
      'Celana Jeans',
      'Celana Bahan',
      'Celana Olahraga',
      'Celana Chino',
      'Celana Cargo',
      'Celana Kulot',
      'Rok Mini',
      'Rok Pendek',
      'Rok Midi',
      'Rok Pensil',
      'Rok Tulip',
      'Rok Plisket',
      'Dress',
      'Pakaian Lainnya',
    ],
    aspects: ['Warna', 'Noda', 'Robekan', 'Jahitan', 'Kondisi Bahan'],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'All Size', '27', '28', '29', '30', '31', '32', '34'],
    materials: ['Katun', 'Linen', 'Denim', 'Polyester', 'Fleece', 'Rayon', 'Wol', 'Satin', 'Lainnya'],
  },
  Sepatu: {
    id: 'Sepatu',
    label: 'Sepatu',
    description: 'Sneakers, heels, flat shoes, boots, dan sandal pilihan',
    subCategories: ['Sneakers', 'Heels', 'Flat Shoes', 'Boots', 'Sandal', 'Sepatu Lainnya'],
    aspects: ['Kondisi Sol', 'Bagian Luar', 'Bagian Dalam', 'Tali', 'Noda', 'Keausan'],
    sizes: ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'],
    materials: ['Kulit Asli', 'Kulit Sintetis', 'Suede', 'Kanvas', 'Mesh', 'Karet', 'Lainnya'],
  },
  Tas: {
    id: 'Tas',
    label: 'Tas',
    description: 'Tote bag, shoulder bag, sling bag, backpack, dan handbag',
    subCategories: ['Tote Bag', 'Shoulder Bag', 'Sling Bag', 'Backpack', 'Handbag', 'Tas Lainnya'],
    aspects: ['Kondisi Bahan', 'Resleting', 'Tali', 'Jahitan', 'Sudut Tas', 'Bagian Dalam'],
    sizes: ['Mini', 'Sedang', 'Besar'],
    materials: ['Kanvas', 'Kulit Asli', 'Kulit Sintetis', 'Nilon', 'Corduroy', 'Denim', 'Lainnya'],
    capacities: ['Mini (< 3L)', 'Sedang (3L – 10L)', 'Besar (> 10L)', 'Muat Laptop 14"'],
  },
  Hijab: {
    id: 'Hijab',
    label: 'Hijab',
    description: 'Pashmina, hijab segi empat, bergo, dan koleksi modest wear',
    subCategories: ['Pashmina', 'Segi Empat', 'Bergo', 'Hijab Lainnya'],
    aspects: ['Goresan / Tarikan Benang', 'Perubahan Warna', 'Kerusakan', 'Jahitan', 'Noda & Robekan'],
    sizes: ['110 x 110 cm', '115 x 115 cm', '175 x 75 cm', '180 x 75 cm', 'All Size'],
    materials: ['Voal', 'Ceruty Babydoll', 'Modal / Kaos', 'Crinkle', 'Satin Silk', 'Jersey', 'Katun'],
    finishings: ['Jahit Tepi', 'Laser Cut', 'Rawis', 'Neci'],
  },
  Lainnya: {
    id: 'Lainnya',
    label: 'Lainnya',
    description: 'Jam tangan, kacamata, ikat pinggang, dan aksesori fashion',
    subCategories: ['Jam Tangan', 'Kacamata', 'Ikat Pinggang', 'Aksesori Lainnya'],
    aspects: ['Kondisi Fisik', 'Fungsi Utama', 'Kelengkapan', 'Permukaan / Goresan', 'Kebersihan'],
    sizes: ['All Size', '36 mm', '38 mm', '40 mm', '42 mm'],
    materials: ['Stainless Steel', 'Kulit Asli', 'Kulit Sintetis', 'Resin / Asetat', 'Logam', 'Lainnya'],
  },
};

export const POPULAR_BRANDS = [
  'Tanpa Merek',
  'Merek Lainnya',
  'Uniqlo',
  'Zara',
  'H&M',
  'Nike',
  'Adidas',
  'Converse',
  'New Balance',
  "Levi's",
  'Coach',
  'Charles & Keith',
  'Buttonscarves',
  'Lozy Hijab',
  'Erigo',
  'Casio',
];

const CUSTOM_BRANDS_KEY = 'rewear_custom_brands_v1';

export function loadCustomBrands(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_BRANDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export function saveCustomBrand(brandName: string): string[] {
  const cleaned = brandName.trim();
  if (!cleaned) return loadCustomBrands();
  const existing = loadCustomBrands();
  const duplicate = [...POPULAR_BRANDS, ...existing].some(
    (b) => b.toLowerCase() === cleaned.toLowerCase(),
  );
  const next = duplicate ? existing : [...existing, cleaned];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CUSTOM_BRANDS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function getSizesForFilter(
  category: MainCategory | 'Semua',
  subCategory: string = 'Semua',
): string[] {
  if (category === 'Pakaian') {
    if (subCategory && subCategory.startsWith('Celana')) {
      return ['27', '28', '29', '30', '31', '32', '34', 'S', 'M', 'L', 'XL', 'All Size'];
    }
    if (subCategory && subCategory !== 'Semua') {
      return ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'All Size'];
    }
    return CATEGORIES.Pakaian.sizes;
  }
  if (category !== 'Semua' && CATEGORIES[category]) {
    return CATEGORIES[category].sizes;
  }
  return [
    'XS',
    'S',
    'M',
    'L',
    'XL',
    'XXL',
    '37',
    '38',
    '39',
    '40',
    '41',
    '42',
    '43',
    'Mini',
    'Sedang',
    'Besar',
    '110 x 110 cm',
    '180 x 75 cm',
    'All Size',
  ];
}

export interface ShippingOption {
  id: 'Ekonomis' | 'Reguler' | 'Kilat';
  name: string;
  eta: string;
  cost: number;
  note: string;
}

export const SHIPPING_OPTIONS: ShippingOption[] = [
  {
    id: 'Ekonomis',
    name: 'Ekonomis (Simulasi)',
    eta: '4 – 6 hari kerja',
    cost: 12000,
    note: 'Tarif simulasi pengiriman hemat antarkota',
  },
  {
    id: 'Reguler',
    name: 'Reguler (Simulasi)',
    eta: '2 – 3 hari kerja',
    cost: 18000,
    note: 'Tarif simulasi pengiriman standar nasional',
  },
  {
    id: 'Kilat',
    name: 'Kilat (Simulasi)',
    eta: '1 hari kerja',
    cost: 32000,
    note: 'Tarif simulasi pengiriman prioritas',
  },
];

export const ORDER_TIMELINE_STEPS = [
  'Pesanan dikonfirmasi',
  'Pesanan sedang diproses',
  'Pesanan dikemas',
  'Pesanan dikirim',
  'Dalam perjalanan',
  'Pesanan diterima',
  'Transaksi selesai',
] as const;

export const ILLUSTRATION_PRESETS = [
  {
    id: 'kemeja',
    label: 'Ilustrasi Kemeja / Atasan',
    category: 'Pakaian',
    image: '/src/assets/images/product_oversized_shirt_1796717796591.jpg',
  },
  {
    id: 'celana',
    label: 'Ilustrasi Celana Denim',
    category: 'Pakaian',
    image: '/src/assets/images/product_denim_jeans_1796717791557.jpg',
  },
  {
    id: 'sepatu',
    label: 'Ilustrasi Sneakers Retro',
    category: 'Sepatu',
    image: '/src/assets/images/product_sneakers_retro_1796717791596.jpg',
  },
  {
    id: 'tas',
    label: 'Ilustrasi Tote Bag Kanvas',
    category: 'Tas',
    image: '/src/assets/images/product_tote_canvas_1796717792086.jpg',
  },
  {
    id: 'hijab',
    label: 'Ilustrasi Pashmina Crinkle',
    category: 'Hijab',
    image: '/src/assets/images/product_hijab_pashmina_1796717791730.jpg',
  },
  {
    id: 'editorial',
    label: 'Ilustrasi Koleksi Rak Studio',
    category: 'Lainnya',
    image: '/src/assets/images/hero_rewear_editorial_1796717791488.jpg',
  },
];
