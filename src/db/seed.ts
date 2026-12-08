import { count } from 'drizzle-orm';
import { db } from './index.ts';
import { products } from './schema.ts';

let seededChecked = false;

export async function ensureDemoProductsSeeded() {
  if (seededChecked) return;
  try {
    const [{ total }] = await db.select({ total: count() }).from(products);
    if (Number(total) > 0) {
      seededChecked = true;
      return;
    }

    await db.insert(products).values([
      {
        sellerUid: 'demo-rewear-curated',
        sellerName: 'Kurasi ReWear Studio (Contoh)',
        name: 'Uniqlo Oversized Oxford Shirt',
        category: 'Pakaian',
        subCategory: 'Kemeja',
        brand: 'Uniqlo',
        photos: ['/src/assets/images/product_oversized_shirt_1796717796591.jpg'],
        illustrationPreset: 'kemeja',
        initialPrice: 399000,
        usageMonths: 5,
        usageLabel: '5 bulan (pemakaian ringan)',
        description:
          'Kemeja Oxford potongan oversized warna cream sage yang nyaman untuk kuliah atau kerja kasual. Kancing lengkap, bahan katun tebal dan adem.',
        attributes: {
          size: 'L',
          material: 'Katun Oxford',
          color: 'Sage Cream',
        },
        conditionScore: 88,
        conditionGrade: 'Sangat Baik',
        conditionDetails: [
          { aspect: 'Warna', severity: 'Mulus / Seperti baru', score: 96, note: 'Warna tetap cerah dan merata' },
          { aspect: 'Noda', severity: 'Mulus / Seperti baru', score: 96, note: 'Tidak terlihat noda pada permukaan kain' },
          { aspect: 'Robekan', severity: 'Mulus / Seperti baru', score: 96, note: 'Tidak ada lubang atau robekan' },
          { aspect: 'Jahitan', severity: 'Samar / Minim', score: 84, note: 'Jahitan rapi, sedikit lipatan kerah pemakaian wajar' },
          { aspect: 'Kondisi Bahan', severity: 'Samar / Minim', score: 84, note: 'Serat kain padat dan lembut' },
        ],
        conditionNotes:
          'Barang terlihat dalam kondisi sangat baik. Kancing lengkap, kerah bersih, hanya tanda lipatan ringan dari pemakaian normal.',
        analysisMode: 'rule_simulation',
        priceMin: 160000,
        priceMax: 195000,
        priceSuggested: 175000,
        sellingPrice: 175000,
        priceExplanation:
          'Harga direkomendasikan berdasarkan kondisi barang, harga beli awal, lama penggunaan, merek, dan informasi harga pembanding yang tersedia.',
        status: 'published',
        stock: 1,
        isDemo: true,
      },
      {
        sellerUid: 'demo-rewear-curated',
        sellerName: 'Kurasi ReWear Studio (Contoh)',
        name: "Adidas Retro '89 Suede Sneakers",
        category: 'Sepatu',
        subCategory: 'Sneakers',
        brand: 'Adidas',
        photos: ['/src/assets/images/product_sneakers_retro_1796717791596.jpg'],
        illustrationPreset: 'sepatu',
        initialPrice: 1150000,
        usageMonths: 8,
        usageLabel: '8 bulan',
        description:
          'Sneakers low-top kombinasi kulit putih dan suede sage dengan gum sole klasik. Sangat cocok dipadukan dengan celana jeans atau chino.',
        attributes: {
          size: '41',
          material: 'Kulit Asli & Suede',
          color: 'Putih / Sage',
        },
        conditionScore: 85,
        conditionGrade: 'Sangat Baik',
        conditionDetails: [
          { aspect: 'Kondisi Sol', severity: 'Samar / Minim', score: 84, note: 'Terdapat sedikit tanda pemakaian pada bagian sol' },
          { aspect: 'Bagian Luar', severity: 'Mulus / Seperti baru', score: 96, note: 'Upper kulit dan suede tetap bersih terawat' },
          { aspect: 'Bagian Dalam', severity: 'Samar / Minim', score: 84, note: 'Insole masih empuk dan bersih' },
          { aspect: 'Tali', severity: 'Mulus / Seperti baru', score: 96, note: 'Tali asli lengkap tanpa serabut' },
          { aspect: 'Noda', severity: 'Samar / Minim', score: 84, note: 'Noda pemakaian sangat tipis di tepi sol' },
          { aspect: 'Keausan', severity: 'Samar / Minim', score: 84, note: 'Tapak sol masih tebal > 90%' },
        ],
        conditionNotes:
          'Barang terlihat dalam kondisi baik. Terdapat sedikit tanda pemakaian pada bagian sol, tetapi tidak ditemukan kerusakan besar pada bagian luar.',
        analysisMode: 'rule_simulation',
        priceMin: 455000,
        priceMax: 545000,
        priceSuggested: 495000,
        sellingPrice: 485000,
        priceExplanation:
          'Harga direkomendasikan berdasarkan kondisi barang, harga beli awal, lama penggunaan, merek, dan informasi harga pembanding yang tersedia.',
        status: 'published',
        stock: 1,
        isDemo: true,
      },
      {
        sellerUid: 'demo-rewear-curated',
        sellerName: 'Kurasi ReWear Studio (Contoh)',
        name: 'Canvas & Leather Trim Tote Bag',
        category: 'Tas',
        subCategory: 'Tote Bag',
        brand: 'Merek Lainnya',
        photos: ['/src/assets/images/product_tote_canvas_1796717792086.jpg'],
        illustrationPreset: 'tas',
        initialPrice: 540000,
        usageMonths: 4,
        usageLabel: '4 bulan',
        description:
          'Tote bag kanvas tebal warna olive-sage dengan tali kulit asli warna tan. Muat laptop 14 inci, buku catatan, dan botol minum untuk aktivitas kampus.',
        attributes: {
          size: 'Besar',
          material: 'Kanvas & Kulit Asli',
          capacity: 'Muat Laptop 14"',
        },
        conditionScore: 92,
        conditionGrade: 'Sangat Istimewa',
        conditionDetails: [
          { aspect: 'Kondisi Bahan', severity: 'Mulus / Seperti baru', score: 96, note: 'Kanvas kokoh dan tegak sempurna' },
          { aspect: 'Resleting', severity: 'Mulus / Seperti baru', score: 96, note: 'Resleting utama lancar tanpa macet' },
          { aspect: 'Tali', severity: 'Mulus / Seperti baru', score: 96, note: 'Tali kulit lentur tanpa retak' },
          { aspect: 'Jahitan', severity: 'Mulus / Seperti baru', score: 96, note: 'Rivet dan jahitan penguat utuh' },
          { aspect: 'Sudut Tas', severity: 'Samar / Minim', score: 84, note: 'Sudut bawah sangat terawat' },
          { aspect: 'Bagian Dalam', severity: 'Mulus / Seperti baru', score: 96, note: 'Furing bersih tanpa noda tinta' },
        ],
        conditionNotes:
          'Tas tampil hampir seperti baru. Tali kulit masih kaku alami dan seluruh sudut bawah bebas kikisan.',
        analysisMode: 'rule_simulation',
        priceMin: 270000,
        priceMax: 330000,
        priceSuggested: 295000,
        sellingPrice: 290000,
        priceExplanation:
          'Harga direkomendasikan berdasarkan kondisi barang, harga beli awal, lama penggunaan, merek, dan informasi harga pembanding yang tersedia.',
        status: 'published',
        stock: 1,
        isDemo: true,
      },
      {
        sellerUid: 'demo-rewear-curated',
        sellerName: 'Kurasi ReWear Studio (Contoh)',
        name: 'Lozy Crinkle Modal Pashmina',
        category: 'Hijab',
        subCategory: 'Pashmina',
        brand: 'Lozy Hijab',
        photos: ['/src/assets/images/product_hijab_pashmina_1796717791730.jpg'],
        illustrationPreset: 'hijab',
        initialPrice: 129000,
        usageMonths: 3,
        usageLabel: '3 bulan (dipakai 3 kali)',
        description:
          'Pashmina bahan crinkle modal ringan dan adem dalam warna dusty sage yang mudah dibentuk tanpa jarum berlebih.',
        attributes: {
          size: '180 x 75 cm',
          material: 'Modal / Kaos',
          color: 'Dusty Sage',
          finishing: 'Rawis Halus',
        },
        conditionScore: 94,
        conditionGrade: 'Sangat Istimewa',
        conditionDetails: [
          { aspect: 'Goresan / Tarikan Benang', severity: 'Mulus / Seperti baru', score: 96, note: 'Tidak ada tarikan jarum pentul' },
          { aspect: 'Perubahan Warna', severity: 'Mulus / Seperti baru', score: 96, note: 'Warna sage merata tanpa pudar' },
          { aspect: 'Kerusakan', severity: 'Mulus / Seperti baru', score: 96, note: 'Serat tekstur crinkle utuh' },
          { aspect: 'Jahitan', severity: 'Mulus / Seperti baru', score: 96, note: 'Tepi rawis rapi alami' },
          { aspect: 'Noda & Robekan', severity: 'Mulus / Seperti baru', score: 96, note: 'Bersih dan siap pakai' },
        ],
        conditionNotes:
          'Hijab sangat terawat, tidak ditemukan bekas tusukan peniti ataupun tarikan benang pada permukaan kain.',
        analysisMode: 'rule_simulation',
        priceMin: 68000,
        priceMax: 84000,
        priceSuggested: 74000,
        sellingPrice: 68000,
        priceExplanation:
          'Harga direkomendasikan berdasarkan kondisi barang, harga beli awal, lama penggunaan, merek, dan informasi harga pembanding yang tersedia.',
        status: 'published',
        stock: 1,
        isDemo: true,
      },
      {
        sellerUid: 'demo-rewear-curated',
        sellerName: 'Kurasi ReWear Studio (Contoh)',
        name: "Levi's 501 Vintage Wash Jeans",
        category: 'Pakaian',
        subCategory: 'Celana Jeans',
        brand: "Levi's",
        photos: ['/src/assets/images/product_denim_jeans_1796717791557.jpg'],
        illustrationPreset: 'celana',
        initialPrice: 899000,
        usageMonths: 14,
        usageLabel: '14 bulan',
        description:
          'Celana jeans potongan straight leg klasik dengan karakter fading natural light indigo. Resleting dan kancing tembaga original.',
        attributes: {
          size: '30',
          material: 'Denim',
          color: 'Light Indigo',
        },
        conditionScore: 81,
        conditionGrade: 'Sangat Baik',
        conditionDetails: [
          { aspect: 'Warna', severity: 'Samar / Minim', score: 84, note: 'Fading alami merata khas denim' },
          { aspect: 'Noda', severity: 'Mulus / Seperti baru', score: 96, note: 'Bebas noda minyak atau tinta' },
          { aspect: 'Robekan', severity: 'Mulus / Seperti baru', score: 96, note: 'Bagian lutut dan saku utuh' },
          { aspect: 'Jahitan', severity: 'Samar / Minim', score: 84, note: 'Jahitan rantai di hem bawah masih rapi' },
          { aspect: 'Kondisi Bahan', severity: 'Samar / Minim', score: 84, note: 'Denim 100% katun tetap kokoh' },
        ],
        conditionNotes:
          'Denim dalam kondisi sangat baik dengan karakter wash ringan. Tidak ada sobekan pada area lipatan atau ujung kaki.',
        analysisMode: 'rule_simulation',
        priceMin: 340000,
        priceMax: 410000,
        priceSuggested: 365000,
        sellingPrice: 340000,
        priceExplanation:
          'Harga direkomendasikan berdasarkan kondisi barang, harga beli awal, lama penggunaan, merek, dan informasi harga pembanding yang tersedia.',
        status: 'published',
        stock: 1,
        isDemo: true,
      },
      {
        sellerUid: 'demo-rewear-curated',
        sellerName: 'Kurasi ReWear Studio (Contoh)',
        name: 'Tailored Sage Linen Blazer',
        category: 'Pakaian',
        subCategory: 'Jaket',
        brand: 'Zara',
        photos: ['/src/assets/images/hero_rewear_editorial_1796717791488.jpg'],
        illustrationPreset: 'editorial',
        initialPrice: 699000,
        usageMonths: 6,
        usageLabel: '6 bulan',
        description:
          'Blazer linen campuran bernuansa sage green yang ringan dan jatuh rapi. Cocok untuk presentasi kampus maupun gaya smart-casual.',
        attributes: {
          size: 'M',
          material: 'Linen',
          color: 'Sage Green',
        },
        conditionScore: 90,
        conditionGrade: 'Sangat Istimewa',
        conditionDetails: [
          { aspect: 'Warna', severity: 'Mulus / Seperti baru', score: 96, note: 'Warna sage tajam dan tidak pudar' },
          { aspect: 'Noda', severity: 'Mulus / Seperti baru', score: 96, note: 'Bersih luar dan furing dalam' },
          { aspect: 'Robekan', severity: 'Mulus / Seperti baru', score: 96, note: 'Utuh tanpa robekan' },
          { aspect: 'Jahitan', severity: 'Mulus / Seperti baru', score: 96, note: 'Jahitan bahu presisi' },
          { aspect: 'Kondisi Bahan', severity: 'Samar / Minim', score: 84, note: 'Tekstur linen lembut alami' },
        ],
        conditionNotes:
          'Blazer tampil sangat prima, struktur bahu masih tegap dan furing bagian dalam bersih tanpa cacat.',
        analysisMode: 'rule_simulation',
        priceMin: 310000,
        priceMax: 385000,
        priceSuggested: 345000,
        sellingPrice: 325000,
        priceExplanation:
          'Harga direkomendasikan berdasarkan kondisi barang, harga beli awal, lama penggunaan, merek, dan informasi harga pembanding yang tersedia.',
        status: 'published',
        stock: 1,
        isDemo: true,
      },
    ]);

    seededChecked = true;
  } catch (error) {
    console.error('Demo seed skipped/error:', error);
  }
}
