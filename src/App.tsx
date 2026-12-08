import React, { useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { AboutPage } from './pages/AboutPage';
import { AuthPage } from './pages/AuthPage';
import { BuyerDashboardPage } from './pages/BuyerDashboardPage';
import { CartAndCheckoutPage } from './pages/CartAndCheckoutPage';
import { HomePage } from './pages/HomePage';
import { MarketplacePage } from './pages/MarketplacePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { SellPage } from './pages/SellPage';
import { SellerDashboardPage } from './pages/SellerDashboardPage';
import { AppPage, ProductRecord } from './types';
import { MainCategory } from './utils/catalogConfig';

function ReWearShell() {
  const [page, setPage] = useState<AppPage>('home');
  const [selectedCategory, setSelectedCategory] = useState<
    MainCategory | 'Semua'
  >('Semua');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

  const navigate = (nextPage: AppPage) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (cat: MainCategory) => {
    setSelectedCategory(cat);
    navigate('marketplace');
  };

  const handleSelectProduct = (product: ProductRecord) => {
    setSelectedProductId(product.id);
    navigate('detail');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F3] text-[#1D241E]">
      <Navbar currentPage={page} onNavigate={navigate} />

      <main className="flex-1">
        {page === 'home' && (
          <HomePage
            onNavigate={navigate}
            onSelectCategory={handleSelectCategory}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {page === 'marketplace' && (
          <MarketplacePage
            initialCategory={selectedCategory}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {page === 'detail' && selectedProductId !== null && (
          <ProductDetailPage
            productId={selectedProductId}
            onBack={() => navigate('marketplace')}
            onNavigate={navigate}
          />
        )}

        {page === 'sell' && (
          <SellPage
            onNavigate={navigate}
            onPublished={() => setSelectedCategory('Semua')}
          />
        )}

        {page === 'cart' && (
          <CartAndCheckoutPage mode="cart" onNavigate={navigate} />
        )}

        {page === 'checkout' && (
          <CartAndCheckoutPage mode="checkout" onNavigate={navigate} />
        )}

        {page === 'seller-dashboard' && (
          <SellerDashboardPage onNavigate={navigate} />
        )}

        {page === 'buyer-dashboard' && (
          <BuyerDashboardPage
            onNavigate={navigate}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {page === 'about' && <AboutPage onNavigate={navigate} />}

        {page === 'auth' && <AuthPage onNavigate={navigate} />}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <ReWearShell />
      </StoreProvider>
    </AuthProvider>
  );
}
