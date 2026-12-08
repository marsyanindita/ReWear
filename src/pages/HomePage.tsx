import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Image as ImageIcon, RotateCcw, Upload } from 'lucide-react';
import { ProductArtwork } from '../components/ProductArtwork';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { AppPage, ProductRecord } from '../types';
import { CATEGORIES, ILLUSTRATION_PRESETS, MainCategory } from '../utils/catalogConfig';

interface HomePageProps {
  onNavigate: (page: AppPage) => void;
  onSelectCategory: (cat: MainCategory) => void;
  onSelectProduct: (product: ProductRecord) => void;
}

const SIX_STEPS = [
  {
    num: '01.',
    title: 'Unggah foto barang preloved',
    desc: 'Tambahkan 1–10 foto dari beberapa sisi atau video singkat agar kondisi barang terlihat jelas.',
  },
  {
    num: '02.',
    title: 'Isi informasi produk',
    desc: 'Lengkapi kategori, merek, harga beli awal, lama penggunaan, dan detail spesifik barang.',
  },
  {
    num: '03.',
    title: 'AI menganalisis kondisi barang',
    desc: 'Sistem memvalidasi kategori objek dan menilai kondisi setiap bagian dengan skor 0–100.',
  },
  {
    num: '04.',
    title: 'Dapatkan rekomendasi harga jual',
    desc: 'Terima rentang harga yang objektif berdasarkan kondisi, usia pakai, dan data pembanding.',
  },
  {
    num: '05.',
    title: 'Publikasikan produk di marketplace',
    desc: 'Atur harga akhir pilihanmu dan tayangkan produk langsung ke katalog utama ReWear.',
  },
  {
    num: '06.',
    title: 'Pembeli bertransaksi & barang dikirim',
    desc: 'Terima pesanan di dashboard penjual, kemas barang, masukkan resi, dan pantau hingga selesai.',
  },
];

export const HomePage: React.FC<HomePageProps> = ({
  onNavigate,
  onSelectCategory,
  onSelectProduct,
}) => {
  const {
    products,
    productsLoading,
    favoriteIds,
    toggleFavorite,
    heroImage,
    setHeroImage,
    resetHeroImage,
  } = useStore();
  const [editingHero, setEditingHero] = useState(false);

  const featuredProducts = products.slice(0, 3);
  const newestProducts = products.slice(0, 6);

  const handleHeroFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setHeroImage(reader.result);
        setEditingHero(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-20 pb-8">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 lg:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center py-4 lg:py-10">
            <p className="text-xs font-medium tracking-wide text-[#4F6F52]">
              Marketplace Fashion & Barang Pakai Preloved
            </p>
            <h1 className="mt-3 font-display font-bold text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.08] tracking-tight text-[#1D241E] text-balance">
              Give Your Clothes a Second Life
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#5A655C] leading-relaxed max-w-xl">
              Rewear menghadirkan pakaian preloved pilihan yang masih layak pakai
              dan stylish. Karena baju bagus tidak harus selalu baru!
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('sell')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Mulai Jual Barang</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-[#1D241E] border border-[#D4CEC2] text-sm font-semibold hover:bg-[#EFEAE0] transition-colors whitespace-nowrap shrink-0"
              >
                Jelajahi Produk
              </button>
            </div>

            <div className="mt-10 pt-6 border-t border-[#E5E0D5] grid grid-cols-3 gap-4 max-w-lg">
              <div>
                <p className="font-mono tabular-nums font-semibold text-xl text-[#1D241E]">
                  0–100
                </p>
                <p className="text-xs text-[#5A655C] mt-0.5">
                  Skor kondisi objektif
                </p>
              </div>
              <div>
                <p className="font-mono tabular-nums font-semibold text-xl text-[#1D241E]">
                  5 Kategori
                </p>
                <p className="text-xs text-[#5A655C] mt-0.5">
                  Pakaian, Sepatu, Tas, Hijab
                </p>
              </div>
              <div>
                <p className="font-mono tabular-nums font-semibold text-xl text-[#1D241E]">
                  Transparan
                </p>
                <p className="text-xs text-[#5A655C] mt-0.5">
                  Estimasi harga terbuka
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative">
            <div className="relative h-full min-h-[340px] lg:min-h-[460px] rounded-3xl overflow-hidden border border-[#E5E0D5] bg-[#EFEAE0]">
              <ProductArtwork
                src={heroImage}
                alt="Koleksi fashion preloved pilihan ReWear"
                category="Pakaian"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/70 via-black/30 to-transparent flex items-end justify-between gap-4">
                <div className="text-white">
                  <p className="text-xs opacity-90">Kurasi Sirkular ReWear</p>
                  <p className="font-display font-semibold text-sm sm:text-base">
                    Analisis kondisi visual sebelum publikasi produk
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingHero((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/95 text-[#1D241E] text-xs font-medium hover:bg-white transition-colors whitespace-nowrap shrink-0"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Edit Visual</span>
                </button>
              </div>
            </div>

            {editingHero && (
              <div className="mt-3 p-4 rounded-2xl bg-white border border-[#E5E0D5] space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#1D241E]">
                    Ubah Visual Fashion Hero
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      resetHeroImage();
                      setEditingHero(false);
                    }}
                    className="inline-flex items-center gap-1 text-xs text-[#4F6F52] hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset Default
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {ILLUSTRATION_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setHeroImage(preset.image);
                        setEditingHero(false);
                      }}
                      className="rounded-lg overflow-hidden border border-[#E5E0D5] hover:border-[#4F6F52] aspect-[4/3]"
                      title={preset.label}
                    >
                      <img
                        src={preset.image}
                        alt={preset.label}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F3F6F3] text-[#4F6F52] text-xs font-medium cursor-pointer hover:bg-[#E3EBE3]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Unggah Gambar Sendiri</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleHeroFileChange}
                    className="sr-only"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Kategori Produk */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1D241E]">
              Kategori Produk ReWear
            </h2>
            <p className="mt-1 text-sm text-[#5A655C]">
              Parameter penilaian kondisi disesuaikan untuk setiap kategori barang.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="text-sm font-medium text-[#4F6F52] hover:underline self-start sm:self-auto whitespace-nowrap"
          >
            Lihat semua katalog →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {(Object.keys(CATEGORIES) as MainCategory[]).map((catKey) => {
            const cat = CATEGORIES[catKey];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="text-left p-5 rounded-2xl bg-white border border-[#E5E0D5] hover:border-[#4F6F52] transition-colors flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-display font-semibold text-base text-[#1D241E]">
                    {cat.label}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#5A655C] leading-relaxed">
                    {cat.description}
                  </p>
                </div>
                <p className="mt-4 text-xs font-medium text-[#4F6F52]">
                  {cat.subCategories.length} subkategori →
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Produk Pilihan & Terbaru */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1D241E]">
                Produk Pilihan & Terbaru
              </h2>
              <p className="mt-1 text-sm text-[#5A655C]">
                Seluruh produk aktif tersinkronisasi langsung dari katalog terpusat ReWear.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="text-sm font-medium text-[#4F6F52] hover:underline whitespace-nowrap"
            >
              Jelajahi semua produk ({products.length}) →
            </button>
          </div>

          {productsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 rounded-2xl bg-[#EFEAE0] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {(newestProducts.length > 0 ? newestProducts : featuredProducts).map(
                (product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isFavorited={favoriteIds.includes(product.id)}
                    onSelect={onSelectProduct}
                    onToggleFavorite={toggleFavorite}
                  />
                ),
              )}
            </div>
          )}
        </div>
      </section>

      {/* Cara Kerja ReWear (6 Tahap) */}
      <section className="bg-[#EFEAE0]/70 border-y border-[#E5E0D5] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#1D241E]">
              Cara Kerja ReWear
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#5A655C]">
              Enam langkah sederhana untuk mengubah barang preloved layak pakai
              menjadi transaksi yang adil dan transparan.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {SIX_STEPS.map((step) => (
              <div
                key={step.num}
                className="p-6 rounded-2xl bg-white border border-[#E5E0D5]"
              >
                <span className="font-mono text-sm font-semibold text-[#4F6F52]">
                  {step.num}
                </span>
                <h3 className="mt-2 font-display font-semibold text-base text-[#1D241E]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-[#5A655C] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Penjelasan Fitur Rekomendasi Harga & Keunggulan ReWear */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 p-8 rounded-3xl bg-white border border-[#E5E0D5] flex flex-col justify-between">
            <div>
              <h2 className="font-display font-bold text-2xl text-[#1D241E]">
                Rekomendasi Harga yang Dapat Dijelaskan
              </h2>
              <p className="mt-3 text-sm text-[#5A655C] leading-relaxed">
                Banyak penjual preloved kesulitan menentukan harga karena takut
                terlalu mahal atau terlalu murah. ReWear memadukan skor kondisi
                aktual (0–100), harga beli awal, penyusutan lama pemakaian,
                kategori barang, dan referensi pembanding.
              </p>
              <ul className="mt-5 space-y-3 text-sm text-[#1D241E]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4F6F52] shrink-0 mt-0.5" />
                  <span>
                    Prioritas utama pada kondisi fisik dan harga beli awal, bukan
                    hanya nama merek.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4F6F52] shrink-0 mt-0.5" />
                  <span>
                    Penjual tetap berhak menyesuaikan harga akhir sebelum tayang.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#4F6F52] shrink-0 mt-0.5" />
                  <span>
                    Calon pembeli melihat perbandingan harga penjual dan estimasi sistem.
                  </span>
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="text-sm font-semibold text-[#4F6F52] hover:underline"
              >
                Pelajari cara kerja teknologi ReWear →
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 p-8 rounded-3xl bg-[#4F6F52] text-white flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#DCE5DC]">
                Ekonomi Sirkular & Sustainable Fashion
              </p>
              <h2 className="mt-2 font-display font-bold text-2xl sm:text-3xl text-balance">
                Punya pakaian atau aksesori yang jarang dipakai?
              </h2>
              <p className="mt-3 text-sm text-[#F3F6F3] leading-relaxed">
                Perpanjang usia pakai barang fesyenmu hari ini. Dapatkan analisis
                kondisi otomatis, rekomendasi harga dalam Rupiah, dan jangkau
                pembeli yang menghargai kualitas.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('sell')}
                className="px-6 py-3 rounded-full bg-white text-[#1D241E] text-sm font-semibold hover:bg-[#FAF8F3] transition-colors"
              >
                Mulai Jual Barang Sekarang
              </button>
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="px-6 py-3 rounded-full border border-white/40 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
              >
                Cari Barang Preloved
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
