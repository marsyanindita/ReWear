import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { AppPage } from '../types';

interface NavbarProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate }) => {
  const { firebaseUser, userProfile } = useAuth();
  const { cart } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: AppPage; label: string }> = [
    { id: 'home', label: 'Beranda' },
    { id: 'marketplace', label: 'Jelajahi Produk' },
    { id: 'sell', label: 'Jual Barang' },
    { id: 'about', label: 'Tentang ReWear' },
  ];

  const handleNav = (page: AppPage) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F3]/95 backdrop-blur-sm border-b border-[#E5E0D5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display font-bold text-xl tracking-tight text-[#1D241E] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F6F52] rounded-md px-1"
        >
          ReWear
        </button>

        {/* Zone 2: Primary Navigation Links */}
        <nav
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5A655C]"
          aria-label="Navigasi utama"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                currentPage === item.id
                  ? 'border-[#4F6F52] text-[#1D241E] font-semibold'
                  : 'border-transparent hover:text-[#1D241E] hover:border-[#C8D7C9]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('cart')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              currentPage === 'cart' || currentPage === 'checkout'
                ? 'border-[#4F6F52] text-[#1D241E] font-semibold'
                : 'border-transparent hover:text-[#1D241E] hover:border-[#C8D7C9]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Keranjang</span>
            <span className="font-mono tabular-nums text-xs text-[#4F6F52]">
              ({cart.length})
            </span>
          </button>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {firebaseUser ? (
            <button
              type="button"
              onClick={() =>
                handleNav(
                  userProfile?.role === 'penjual'
                    ? 'seller-dashboard'
                    : 'buyer-dashboard',
                )
              }
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-full bg-[#4F6F52] text-white text-xs font-medium hover:bg-[#3D5740] transition-colors whitespace-nowrap shrink-0"
            >
              {userProfile?.name ? `Akun · ${userProfile.name.split(' ')[0]}` : 'Dashboard Akun'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('auth')}
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-full bg-[#4F6F52] text-white text-xs font-medium hover:bg-[#3D5740] transition-colors whitespace-nowrap shrink-0"
            >
              Masuk / Daftar
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden w-11 h-11 rounded-full flex items-center justify-center text-[#1D241E] hover:bg-[#EFEAE0] transition-colors"
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5E0D5] bg-[#FAF8F3] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`block w-full text-left px-4 py-3 rounded-xl text-sm font-medium ${
                currentPage === item.id
                  ? 'bg-[#E3EBE3] text-[#1D241E]'
                  : 'text-[#5A655C] hover:bg-[#EFEAE0]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('cart')}
            className="block w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-[#5A655C] hover:bg-[#EFEAE0]"
          >
            Keranjang Belanja ({cart.length})
          </button>
          {firebaseUser ? (
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleNav('buyer-dashboard')}
                className="px-4 py-3 rounded-full bg-[#EFEAE0] text-[#1D241E] text-xs font-semibold text-center"
              >
                Dashboard Pembeli
              </button>
              <button
                type="button"
                onClick={() => handleNav('seller-dashboard')}
                className="px-4 py-3 rounded-full bg-[#4F6F52] text-white text-xs font-semibold text-center"
              >
                Dashboard Penjual
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('auth')}
              className="w-full px-4 py-3 rounded-full bg-[#4F6F52] text-white text-sm font-medium text-center mt-2"
            >
              Masuk / Daftar
            </button>
          )}
        </div>
      )}
    </header>
  );
};
