import React, { useState } from 'react';

interface ProductArtworkProps {
  src?: string;
  alt: string;
  category?: string;
  preset?: string;
  className?: string;
}

const CategoryIllustrationSvg: React.FC<{ category?: string }> = ({
  category,
}) => {
  switch (category) {
    case 'Sepatu':
      return (
        <svg viewBox="0 0 240 180" className="w-28 h-24 text-[#4F6F52]" fill="none">
          <path
            d="M36 122C36 105 46 88 64 78L94 58C102 52 112 56 120 66C132 80 152 88 184 94C198 97 206 108 206 122V132H36V122Z"
            fill="#E3EBE3"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M36 124H206" stroke="currentColor" strokeWidth="2.5" />
          <path d="M98 66L114 82M112 58L128 74" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'Tas':
      return (
        <svg viewBox="0 0 240 180" className="w-28 h-24 text-[#4F6F52]" fill="none">
          <path
            d="M84 64V52C84 36 100 24 120 24C140 24 156 36 156 52V64"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <rect
            x="58"
            y="64"
            width="124"
            height="92"
            rx="10"
            fill="#E3EBE3"
            stroke="currentColor"
            strokeWidth="2.5"
          />
          <path d="M58 92H182" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
        </svg>
      );
    case 'Hijab':
      return (
        <svg viewBox="0 0 240 180" className="w-28 h-24 text-[#4F6F52]" fill="none">
          <path
            d="M68 44C98 30 142 30 172 44L188 136C150 148 90 148 52 136L68 44Z"
            fill="#E3EBE3"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M84 56C106 86 134 98 164 124"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 240 180" className="w-28 h-24 text-[#4F6F52]" fill="none">
          <path
            d="M86 38L52 58L66 86L84 78V148H156V78L174 86L188 58L154 38C144 48 96 48 86 38Z"
            fill="#E3EBE3"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

export const ProductArtwork: React.FC<ProductArtworkProps> = ({
  src,
  alt,
  category,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFEAE0] text-[#4F6F52] p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <CategoryIllustrationSvg category={category} />
        <span className="mt-2 text-xs font-medium text-[#5A655C] text-center line-clamp-1">
          {category || 'Koleksi Preloved'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
