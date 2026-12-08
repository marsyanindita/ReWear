import React, { useState } from 'react';
import { CheckCircle2, Heart, PackageCheck, Star, Truck, User } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { AppPage, OrderRecord, ProductRecord } from '../types';
import { ORDER_TIMELINE_STEPS } from '../utils/catalogConfig';
import { formatRupiah } from '../utils/pricing';

interface BuyerDashboardPageProps {
  onNavigate: (page: AppPage) => void;
  onSelectProduct: (product: ProductRecord) => void;
}

export const BuyerDashboardPage: React.FC<BuyerDashboardPageProps> = ({
  onNavigate,
  onSelectProduct,
}) => {
  const {
    firebaseUser,
    userProfile,
    signInWithGoogle,
    logout,
    refreshProfile,
    apiFetch,
  } = useAuth();
  const {
    products,
    favoriteIds,
    toggleFavorite,
    buyerOrders,
    refreshProducts,
    refreshUserData,
  } = useStore();

  const [tab, setTab] = useState<'pesanan' | 'favorit' | 'profil' | 'riwayat'>(
    'pesanan',
  );
  const [name, setName] = useState(userProfile?.name || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [province, setProvince] = useState(userProfile?.province || '');
  const [city, setCity] = useState(userProfile?.city || '');
  const [district, setDistrict] = useState(userProfile?.district || '');
  const [postalCode, setPostalCode] = useState(userProfile?.postalCode || '');
  const [address, setAddress] = useState(userProfile?.address || '');
  const [feedback, setFeedback] = useState<string | null>(null);

  const [ratingMap, setRatingMap] = useState<Record<number, number>>({});
  const [reviewMap, setReviewMap] = useState<Record<number, string>>({});

  if (!firebaseUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-[#1D241E]">
          Masuk untuk Mengakses Dashboard Pembeli
        </h1>
        <p className="text-sm text-[#5A655C]">
          Pantau pesanan, lacak status pengiriman, simpan barang favorit, dan
          kelola alamat pengiriman Anda.
        </p>
        <button
          type="button"
          onClick={signInWithGoogle}
          className="px-6 py-3 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740]"
        >
          Masuk dengan Google
        </button>
      </div>
    );
  }

  const favoriteProducts = products.filter((p) => favoriteIds.includes(p.id));
  const activeOrders = buyerOrders.filter((o) => o.orderStatus !== 'Selesai');
  const completedOrders = buyerOrders.filter((o) => o.orderStatus === 'Selesai');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/me', {
      method: 'PUT',
      body: JSON.stringify({
        name,
        phone,
        province,
        city,
        district,
        postalCode,
        address,
      }),
    });
    if (res.ok) {
      await refreshProfile();
      setFeedback('Profil dan alamat pengiriman berhasil disimpan.');
    }
  };

  const handleConfirmReceived = async (order: OrderRecord) => {
    const rating = ratingMap[order.id] ?? 5;
    const review = reviewMap[order.id] ?? '';
    const res = await apiFetch(`/api/orders/${order.id}/confirm-received`, {
      method: 'POST',
      body: JSON.stringify({ rating, review }),
    });
    if (res.ok) {
      setFeedback(
        `Pesanan ${order.orderNumber} dikonfirmasi diterima. Transaksi selesai!`,
      );
      await Promise.all([refreshUserData(), refreshProducts()]);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#1D241E]">
            Dashboard Pembeli
          </h1>
          <p className="mt-1 text-sm text-[#5A655C]">
            Halo, <span className="font-semibold text-[#1D241E]">{userProfile?.name || firebaseUser.email}</span> ·
            Pantau pengiriman, favorit, dan riwayat belanja Anda.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="px-4 py-2.5 rounded-full bg-[#4F6F52] text-white text-xs font-semibold hover:bg-[#3D5740]"
          >
            Kembali Berbelanja
          </button>
          <button
            type="button"
            onClick={() => onNavigate('seller-dashboard')}
            className="px-4 py-2.5 rounded-full bg-white border border-[#D4CEC2] text-xs font-semibold text-[#1D241E]"
          >
            Dashboard Penjual
          </button>
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2.5 rounded-full bg-[#EFEAE0] text-xs font-semibold text-[#5A655C]"
          >
            Keluar
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-[#E3EBE3] text-xs font-medium text-[#1D241E]">
          {feedback}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E0D5] pb-3">
        {[
          { id: 'pesanan', label: `Pesanan & Pelacakan (${activeOrders.length})`, icon: Truck },
          { id: 'riwayat', label: `Riwayat Selesai (${completedOrders.length})`, icon: PackageCheck },
          { id: 'favorit', label: `Favorit (${favoriteProducts.length})`, icon: Heart },
          { id: 'profil', label: 'Profil & Alamat', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as any)}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold ${
                tab === item.id
                  ? 'bg-[#4F6F52] text-white'
                  : 'bg-white border border-[#E5E0D5] text-[#5A655C]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Orders & 7-Stage Interactive Timeline */}
      {tab === 'pesanan' && (
        <div className="space-y-6">
          {activeOrders.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white border border-[#E5E0D5] text-center space-y-3">
              <p className="font-display font-semibold text-base text-[#1D241E]">
                Belum ada pesanan aktif saat ini
              </p>
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="px-5 py-2.5 rounded-full bg-[#4F6F52] text-white text-xs font-semibold"
              >
                Jelajahi Katalog Produk
              </button>
            </div>
          ) : (
            activeOrders.map((order) => {
              const currentStep = order.shipping?.shippingStatus || '';
              return (
                <div
                  key={order.id}
                  className="p-6 rounded-3xl bg-white border border-[#E5E0D5] space-y-5"
                >
                  <div className="flex flex-wrap justify-between gap-4 pb-3 border-b border-[#F0ECE2]">
                    <div>
                      <p className="font-mono tabular-nums text-xs font-bold text-[#4F6F52]">
                        {order.orderNumber}
                      </p>
                      <h3 className="font-display font-semibold text-lg text-[#1D241E]">
                        {order.productSnapshot.name}
                      </h3>
                      <p className="text-xs text-[#5A655C]">
                        Kurir: {order.shipping?.courierName || 'Menunggu'} ·
                        Resi:{' '}
                        <span className="font-mono">
                          {order.shipping?.trackingNumber || '-'}
                        </span>{' '}
                        · Estimasi: {order.shippingEta}
                      </p>
                    </div>
                    <div className="sm:text-right text-xs">
                      <p className="font-mono tabular-nums font-bold text-base text-[#1D241E]">
                        {formatRupiah(order.totalPayment)}
                      </p>
                      <p className="text-[#5A655C]">
                        {order.paymentStatus} · Status:{' '}
                        <span className="font-semibold text-[#4F6F52]">
                          {order.orderStatus}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* 7-Stage Interactive Timeline */}
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-[#1D241E]">
                      Linimasa Pengiriman (Simulasi Pelacakan)
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                      {ORDER_TIMELINE_STEPS.map((stepLabel, idx) => {
                        const reached =
                          order.shipping?.timeline?.some(
                            (t) =>
                              t.step.toLowerCase() === stepLabel.toLowerCase(),
                          ) || currentStep === stepLabel;
                        return (
                          <div
                            key={stepLabel}
                            className={`p-2.5 rounded-xl border text-[11px] ${
                              reached
                                ? 'bg-[#E3EBE3] border-[#4F6F52] text-[#1D241E] font-semibold'
                                : 'bg-[#FAF8F3] border-[#E5E0D5] text-[#5A655C]'
                            }`}
                          >
                            <span className="font-mono block text-[10px]">
                              0{idx + 1}
                            </span>
                            {stepLabel}
                          </div>
                        );
                      })}
                    </div>

                    {order.shipping?.timeline?.length ? (
                      <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#EFEAE0] space-y-1.5 text-xs">
                        {order.shipping.timeline.map((entry, idx) => (
                          <div key={idx} className="flex justify-between gap-4">
                            <span className="text-[#1D241E]">
                              <span className="font-semibold">{entry.label}:</span>{' '}
                              {entry.note}
                            </span>
                            <span className="font-mono text-[11px] text-[#5A655C] shrink-0">
                              {new Date(entry.timestamp).toLocaleTimeString(
                                'id-ID',
                                { hour: '2-digit', minute: '2-digit' },
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  {/* Confirm Receipt & Rating */}
                  <div className="pt-4 border-t border-[#F0ECE2] space-y-3">
                    <p className="text-xs font-semibold text-[#1D241E]">
                      Konfirmasi Penerimaan & Penilaian Barang
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <select
                        value={ratingMap[order.id] ?? 5}
                        onChange={(e) =>
                          setRatingMap((prev) => ({
                            ...prev,
                            [order.id]: Number(e.target.value),
                          }))
                        }
                        aria-label="Penilaian bintang"
                        className="sm:col-span-3 px-3 py-2 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs font-medium"
                      >
                        <option value={5}>★★★★★ (5/5)</option>
                        <option value={4}>★★★★☆ (4/5)</option>
                        <option value={3}>★★★☆☆ (3/5)</option>
                        <option value={2}>★★☆☆☆ (2/5)</option>
                        <option value={1}>★☆☆☆☆ (1/5)</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Tulis ulasan kondisi barang yang diterima..."
                        value={reviewMap[order.id] ?? ''}
                        onChange={(e) =>
                          setReviewMap((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }))
                        }
                        className="sm:col-span-6 px-3.5 py-2 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleConfirmReceived(order)}
                        className="sm:col-span-3 px-4 py-2.5 rounded-full bg-[#4F6F52] text-white text-xs font-semibold hover:bg-[#3D5740]"
                      >
                        Pesanan Diterima
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Completed Transaction History */}
      {tab === 'riwayat' && (
        <div className="space-y-4">
          {completedOrders.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white border border-[#E5E0D5] text-center text-sm text-[#5A655C]">
              Belum ada transaksi selesai.
            </div>
          ) : (
            completedOrders.map((order) => (
              <div
                key={order.id}
                className="p-5 rounded-2xl bg-white border border-[#E5E0D5] flex flex-col sm:flex-row justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="font-mono text-xs text-[#4F6F52] font-bold">
                    {order.transaction?.transactionNumber} · {order.orderNumber}
                  </p>
                  <h3 className="font-display font-semibold text-base text-[#1D241E]">
                    {order.productSnapshot.name}
                  </h3>
                  {order.transaction?.buyerReview && (
                    <p className="text-xs text-[#5A655C] flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                      <span>
                        {order.transaction.buyerRating}/5 — &ldquo;
                        {order.transaction.buyerReview}&rdquo;
                      </span>
                    </p>
                  )}
                </div>
                <div className="sm:text-right text-xs">
                  <p className="font-mono tabular-nums font-bold text-base text-[#1D241E]">
                    {formatRupiah(order.totalPayment)}
                  </p>
                  <p className="inline-flex items-center gap-1 text-[#4F6F52] font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Transaksi Selesai</span>
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Favorites */}
      {tab === 'favorit' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {favoriteProducts.length === 0 ? (
            <div className="sm:col-span-2 lg:col-span-3 p-10 rounded-3xl bg-white border border-[#E5E0D5] text-center text-sm text-[#5A655C]">
              Belum ada produk favorit yang disimpan.
            </div>
          ) : (
            favoriteProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                isFavorited={true}
                onSelect={onSelectProduct}
                onToggleFavorite={toggleFavorite}
              />
            ))
          )}
        </div>
      )}

      {/* Profile & Address */}
      {tab === 'profil' && (
        <form
          onSubmit={handleSaveProfile}
          className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E0D5] max-w-2xl space-y-4"
        >
          <h2 className="font-display font-bold text-lg text-[#1D241E]">
            Profil Akun & Alamat Pengiriman Default
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Nama Lengkap</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Nomor Telepon</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Provinsi</label>
              <input
                type="text"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Kota/Kabupaten</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Kecamatan</label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Kode Pos</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Alamat Lengkap</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 rounded-full bg-[#4F6F52] text-white text-xs font-semibold hover:bg-[#3D5740]"
          >
            Simpan Profil & Alamat
          </button>
        </form>
      )}
    </div>
  );
};
