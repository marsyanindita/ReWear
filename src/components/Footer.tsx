import React from 'react';
import { AppPage } from '../types';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="border-t border-[#E5E0D5] bg-[#EFEAE0]/50 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <span className="font-display font-bold text-xl text-[#1D241E]">
              ReWear
            </span>
            <p className="mt-2 text-sm text-[#5A655C] max-w-md leading-relaxed">
              Give Your Clothes a Second Life. Platform marketplace fashion dan
              barang pakai preloved dengan analisis kondisi serta rekomendasi
              harga yang transparan dan objektif.
            </p>
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm text-[#1D241E]">
              Jelajahi
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#5A655C]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace')}
                  className="hover:text-[#1D241E] transition-colors"
                >
                  Katalog Produk
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('sell')}
                  className="hover:text-[#1D241E] transition-colors"
                >
                  Mulai Jual Barang
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-[#1D241E] transition-colors"
                >
                  Tentang ReWear
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-sm text-[#1D241E]">
              Akun & Transaksi
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#5A655C]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('buyer-dashboard')}
                  className="hover:text-[#1D241E] transition-colors"
                >
                  Dashboard Pembeli
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('seller-dashboard')}
                  className="hover:text-[#1D241E] transition-colors"
                >
                  Dashboard Penjual
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('cart')}
                  className="hover:text-[#1D241E] transition-colors"
                >
                  Keranjang Belanja
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E5E0D5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5A655C]">
          <p>© {new Date().getFullYear()} ReWear. Mendukung ekonomi sirkular dan sustainable fashion.</p>
          <p>
            Pembayaran QRIS/COD dan tarif pelacakan pengiriman pada platform ini
            berjalan dalam mode simulasi terintegrasi.
          </p>
        </div>
      </div>
    </footer>
  );
};
