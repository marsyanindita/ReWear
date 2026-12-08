# ReWear — Give Your Clothes a Second Life

Platform marketplace fashion dan barang pakai preloved dengan analisis kondisi barang serta rekomendasi harga jual berbasis AI.

## Struktur Proyek Modular

```text
├── server.ts                       # Server Express + Vite middleware + API routes
├── src/
│   ├── ai/
│   │   └── geminiService.ts        # Integrasi @google/genai (validasi objek, analisis kondisi, chat produk)
│   ├── db/
│   │   ├── schema.ts               # Skema tabel PostgreSQL (Drizzle ORM)
│   │   ├── index.ts                # Connection pool PostgreSQL (Object Method)
│   │   ├── drizzle.config.ts       # Konfigurasi migrasi Drizzle Kit
│   │   ├── seed.ts                 # Seeder produk contoh kurasi
│   │   ├── users.ts                # Repository profil pengguna
│   │   ├── products.ts             # Repository katalog produk & favorit
│   │   └── orders.ts               # Repository keranjang, pesanan, pengiriman, & transaksi
│   ├── utils/
│   │   ├── catalogConfig.ts        # Daftar kategori, subkategori, aspek kondisi, kurir simulasi, preset ilustrasi
│   │   ├── pricing.ts              # Algoritma skor kondisi & rekomendasi harga (dengan minimum price floor)
│   │   └── pricing.test.ts         # Unit test logika penilaian & harga
│   ├── context/
│   │   ├── AuthContext.tsx         # Autentikasi Google (Firebase Auth)
│   │   └── StoreContext.tsx        # State katalog terpusat, keranjang, favorit, & pesanan
│   ├── components/
│   │   ├── Navbar.tsx              # Navigasi utama responsif
│   │   ├── Footer.tsx              # Footer informasi
│   │   ├── ProductCard.tsx         # Kartu katalog produk grid
│   │   └── ProductArtwork.tsx      # Penampil foto & ilustrasi SVG cadangan
│   └── pages/
│       ├── HomePage.tsx            # Beranda & hero visual yang dapat diedit
│       ├── MarketplacePage.tsx     # Katalog pencarian, filter, & pengurutan
│       ├── ProductDetailPage.tsx   # Detail produk, transparansi harga, & chat asisten produk
│       ├── SellPage.tsx            # Unggah media, form dinamis, analisis kondisi, & rekomendasi harga
│       ├── CartAndCheckoutPage.tsx # Keranjang, checkout, & simulasi pembayaran QRIS/COD
│       ├── SellerDashboardPage.tsx # Ringkasan penjualan, manajemen produk, & input resi
│       ├── BuyerDashboardPage.tsx  # Profil, favorit, pelacakan 7 tahap, & konfirmasi terima
│       ├── AboutPage.tsx           # Tentang ReWear & transparansi sistem
│       └── AuthPage.tsx            # Masuk / Daftar & pengaturan peran Pembeli/Penjual
```

## Cara Menjalankan & Mengembangkan

1. **Instal dependensi**:
   ```bash
   npm install
   ```
2. **Menjalankan server pengembangan**:
   ```bash
   npm run dev
   ```
3. **Menjalankan unit test logika kondisi & harga**:
   ```bash
   npx --yes tsx --test src/utils/pricing.test.ts
   ```
4. **Build produksi**:
   ```bash
   npm run build
   ```

## Panduan Kustomisasi Cepat

- **Menambah/mengubah kategori & parameter kondisi**: Edit `CATEGORIES` di `src/utils/catalogConfig.ts`.
- **Menyesuaikan rumus rekomendasi harga & batas bawah**: Edit `calculatePriceRecommendation` dan `getConditionFloorAndCeiling` di `src/utils/pricing.ts`.
- **Mengubah tema warna & tipografi**: Edit token `@theme` di `src/index.css` serta font di `index.html`.
- **Mengganti atau memperluas model AI**: Edit `src/ai/geminiService.ts`.
