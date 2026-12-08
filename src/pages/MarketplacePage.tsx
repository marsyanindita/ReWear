import React, { useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { ProductRecord } from '../types';
import {
  CATEGORIES,
  MainCategory,
  POPULAR_BRANDS,
  getSizesForFilter,
  loadCustomBrands,
  saveCustomBrand,
} from '../utils/catalogConfig';

interface MarketplacePageProps {
  initialCategory?: MainCategory | 'Semua';
  onSelectProduct: (product: ProductRecord) => void;
}

export const MarketplacePage: React.FC<MarketplacePageProps> = ({
  initialCategory = 'Semua',
  onSelectProduct,
}) => {
  const {
    products,
    productsLoading,
    productsError,
    favoriteIds,
    toggleFavorite,
    refreshProducts,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('Semua');
  const [selectedBrand, setSelectedBrand] = useState<string>('Semua');
  const [customBrands, setCustomBrands] = useState<string[]>(() => loadCustomBrands());
  const [addingBrand, setAddingBrand] = useState(false);
  const [newBrandInput, setNewBrandInput] = useState('');
  const [selectedSize, setSelectedSize] = useState<string>('Semua');
  const [selectedGrade, setSelectedGrade] = useState<string>('Semua');
  const [sourceFilter, setSourceFilter] = useState<'semua' | 'penjual' | 'contoh'>('semua');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [sortBy, setSortBy] = useState<'terbaru' | 'termurah' | 'termahal'>('terbaru');

  useEffect(() => {
    setSelectedCategory(initialCategory);
    setSelectedSubCategory('Semua');
    setSelectedSize('Semua');
  }, [initialCategory]);

  const handleCategoryTabClick = (cat: string) => {
    setSelectedCategory(cat);
    setSelectedSubCategory('Semua');
    setSelectedSize('Semua');
  };

  const handleSubCategoryClick = (sub: string) => {
    setSelectedSubCategory(sub);
    setSelectedSize('Semua');
  };

  const uniqueBrands = useMemo(() => {
    const productBrands = products.map((p) => p.brand).filter(Boolean);
    const merged = Array.from(
      new Set([
        ...POPULAR_BRANDS.filter((b) => b !== 'Merek Lainnya'),
        ...customBrands,
        ...productBrands,
      ]),
    );
    return ['Semua', ...merged];
  }, [products, customBrands]);

  const availableSizes = useMemo(() => {
    const catKey = (
      selectedCategory !== 'Semua' && selectedCategory in CATEGORIES
        ? selectedCategory
        : 'Semua'
    ) as MainCategory | 'Semua';
    const baseSizes = getSizesForFilter(catKey, selectedSubCategory);
    const productSizes = products
      .filter((p) =>
        catKey === 'Semua'
          ? true
          : p.category === catKey &&
            (selectedSubCategory === 'Semua' ||
              p.subCategory === selectedSubCategory),
      )
      .map((p) => p.attributes?.size)
      .filter((s): s is string => Boolean(s));

    return ['Semua', ...Array.from(new Set([...baseSizes, ...productSizes]))];
  }, [products, selectedCategory, selectedSubCategory]);

  const activeCategoryDef =
    selectedCategory !== 'Semua' && selectedCategory in CATEGORIES
      ? CATEGORIES[selectedCategory as MainCategory]
      : null;

  const handleAddBrandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newBrandInput.trim();
    if (!cleaned) return;
    const updated = saveCustomBrand(cleaned);
    setCustomBrands(updated);
    setSelectedBrand(cleaned);
    setNewBrandInput('');
    setAddingBrand(false);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const maxP = maxPrice ? Number(maxPrice) : Infinity;

    const list = products.filter((p) => {
      if (selectedCategory !== 'Semua' && p.category !== selectedCategory) {
        return false;
      }
      if (
        selectedSubCategory !== 'Semua' &&
        p.subCategory !== selectedSubCategory
      ) {
        return false;
      }
      if (selectedBrand !== 'Semua' && p.brand !== selectedBrand) {
        return false;
      }
      if (selectedSize !== 'Semua' && p.attributes?.size !== selectedSize) {
        return false;
      }
      if (selectedGrade !== 'Semua' && p.conditionGrade !== selectedGrade) {
        return false;
      }
      if (sourceFilter === 'penjual' && p.isDemo) return false;
      if (sourceFilter === 'contoh' && !p.isDemo) return false;
      if (Number.isFinite(maxP) && p.sellingPrice > maxP) return false;

      if (q) {
        const haystack = `${p.name} ${p.brand} ${p.category} ${p.subCategory} ${p.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'termurah') {
      return [...list].sort((a, b) => a.sellingPrice - b.sellingPrice);
    }
    if (sortBy === 'termahal') {
      return [...list].sort((a, b) => b.sellingPrice - a.sellingPrice);
    }
    return list;
  }, [
    products,
    searchQuery,
    selectedCategory,
    selectedSubCategory,
    selectedBrand,
    selectedSize,
    selectedGrade,
    sourceFilter,
    maxPrice,
    sortBy,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('Semua');
    setSelectedSubCategory('Semua');
    setSelectedBrand('Semua');
    setSelectedSize('Semua');
    setSelectedGrade('Semua');
    setSourceFilter('semua');
    setMaxPrice('');
    setSortBy('terbaru');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#1D241E] text-balance">
            Temukan Fashion dan Barang Preloved Favoritmu
          </h1>
          <p className="mt-2 text-sm text-[#5A655C]">
            Katalog aktif terhubung langsung ke basis data pusat ReWear. Produk
            bertanda &ldquo;Penjual&rdquo; adalah unggahan asli pengguna, sedangkan
            &ldquo;Contoh&rdquo; adalah katalog kurasi awal.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshProducts}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#D4CEC2] text-xs font-medium text-[#1D241E] hover:bg-[#EFEAE0] self-start md:self-auto whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Muat Ulang Katalog</span>
        </button>
      </div>

      {/* Category Quick Tabs */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {['Semua', ...(Object.keys(CATEGORIES) as MainCategory[])].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryTabClick(cat)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-[#4F6F52] text-white'
                  : 'bg-white border border-[#E5E0D5] text-[#5A655C] hover:text-[#1D241E]'
              }`}
            >
              {cat}
              {cat !== 'Semua'
                ? ` (${CATEGORIES[cat as MainCategory].subCategories.length})`
                : ''}
            </button>
          ))}
        </div>

        {/* Subcategory Bar (shows all 19 subcategories when Pakaian is selected, etc.) */}
        {activeCategoryDef && (
          <div className="p-4 rounded-2xl bg-white border border-[#E5E0D5] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#1D241E]">
                Subkategori {activeCategoryDef.label} (
                {activeCategoryDef.subCategories.length} pilihan)
              </span>
              {selectedSubCategory !== 'Semua' && (
                <button
                  type="button"
                  onClick={() => handleSubCategoryClick('Semua')}
                  className="text-[#4F6F52] font-medium hover:underline"
                >
                  Lihat Semua {activeCategoryDef.label}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleSubCategoryClick('Semua')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedSubCategory === 'Semua'
                    ? 'bg-[#4F6F52] text-white'
                    : 'bg-[#FAF8F3] border border-[#E5E0D5] text-[#5A655C] hover:text-[#1D241E]'
                }`}
              >
                Semua Jenis
              </button>
              {activeCategoryDef.subCategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => handleSubCategoryClick(sub)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                    selectedSubCategory === sub
                      ? 'bg-[#4F6F52] text-white'
                      : 'bg-[#FAF8F3] border border-[#E5E0D5] text-[#5A655C] hover:text-[#1D241E]'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Search & Filters */}
      <div className="p-5 rounded-2xl bg-white border border-[#E5E0D5] space-y-4">
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5A655C] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kaos, sneakers, tote bag, pashmina, atau merek..."
              aria-label="Cari produk preloved"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm text-[#1D241E] focus:outline-none focus:border-[#4F6F52]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="space-y-2">
              <select
                value={selectedBrand}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__ADD_BRAND__') {
                    setAddingBrand(true);
                  } else {
                    setSelectedBrand(val);
                  }
                }}
                aria-label="Filter merek"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs text-[#1D241E]"
              >
                {uniqueBrands.map((b) => (
                  <option key={b} value={b}>
                    {b === 'Semua' ? 'Semua Merek' : b}
                  </option>
                ))}
                <option value="__ADD_BRAND__">+ Tambah Merek Baru...</option>
              </select>

              {addingBrand && (
                <form
                  onSubmit={handleAddBrandSubmit}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={newBrandInput}
                    onChange={(e) => setNewBrandInput(e.target.value)}
                    placeholder="Nama merek baru..."
                    aria-label="Nama merek baru"
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-[#4F6F52] bg-white text-xs text-[#1D241E]"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={!newBrandInput.trim()}
                    aria-label="Simpan merek baru"
                    className="p-1.5 rounded-lg bg-[#4F6F52] text-white disabled:opacity-40 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingBrand(false);
                      setNewBrandInput('');
                    }}
                    aria-label="Batal tambah merek"
                    className="p-1.5 rounded-lg border border-[#D4CEC2] text-[#5A655C] shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}
            </div>

            <select
              value={selectedSize}
              onChange={(e) => setSelectedSize(e.target.value)}
              aria-label="Filter ukuran"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs text-[#1D241E] self-start"
            >
              {availableSizes.map((s) => (
                <option key={s} value={s}>
                  {s === 'Semua'
                    ? selectedCategory === 'Semua'
                      ? 'Semua Ukuran'
                      : `Semua Ukuran ${selectedCategory}`
                    : `Uk. ${s}`}
                </option>
              ))}
            </select>

            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              aria-label="Filter kondisi"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs text-[#1D241E] self-start"
            >
              <option value="Semua">Semua Kondisi</option>
              <option value="Sangat Istimewa">Sangat Istimewa</option>
              <option value="Sangat Baik">Sangat Baik</option>
              <option value="Baik">Baik</option>
              <option value="Cukup">Cukup</option>
              <option value="Kurang Baik">Kurang Baik</option>
            </select>

            <input
              type="number"
              min={0}
              step={10000}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Harga maks (Rp)"
              aria-label="Filter harga maksimal"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs text-[#1D241E] self-start"
            />

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Urutkan produk"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs font-medium text-[#1D241E] self-start"
            >
              <option value="terbaru">Urutkan: Terbaru</option>
              <option value="termurah">Harga Terendah</option>
              <option value="termahal">Harga Tertinggi</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0ECE2] text-xs text-[#5A655C]">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Sumber Produk:</span>
            {(['semua', 'penjual', 'contoh'] as const).map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSourceFilter(src)}
                className={`px-3 py-1 rounded-full transition-colors ${
                  sourceFilter === src
                    ? 'bg-[#E3EBE3] text-[#1D241E] font-semibold'
                    : 'hover:bg-[#EFEAE0]'
                }`}
              >
                {src === 'semua'
                  ? 'Semua'
                  : src === 'penjual'
                    ? 'Unggahan Penjual'
                    : 'Produk Contoh'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono tabular-nums">
              Menampilkan {filteredProducts.length} produk
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="text-[#4F6F52] font-medium hover:underline"
            >
              Reset Filter
            </button>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {productsError && (
        <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-800">
          {productsError}
        </div>
      )}

      {productsLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-80 rounded-2xl bg-[#EFEAE0] animate-pulse"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-[#E5E0D5] text-center">
          <p className="font-display font-semibold text-lg text-[#1D241E]">
            Belum ada produk yang sesuai dengan filter Anda
          </p>
          <p className="mt-1 text-sm text-[#5A655C]">
            Coba ubah kata kunci pencarian atau reset filter kategori dan harga.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 px-5 py-2.5 rounded-full bg-[#4F6F52] text-white text-xs font-semibold hover:bg-[#3D5740]"
          >
            Tampilkan Semua Produk
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorited={favoriteIds.includes(product.id)}
              onSelect={onSelectProduct}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
};
