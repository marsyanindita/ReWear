import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  QrCode,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { ProductArtwork } from '../components/ProductArtwork';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { AppPage, OrderRecord } from '../types';
import { SHIPPING_OPTIONS } from '../utils/catalogConfig';
import { calculateCheckoutTotal, formatRupiah } from '../utils/pricing';

interface CartAndCheckoutPageProps {
  mode: 'cart' | 'checkout';
  onNavigate: (page: AppPage) => void;
}

export const CartAndCheckoutPage: React.FC<CartAndCheckoutPageProps> = ({
  mode,
  onNavigate,
}) => {
  const { firebaseUser, userProfile, signInWithGoogle, apiFetch } = useAuth();
  const {
    cart,
    removeFromCart,
    clearCartItems,
    refreshProducts,
    refreshUserData,
  } = useStore();

  const [step, setStep] = useState<'cart' | 'checkout' | 'payment' | 'success'>(
    mode === 'checkout' ? 'checkout' : 'cart',
  );

  // Checkout Recipient Form
  const [recipientName, setRecipientName] = useState(userProfile?.name || '');
  const [recipientPhone, setRecipientPhone] = useState(userProfile?.phone || '');
  const [province, setProvince] = useState(userProfile?.province || '');
  const [city, setCity] = useState(userProfile?.city || '');
  const [district, setDistrict] = useState(userProfile?.district || '');
  const [postalCode, setPostalCode] = useState(userProfile?.postalCode || '');
  const [fullAddress, setFullAddress] = useState(userProfile?.address || '');
  const [buyerNote, setBuyerNote] = useState('');

  const [shippingId, setShippingId] = useState<'Ekonomis' | 'Reguler' | 'Kilat'>(
    'Reguler',
  );
  const [paymentMethod, setPaymentMethod] = useState<'QRIS' | 'COD'>('QRIS');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdOrders, setCreatedOrders] = useState<
    Array<{ order: OrderRecord; transaction: any }>
  >([]);

  const activeCart = useMemo(
    () => cart.filter((p) => p.status === 'published' && p.stock > 0),
    [cart],
  );
  const subtotal = useMemo(
    () => activeCart.reduce((acc, item) => acc + item.sellingPrice, 0),
    [activeCart],
  );
  const selectedShipping =
    SHIPPING_OPTIONS.find((s) => s.id === shippingId) || SHIPPING_OPTIONS[1];
  const totalPayment = calculateCheckoutTotal(
    subtotal,
    activeCart.length > 0 ? selectedShipping.cost : 0,
  );

  const handleProceedToCheckout = () => {
    setErrorMsg(null);
    setStep('checkout');
  };

  const handleGoToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (
      !recipientName.trim() ||
      !recipientPhone.trim() ||
      !province.trim() ||
      !city.trim() ||
      !district.trim() ||
      !postalCode.trim() ||
      !fullAddress.trim()
    ) {
      setErrorMsg('Mohon lengkapi seluruh kolom alamat penerima terlebih dahulu.');
      return;
    }
    setStep('payment');
  };

  const handleConfirmPayment = async () => {
    setErrorMsg(null);
    if (!firebaseUser) {
      const ok = await signInWithGoogle();
      if (!ok) {
        setErrorMsg(
          'Silakan masuk dengan akun Google agar pesanan dan pelacakan dapat tercatat.',
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const productIds = activeCart.map((item) => item.id);
      const res = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          productIds,
          recipientName,
          recipientPhone,
          province,
          city,
          district,
          postalCode,
          fullAddress,
          buyerNote,
          shippingService: selectedShipping.id,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal memproses pembayaran simulasi.');
        return;
      }

      setCreatedOrders(data.orders || []);
      clearCartItems(productIds);
      await Promise.all([refreshProducts(), refreshUserData()]);
      setStep('success');
    } catch {
      setErrorMsg('Terjadi kesalahan jaringan saat mengonfirmasi pembayaran.');
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'success') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="p-8 rounded-3xl bg-white border border-[#E5E0D5] space-y-6">
          <div className="flex items-center gap-3 text-[#4F6F52]">
            <CheckCircle2 className="w-8 h-8" />
            <div>
              <p className="text-xs font-semibold">Pembayaran Simulasi Berhasil</p>
              <h1 className="font-display font-bold text-2xl text-[#1D241E]">
                Pesanan Berhasil Dibuat
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#5A655C]">
            Stok barang preloved telah dikunci agar tidak dibeli pengguna lain
            dan pesanan langsung diteruskan ke dashboard penjual.
          </p>

          <div className="space-y-4">
            {createdOrders.map(({ order, transaction }) => (
              <div
                key={order.id}
                className="p-5 rounded-2xl bg-[#FAF8F3] border border-[#E5E0D5] space-y-3 text-xs"
              >
                <div className="flex flex-wrap justify-between gap-2 pb-2 border-b border-[#E5E0D5]">
                  <div>
                    <p className="text-[#5A655C]">Nomor Pesanan & Resi Pembelian</p>
                    <p className="font-mono tabular-nums font-bold text-sm text-[#1D241E]">
                      {order.orderNumber} · {transaction?.transactionNumber}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[#5A655C]">Status Pembayaran</p>
                    <p className="font-semibold text-[#4F6F52]">
                      {order.paymentStatus}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-[#5A655C]">Produk</p>
                    <p className="font-semibold text-[#1D241E]">
                      {order.productSnapshot.name}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5A655C]">Total Pembayaran ({order.paymentMethod})</p>
                    <p className="font-mono tabular-nums font-bold text-sm text-[#1D241E]">
                      {formatRupiah(order.totalPayment)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5A655C]">Penerima</p>
                    <p className="text-[#1D241E]">
                      {order.recipientName} ({order.recipientPhone})
                    </p>
                  </div>
                  <div>
                    <p className="text-[#5A655C]">Pengiriman</p>
                    <p className="text-[#1D241E]">
                      {order.shippingService} ({order.shippingEta})
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('buyer-dashboard')}
              className="px-6 py-3 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740]"
            >
              Lacak Pesanan di Dashboard Pembeli
            </button>
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="px-6 py-3 rounded-full bg-[#EFEAE0] text-[#1D241E] text-sm font-semibold"
            >
              Kembali Belanja
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#1D241E]">
            {step === 'cart'
              ? 'Keranjang Belanja'
              : step === 'checkout'
                ? 'Checkout Pesanan'
                : 'Simulasi Pembayaran'}
          </h1>
          <p className="mt-1 text-sm text-[#5A655C]">
            Setiap listing preloved tersedia 1 unit unik. Pastikan pilihanmu
            sebelum menyelesaikan pesanan.
          </p>
        </div>

        {step !== 'cart' && (
          <button
            type="button"
            onClick={() => setStep(step === 'payment' ? 'checkout' : 'cart')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F6F52] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
        )}
      </div>

      {activeCart.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-[#E5E0D5] text-center space-y-4">
          <ShoppingBag className="w-10 h-10 text-[#4F6F52] mx-auto" />
          <h2 className="font-display font-semibold text-xl text-[#1D241E]">
            Keranjang belanja Anda masih kosong
          </h2>
          <p className="text-sm text-[#5A655C]">
            Jelajahi katalog fashion preloved untuk menemukan barang pilihan.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('marketplace')}
            className="px-6 py-3 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740]"
          >
            Jelajahi Produk
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Main Column */}
          <div className="lg:col-span-7 space-y-4">
            {step === 'cart' &&
              activeCart.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E5E0D5] flex flex-col sm:flex-row gap-4 items-start sm:items-center"
                >
                  <div className="w-full sm:w-28 aspect-[4/3] rounded-xl overflow-hidden bg-[#EFEAE0] shrink-0">
                    <ProductArtwork
                      src={item.photos?.[0]}
                      alt={item.name}
                      category={item.category}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-[#5A655C]">
                      {item.category} · {item.sellerName}
                    </p>
                    <h3 className="font-display font-semibold text-base text-[#1D241E] truncate">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#5A655C] mt-0.5">
                      Jumlah: 1 unit preloved · Kondisi {item.conditionGrade}
                    </p>
                    <p className="mt-2 font-mono tabular-nums font-bold text-base text-[#1D241E]">
                      {formatRupiah(item.sellingPrice)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    aria-label={`Hapus ${item.name} dari keranjang`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#E5E0D5] text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              ))}

            {step === 'checkout' && (
              <form
                id="checkout-form"
                onSubmit={handleGoToPayment}
                className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E0D5] space-y-6"
              >
                <div className="space-y-4">
                  <h2 className="font-display font-bold text-lg text-[#1D241E]">
                    A. Informasi Penerima
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#1D241E] mb-1">
                        Nama Penerima *
                      </label>
                      <input
                        type="text"
                        required
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#1D241E] mb-1">
                        Nomor Telepon *
                      </label>
                      <input
                        type="tel"
                        required
                        value={recipientPhone}
                        onChange={(e) => setRecipientPhone(e.target.value)}
                        placeholder="08xxxxxxxxxx"
                        className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#1D241E] mb-1">
                        Provinsi *
                      </label>
                      <input
                        type="text"
                        required
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#1D241E] mb-1">
                        Kota / Kabupaten *
                      </label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#1D241E] mb-1">
                        Kecamatan *
                      </label>
                      <input
                        type="text"
                        required
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#1D241E] mb-1">
                        Kode Pos *
                      </label>
                      <input
                        type="text"
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm font-mono tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1D241E] mb-1">
                      Alamat Lengkap *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={fullAddress}
                      onChange={(e) => setFullAddress(e.target.value)}
                      placeholder="Nama jalan, nomor rumah, RT/RW, patokan..."
                      className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1D241E] mb-1">
                      Catatan untuk Penjual
                    </label>
                    <input
                      type="text"
                      value={buyerNote}
                      onChange={(e) => setBuyerNote(e.target.value)}
                      placeholder="Opsional, misalnya instruksi pengemasan"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                    />
                  </div>
                </div>

                {/* B. Pilihan Pengiriman */}
                <div className="pt-4 border-t border-[#F0ECE2] space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-lg text-[#1D241E]">
                      B. Pilihan Pengiriman
                    </h2>
                    <span className="text-[11px] text-[#5A655C]">
                      Tarif simulasi prototipe (bukan tarif resmi ekspedisi)
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {SHIPPING_OPTIONS.map((opt) => (
                      <label
                        key={opt.id}
                        className={`flex items-center justify-between gap-4 p-4 rounded-2xl border cursor-pointer transition-colors ${
                          shippingId === opt.id
                            ? 'bg-[#F3F6F3] border-[#4F6F52]'
                            : 'bg-[#FAF8F3] border-[#E5E0D5]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="shippingService"
                            checked={shippingId === opt.id}
                            onChange={() => setShippingId(opt.id)}
                          />
                          <div>
                            <p className="text-sm font-semibold text-[#1D241E]">
                              {opt.name}
                            </p>
                            <p className="text-xs text-[#5A655C]">
                              Estimasi: {opt.eta} · {opt.note}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums font-semibold text-sm text-[#1D241E]">
                          {formatRupiah(opt.cost)}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* D. Metode Pembayaran */}
                <div className="pt-4 border-t border-[#F0ECE2] space-y-3">
                  <h2 className="font-display font-bold text-lg text-[#1D241E]">
                    D. Metode Pembayaran (Simulasi)
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(['QRIS', 'COD'] as const).map((method) => (
                      <label
                        key={method}
                        className={`flex items-center gap-3 p-4 rounded-2xl border cursor-pointer ${
                          paymentMethod === method
                            ? 'bg-[#F3F6F3] border-[#4F6F52]'
                            : 'bg-[#FAF8F3] border-[#E5E0D5]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === method}
                          onChange={() => setPaymentMethod(method)}
                        />
                        <div>
                          <p className="text-sm font-semibold text-[#1D241E]">
                            {method === 'QRIS'
                              ? 'QRIS (Simulasi)'
                              : 'COD — Bayar di Tempat (Simulasi)'}
                          </p>
                          <p className="text-xs text-[#5A655C]">
                            {method === 'QRIS'
                              ? 'Scan QR simulasi & konfirmasi instan'
                              : 'Pembayaran tunai saat kurir tiba (mode simulasi)'}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740]"
                >
                  Lanjut ke Pembayaran Simulasi
                </button>
              </form>
            )}

            {step === 'payment' && (
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E0D5] space-y-6">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#F0ECE2]">
                  <div>
                    <p className="text-xs font-semibold text-[#4F6F52]">
                      Mode Pembayaran Simulasi
                    </p>
                    <h2 className="font-display font-bold text-xl text-[#1D241E]">
                      Konfirmasi Pembayaran ({paymentMethod})
                    </h2>
                  </div>
                  <Truck className="w-6 h-6 text-[#4F6F52]" />
                </div>

                {paymentMethod === 'QRIS' ? (
                  <div className="p-6 rounded-2xl bg-[#FAF8F3] border border-[#E5E0D5] flex flex-col items-center text-center space-y-3">
                    <div className="p-4 rounded-2xl bg-white border border-[#E5E0D5]">
                      <QrCode className="w-28 h-28 text-[#1D241E]" />
                    </div>
                    <p className="text-sm font-semibold text-[#1D241E]">
                      QRIS ReWear (Simulasi Pembayaran)
                    </p>
                    <p className="text-xs text-[#5A655C] max-w-md">
                      Ini adalah simulasi pembayaran untuk demonstrasi alur
                      transaksi. Tidak ada penarikan dana sungguhan.
                    </p>
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl bg-[#FAF8F3] border border-[#E5E0D5] space-y-2 text-sm">
                    <p className="font-semibold text-[#1D241E]">
                      Verifikasi Pesanan COD (Simulasi)
                    </p>
                    <p className="text-xs text-[#5A655C]">
                      Penerima: {recipientName} ({recipientPhone}) — {fullAddress},{' '}
                      {district}, {city}, {province} {postalCode}
                    </p>
                  </div>
                )}

                {!firebaseUser && (
                  <div className="p-4 rounded-xl bg-[#F3F6F3] border border-[#C8D7C9] text-xs text-[#1D241E]">
                    Masuk dengan akun Google akan otomatis diminta saat menekan
                    Konfirmasi Pembayaran agar pesanan tersimpan di akun Anda.
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleConfirmPayment}
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740] disabled:opacity-50"
                >
                  {submitting ? 'Memproses Pesanan...' : 'Konfirmasi Pembayaran'}
                </button>
              </div>
            )}
          </div>

          {/* Right Summary Card */}
          <aside className="lg:col-span-5 p-6 rounded-3xl bg-white border border-[#E5E0D5] space-y-5 sticky top-24">
            <h2 className="font-display font-bold text-lg text-[#1D241E]">
              {step === 'cart' ? 'Ringkasan Pesanan' : 'C. Ringkasan Pesanan'}
            </h2>

            <div className="divide-y divide-[#F0ECE2] max-h-60 overflow-y-auto">
              {activeCart.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <span className="text-[#1D241E] font-medium truncate">
                    {item.name}
                  </span>
                  <span className="font-mono tabular-nums text-[#1D241E] shrink-0">
                    {formatRupiah(item.sellingPrice)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#E5E0D5] space-y-2 text-sm">
              <div className="flex justify-between text-[#5A655C]">
                <span>Subtotal Produk ({activeCart.length} barang)</span>
                <span className="font-mono tabular-nums text-[#1D241E]">
                  {formatRupiah(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#5A655C]">
                <span>Biaya Pengiriman ({selectedShipping.id})</span>
                <span className="font-mono tabular-nums text-[#1D241E]">
                  {step === 'cart' ? 'Dihitung saat checkout' : formatRupiah(selectedShipping.cost)}
                </span>
              </div>
              <div className="pt-3 border-t border-[#E5E0D5] flex justify-between font-bold text-base text-[#1D241E]">
                <span>Total Pembayaran</span>
                <span className="font-mono tabular-nums text-[#4F6F52]">
                  {formatRupiah(step === 'cart' ? subtotal : totalPayment)}
                </span>
              </div>
            </div>

            {step === 'cart' && (
              <button
                type="button"
                onClick={handleProceedToCheckout}
                className="w-full py-3.5 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740]"
              >
                Lanjutkan ke Checkout
              </button>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
