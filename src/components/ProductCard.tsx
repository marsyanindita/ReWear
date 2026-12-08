import React from 'react';
import { Heart } from 'lucide-react';
import { ProductRecord } from '../types';
import { formatRupiah } from '../utils/pricing';
import { ProductArtwork } from './ProductArtwork';

interface ProductCardProps {
  product: ProductRecord;
  isFavorited: boolean;
  onSelect: (product: ProductRecord) => void;
  onToggleFavorite: (productId: number) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isFavorited,
  onSelect,
  onToggleFavorite,
}) => {
  const isSold = product.status !== 'published' || product.stock <= 0;
  const specParts = [
    product.attributes?.size ? `Uk. ${product.attributes.size}` : null,
    product.attributes?.material || null,
  ].filter(Boolean);

  return (
    <article className="group flex flex-col bg-white rounded-2xl border border-[#E5E0D5] overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full bg-[#EFEAE0] overflow-hidden">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="block w-full h-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F6F52]"
          aria-label={`Lihat detail ${product.name}`}
        >
          <ProductArtwork
            src={product.photos?.[0]}
            alt={product.name}
            category={product.category}
            preset={product.illustrationPreset}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
              isSold ? 'grayscale-[35%] brightness-90' : ''
            }`}
          />
          {isSold && (
            <div
              aria-label="Status produk: Sold Out"
              className="absolute inset-0 bg-black/40 flex items-center justify-center pointer-events-none"
            >
              <span className="px-4 py-1.5 rounded-lg border-2 border-white/90 bg-red-700/90 text-white font-display font-extrabold text-sm tracking-[0.2em] uppercase -rotate-6 shadow-lg">
                SOLD OUT
              </span>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product.id);
          }}
          aria-label={
            isFavorited
              ? `Hapus ${product.name} dari favorit`
              : `Simpan ${product.name} ke favorit`
          }
          className={`absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center transition-colors border ${
            isFavorited
              ? 'bg-[#4F6F52] text-white border-[#4F6F52]'
              : 'bg-white/95 text-[#1D241E] border-[#E5E0D5] hover:bg-[#F3F6F3]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorited ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#5A655C]">
          <span className="truncate">
            {product.brand} · {product.category} · {product.subCategory}
          </span>
          <span className="shrink-0 font-medium text-[#4F6F52]">
            {product.isDemo ? 'Contoh' : 'Penjual'}
          </span>
        </div>

        <h3 className="mt-1.5 font-display font-semibold text-base text-[#1D241E] line-clamp-1">
          <button
            type="button"
            onClick={() => onSelect(product)}
            className="text-left hover:text-[#4F6F52] transition-colors w-full truncate"
          >
            {product.name}
          </button>
        </h3>

        <p className="mt-1 text-xs text-[#5A655C] line-clamp-1">
          {specParts.length > 0 ? specParts.join(' · ') : product.usageLabel}
        </p>

        <div className="mt-4 pt-3 border-t border-[#F0ECE2] flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] text-[#5A655C]">
              {product.conditionGrade} · {product.conditionScore}/100
            </p>
            <p className="font-mono tabular-nums font-semibold text-base text-[#1D241E]">
              {formatRupiah(product.sellingPrice)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelect(product)}
            disabled={isSold}
            className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              isSold
                ? 'bg-[#EFEAE0] text-[#5A655C] cursor-not-allowed'
                : 'bg-[#4F6F52] text-white hover:bg-[#3D5740]'
            }`}
          >
            {isSold ? 'Sold Out' : 'Lihat Detail'}
          </button>
        </div>
      </div>
    </article>
  );
};
