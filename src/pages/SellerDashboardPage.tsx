import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Send,
  Star,
  Trash2,
  Truck,
} from 'lucide-react';
import { ProductArtwork } from '../components/ProductArtwork';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import {
  AppPage,
  OrderRecord,
  ProductRecord,
  SellerInboxMessage,
} from '../types';
import { ILLUSTRATION_PRESETS } from '../utils/catalogConfig';
import { formatRupiah } from '../utils/pricing';

interface SellerDashboardPageProps {
  onNavigate: (page: AppPage) => void;
}

export const SellerDashboardPage: React.FC<SellerDashboardPageProps> = ({
  onNavigate,
}) => {
  const { firebaseUser, signInWithGoogle, apiFetch } = useAuth();
  const { sellerOrders, refreshProducts, refreshUserData } = useStore();

  const [tab, setTab] = useState<'produk' | 'pesanan' | 'pesan' | 'ulasan'>('produk');
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    'semua' | 'belum-bayar' | 'perlu-dikirim' | 'dikirim' | 'selesai'
  >('perlu-dikirim');
  const [needShipSubTab, setNeedShipSubTab] = useState<
    'semua' | 'perlu-diproses' | 'telah-diproses'
  >('semua');
  const [shippingServiceFilter, setShippingServiceFilter] = useState<string>('Semua');
  const [orderSort, setOrderSort] = useState<'terbaru' | 'terlama'>('terbaru');

  const [myProducts, setMyProducts] = useState<ProductRecord[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Seller Inbox Messages State
  const [inboxMessages, setInboxMessages] = useState<SellerInboxMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const [sendingReplyKey, setSendingReplyKey] = useState<string | null>(null);

  // Edit Product Modal/Panel State
  const [editingProduct, setEditingProduct] = useState<ProductRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPreset, setEditPreset] = useState('');

  // Seller Order Fulfillment Form State
  const [courierInputs, setCourierInputs] = useState<Record<number, string>>({});
  const [resiInputs, setResiInputs] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadSellerProducts = useCallback(async () => {
    if (!firebaseUser) return;
    setLoadingProducts(true);
    try {
      const res = await apiFetch('/api/seller/products');
      if (res.ok) {
        const data = await res.json();
        setMyProducts(data.products || []);
      }
    } finally {
      setLoadingProducts(false);
    }
  }, [firebaseUser, apiFetch]);

  const loadSellerMessages = useCallback(async () => {
    if (!firebaseUser) return;
    setLoadingMessages(true);
    try {
      const res = await apiFetch('/api/seller/messages');
      if (res.ok) {
        const data = await res.json();
        setInboxMessages(data.messages || []);
      }
    } finally {
      setLoadingMessages(false);
    }
  }, [firebaseUser, apiFetch]);

  useEffect(() => {
    if (!firebaseUser) return;
    loadSellerProducts();
    loadSellerMessages();
    refreshUserData();
  }, [firebaseUser, loadSellerProducts, loadSellerMessages, refreshUserData]);

  const unreadMessageCount = useMemo(
    () =>
      inboxMessages.filter(
        (m) => m.senderRole === 'buyer' && !m.isReadBySeller,
      ).length,
    [inboxMessages],
  );

  const conversations = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        productId: number;
        productName: string;
        productPhoto: string;
        productPrice: number;
        buyerUid: string;
        buyerName: string;
        unreadCount: number;
        messages: SellerInboxMessage[];
      }
    >();

    // inboxMessages arrives DESC; group then sort messages ASC per thread
    for (const msg of inboxMessages) {
      const key = `${msg.productId}::${msg.buyerUid}`;
      const existing = groups.get(key);
      if (!existing) {
        groups.set(key, {
          key,
          productId: msg.productId,
          productName: msg.productName,
          productPhoto: msg.productPhoto,
          productPrice: msg.productPrice,
          buyerUid: msg.buyerUid,
          buyerName: msg.buyerName,
          unreadCount:
            msg.senderRole === 'buyer' && !msg.isReadBySeller ? 1 : 0,
          messages: [msg],
        });
      } else {
        if (msg.senderRole === 'buyer' && !msg.isReadBySeller) {
          existing.unreadCount += 1;
        }
        existing.messages.push(msg);
      }
    }

    return Array.from(groups.values()).map((conv) => ({
      ...conv,
      messages: [...conv.messages].sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      ),
    }));
  }, [inboxMessages]);

  if (!firebaseUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display font-bold text-2xl text-[#1D241E]">
          Masuk untuk Mengakses Dashboard Penjual
        </h1>
        <p className="text-sm text-[#5A655C]">
          Kelola seluruh produk preloved yang Anda publikasikan dan proses
          pesanan masuk di satu tempat.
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

  const activeCount = myProducts.filter((p) => p.status === 'published').length;
  const soldCount = myProducts.filter((p) => p.status === 'sold').length;

  const unpaidOrders = sellerOrders.filter((o) =>
    o.paymentStatus.toLowerCase().includes('belum bayar'),
  );
  const needToShipOrders = sellerOrders.filter((o) =>
    ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Sedang Diproses', 'Sedang Dikemas'].includes(
      o.orderStatus,
    ),
  );
  const needProcessOrders = needToShipOrders.filter(
    (o) => o.orderStatus === 'Menunggu Konfirmasi',
  );
  const processedOrders = needToShipOrders.filter((o) =>
    ['Dikonfirmasi', 'Sedang Diproses', 'Sedang Dikemas'].includes(o.orderStatus),
  );
  const shippedOrders = sellerOrders.filter((o) =>
    ['Dikirim', 'Dalam Perjalanan'].includes(o.orderStatus),
  );
  const completedSellerOrders = sellerOrders.filter(
    (o) => o.orderStatus === 'Selesai',
  );
  const reviewedOrders = sellerOrders.filter(
    (o) =>
      o.transaction?.buyerRating !== null &&
      o.transaction?.buyerRating !== undefined,
  );
  const averageRating =
    reviewedOrders.length > 0
      ? (
          reviewedOrders.reduce(
            (sum, o) => sum + (o.transaction?.buyerRating || 0),
            0,
          ) / reviewedOrders.length
        ).toFixed(1)
      : '0.0';

  const displayedOrders = useMemo(() => {
    let base = sellerOrders;
    if (orderStatusFilter === 'belum-bayar') {
      base = unpaidOrders;
    } else if (orderStatusFilter === 'perlu-dikirim') {
      base = needToShipOrders;
      if (needShipSubTab === 'perlu-diproses') {
        base = needProcessOrders;
      } else if (needShipSubTab === 'telah-diproses') {
        base = processedOrders;
      }
    } else if (orderStatusFilter === 'dikirim') {
      base = shippedOrders;
    } else if (orderStatusFilter === 'selesai') {
      base = completedSellerOrders;
    }

    if (shippingServiceFilter !== 'Semua') {
      base = base.filter((o) => o.shippingService === shippingServiceFilter);
    }

    return [...base].sort((a, b) => {
      const diff =
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return orderSort === 'terbaru' ? diff : -diff;
    });
  }, [
    sellerOrders,
    unpaidOrders,
    needToShipOrders,
    needProcessOrders,
    processedOrders,
    shippedOrders,
    completedSellerOrders,
    orderStatusFilter,
    needShipSubTab,
    shippingServiceFilter,
    orderSort,
  ]);

  const totalSales = sellerOrders.reduce((acc, o) => acc + o.totalPayment, 0);

  const startEdit = (product: ProductRecord) => {
    setEditingProduct(product);
    setEditName(product.name);
    setEditPrice(String(product.sellingPrice));
    setEditDesc(product.description);
    setEditPreset(product.illustrationPreset || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const presetObj = ILLUSTRATION_PRESETS.find((p) => p.id === editPreset);
    const updatedPhotos =
      presetObj && editingProduct.photos?.[0]?.startsWith('/src/assets/')
        ? [presetObj.image]
        : editingProduct.photos;

    const res = await apiFetch(`/api/products/${editingProduct.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        name: editName.trim(),
        sellingPrice: Number(editPrice),
        description: editDesc.trim(),
        illustrationPreset: editPreset,
        photos: updatedPhotos,
      }),
    });
    if (res.ok) {
      setEditingProduct(null);
      setFeedback('Perubahan produk tersimpan dan langsung diperbarui di marketplace.');
      await Promise.all([loadSellerProducts(), refreshProducts()]);
    }
  };

  const handleToggleActive = async (product: ProductRecord) => {
    const nextStatus = product.status === 'published' ? 'inactive' : 'published';
    const res = await apiFetch(`/api/products/${product.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await Promise.all([loadSellerProducts(), refreshProducts()]);
    }
  };

  const handleDeleteProduct = async (productId: number) => {
    const res = await apiFetch(`/api/products/${productId}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setFeedback('Produk berhasil dihapus dari katalog.');
      await Promise.all([loadSellerProducts(), refreshProducts()]);
    }
  };

  const handleUpdateOrderStatus = async (
    order: OrderRecord,
    nextStatus:
      | 'Dikonfirmasi'
      | 'Sedang Diproses'
      | 'Sedang Dikemas'
      | 'Dikirim'
      | 'Dalam Perjalanan',
  ) => {
    const courierName =
      courierInputs[order.id] ??
      (order.shipping?.courierName !== 'Belum ditentukan'
        ? order.shipping?.courierName
        : 'JNE / SiCepat (Simulasi)');
    const trackingNumber =
      resiInputs[order.id] ?? order.shipping?.trackingNumber ?? '';

    if (nextStatus === 'Dikirim' && !trackingNumber.trim()) {
      setFeedback('Masukkan nomor resi pengiriman sebelum mengubah status menjadi Dikirim.');
      return;
    }

    const res = await apiFetch(`/api/orders/${order.id}/seller`, {
      method: 'PATCH',
      body: JSON.stringify({
        orderStatus: nextStatus,
        courierName,
        trackingNumber,
      }),
    });

    if (res.ok) {
      setFeedback(`Status pesanan ${order.orderNumber} diperbarui menjadi ${nextStatus}.`);
      await refreshUserData();
    }
  };

  const handleSendReply = async (
    threadKey: string,
    productId: number,
    buyerUid: string,
  ) => {
    const replyText = (replyInputs[threadKey] || '').trim();
    if (!replyText) return;

    setSendingReplyKey(threadKey);
    try {
      const res = await apiFetch('/api/seller/messages/reply', {
        method: 'POST',
        body: JSON.stringify({
          productId,
          buyerUid,
          message: replyText,
        }),
      });
      if (res.ok) {
        setReplyInputs((prev) => ({ ...prev, [threadKey]: '' }));
        setFeedback('Balasan berhasil dikirim ke pembeli.');
        await loadSellerMessages();
      } else {
        const err = await res.json();
        setFeedback(err.error || 'Gagal mengirim balasan.');
      }
    } finally {
      setSendingReplyKey(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-3xl text-[#1D241E]">
            Dashboard Penjual
          </h1>
          <p className="mt-1 text-sm text-[#5A655C]">
            Pantau ringkasan penjualan, kelola produk Anda, dan proses pesanan
            pembeli secara langsung.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              loadSellerProducts();
              loadSellerMessages();
              refreshUserData();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-[#D4CEC2] text-xs font-semibold text-[#1D241E] hover:bg-[#EFEAE0]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Muat Ulang</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('buyer-dashboard')}
            className="px-4 py-2.5 rounded-full bg-white border border-[#D4CEC2] text-xs font-semibold text-[#1D241E]"
          >
            Beralih ke Dashboard Pembeli
          </button>
          <button
            type="button"
            onClick={() => onNavigate('sell')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#4F6F52] text-white text-xs font-semibold hover:bg-[#3D5740]"
          >
            <Plus className="w-4 h-4" />
            <span>Jual Barang Baru</span>
          </button>
        </div>
      </div>

      {/* A. Status Toko & Ringkasan Penjualan */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => {
            setTab('pesanan');
            setOrderStatusFilter('perlu-dikirim');
          }}
          className="p-4 rounded-2xl bg-white border border-[#E5E0D5] hover:border-[#4F6F52] text-left transition-colors"
        >
          <p className="text-xs text-[#5A655C]">Perlu Dikirim</p>
          <p className="mt-1 font-mono tabular-nums font-bold text-2xl text-[#4F6F52]">
            {needToShipOrders.length}
          </p>
          <p className="text-[11px] text-[#5A655C] mt-0.5">
            {needProcessOrders.length} perlu diproses · {processedOrders.length} siap kirim
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('pesanan');
            setOrderStatusFilter('dikirim');
          }}
          className="p-4 rounded-2xl bg-white border border-[#E5E0D5] hover:border-[#4F6F52] text-left transition-colors"
        >
          <p className="text-xs text-[#5A655C]">Sedang Dikirim</p>
          <p className="mt-1 font-mono tabular-nums font-bold text-2xl text-[#1D241E]">
            {shippedOrders.length}
          </p>
          <p className="text-[11px] text-[#5A655C] mt-0.5">
            Dalam pengiriman ke pembeli
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('pesanan');
            setOrderStatusFilter('selesai');
          }}
          className="p-4 rounded-2xl bg-white border border-[#E5E0D5] hover:border-[#4F6F52] text-left transition-colors"
        >
          <p className="text-xs text-[#5A655C]">Transaksi Selesai</p>
          <p className="mt-1 font-mono tabular-nums font-bold text-2xl text-[#1D241E]">
            {completedSellerOrders.length}
          </p>
          <p className="text-[11px] text-[#5A655C] mt-0.5">
            Total: {formatRupiah(totalSales)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab('ulasan')}
          className="p-4 rounded-2xl bg-white border border-[#E5E0D5] hover:border-[#4F6F52] text-left transition-colors"
        >
          <p className="text-xs text-[#5A655C]">Ulasan Pembeli</p>
          <p className="mt-1 font-mono tabular-nums font-bold text-2xl text-amber-600 flex items-center gap-1.5">
            <span>{reviewedOrders.length}</span>
            {reviewedOrders.length > 0 && (
              <span className="text-sm font-semibold text-[#1D241E]">
                (★ {averageRating})
              </span>
            )}
          </p>
          <p className="text-[11px] text-[#5A655C] mt-0.5">
            Produk aktif: {activeCount} · Terjual: {soldCount}
          </p>
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-[#E3EBE3] text-xs font-medium text-[#1D241E]">
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E5E0D5] pb-3">
        <button
          type="button"
          onClick={() => setTab('produk')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold ${
            tab === 'produk'
              ? 'bg-[#4F6F52] text-white'
              : 'bg-white border border-[#E5E0D5] text-[#5A655C]'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Manajemen Produk ({myProducts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('pesanan');
            refreshUserData();
          }}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold ${
            tab === 'pesanan'
              ? 'bg-[#4F6F52] text-white'
              : 'bg-white border border-[#E5E0D5] text-[#5A655C]'
          }`}
        >
          <Truck className="w-4 h-4" />
          <span>Pesanan Masuk ({sellerOrders.length})</span>
          {needToShipOrders.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
              {needToShipOrders.length} perlu dikirim
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('pesan');
            loadSellerMessages();
          }}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold ${
            tab === 'pesan'
              ? 'bg-[#4F6F52] text-white'
              : 'bg-white border border-[#E5E0D5] text-[#5A655C]'
          }`}
        >
          <MessageCircle className="w-4 h-4" />
          <span>Pesan Pembeli ({conversations.length})</span>
          {unreadMessageCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
              {unreadMessageCount} baru
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('ulasan');
            refreshUserData();
          }}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold ${
            tab === 'ulasan'
              ? 'bg-[#4F6F52] text-white'
              : 'bg-white border border-[#E5E0D5] text-[#5A655C]'
          }`}
        >
          <Star className="w-4 h-4" />
          <span>Ulasan Pembeli ({reviewedOrders.length})</span>
        </button>
      </div>

      {/* B. Manajemen Produk */}
      {tab === 'produk' && (
        <div className="space-y-4">
          {editingProduct && (
            <form
              onSubmit={handleSaveEdit}
              className="p-6 rounded-3xl bg-[#F3F6F3] border border-[#C8D7C9] space-y-4"
            >
              <h2 className="font-display font-bold text-base text-[#1D241E]">
                Edit Produk: {editingProduct.name}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Nama Produk
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D4CEC2] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Harga Jual (Rp) — Rekomendasi:{' '}
                    {formatRupiah(editingProduct.priceMin)}–
                    {formatRupiah(editingProduct.priceMax)}
                  </label>
                  <input
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D4CEC2] bg-white text-sm font-mono tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Deskripsi
                </label>
                <textarea
                  rows={2}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D4CEC2] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">
                  Ubah Ilustrasi Produk
                </label>
                <div className="flex flex-wrap gap-2">
                  {ILLUSTRATION_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setEditPreset(p.id)}
                      className={`px-3 py-1.5 rounded-full text-xs border ${
                        editPreset === p.id
                          ? 'bg-[#4F6F52] text-white border-[#4F6F52]'
                          : 'bg-white border-[#D4CEC2]'
                      }`}
                    >
                      {p.label.replace('Ilustrasi ', '')}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-full bg-[#4F6F52] text-white text-xs font-semibold"
                >
                  Simpan Perubahan
                </button>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-5 py-2.5 rounded-full bg-white border border-[#D4CEC2] text-xs font-semibold"
                >
                  Batal
                </button>
              </div>
            </form>
          )}

          {loadingProducts ? (
            <div className="h-40 rounded-2xl bg-[#EFEAE0] animate-pulse" />
          ) : myProducts.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white border border-[#E5E0D5] text-center space-y-3">
              <p className="font-display font-semibold text-lg text-[#1D241E]">
                Anda belum mempublikasikan produk preloved
              </p>
              <button
                type="button"
                onClick={() => onNavigate('sell')}
                className="px-5 py-2.5 rounded-full bg-[#4F6F52] text-white text-xs font-semibold"
              >
                Unggah Produk Pertama Anda
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {myProducts.map((p) => {
                const matchingOrder = sellerOrders.find((o) => o.productId === p.id);
                return (
                  <div
                    key={p.id}
                    className="p-5 rounded-2xl bg-white border border-[#E5E0D5] flex flex-col md:flex-row gap-5 items-start md:items-center justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="relative w-24 aspect-[4/3] rounded-xl overflow-hidden bg-[#EFEAE0] shrink-0">
                        <ProductArtwork
                          src={p.photos?.[0]}
                          alt={p.name}
                          category={p.category}
                          className={`w-full h-full object-cover ${
                            p.status === 'sold' ? 'grayscale-[35%] brightness-90' : ''
                          }`}
                        />
                        {p.status === 'sold' && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <span className="px-2 py-0.5 rounded border border-white bg-red-700/90 text-white font-display font-bold text-[9px] tracking-widest uppercase -rotate-6">
                              SOLD OUT
                            </span>
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-[#5A655C]">
                          {p.category} · {p.subCategory} · Kondisi{' '}
                          {p.conditionScore}/100 ({p.conditionGrade})
                        </p>
                        <h3 className="font-display font-semibold text-base text-[#1D241E]">
                          {p.name}
                        </h3>
                        <p className="text-xs text-[#5A655C] mt-0.5">
                          Harga Jual:{' '}
                          <span className="font-mono tabular-nums font-bold text-[#1D241E]">
                            {formatRupiah(p.sellingPrice)}
                          </span>{' '}
                          (Rekomendasi: {formatRupiah(p.priceMin)}–
                          {formatRupiah(p.priceMax)}) · Status:{' '}
                          <span
                            className={`font-semibold ${
                              p.status === 'sold' ? 'text-red-700' : 'text-[#4F6F52]'
                            }`}
                          >
                            {p.status === 'sold' ? 'SOLD OUT (Terjual)' : p.status}
                          </span>
                        </p>
                        {matchingOrder && (
                          <p className="mt-1 text-xs text-[#4F6F52] font-medium">
                            Pesanan {matchingOrder.orderNumber}: {matchingOrder.orderStatus}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {p.status === 'sold' && matchingOrder && (
                        <button
                          type="button"
                          onClick={() => {
                            setTab('pesanan');
                            if (matchingOrder.orderStatus === 'Selesai') {
                              setOrderStatusFilter('selesai');
                            } else if (
                              ['Dikirim', 'Dalam Perjalanan'].includes(
                                matchingOrder.orderStatus,
                              )
                            ) {
                              setOrderStatusFilter('dikirim');
                            } else {
                              setOrderStatusFilter('perlu-dikirim');
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#4F6F52] text-white text-xs font-semibold hover:bg-[#3D5740]"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Kelola Pengiriman</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-[#D4CEC2] text-xs font-medium hover:bg-[#EFEAE0]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      {p.status !== 'sold' && (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(p)}
                          className="px-3.5 py-2 rounded-full border border-[#D4CEC2] text-xs font-medium hover:bg-[#EFEAE0]"
                        >
                          {p.status === 'published' ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* C. Manajemen Pesanan (Alur Status Pengiriman) */}
      {tab === 'pesanan' && (
        <div className="space-y-4">
          {/* Primary Status Tabs (Belum Bayar / Perlu Dikirim / Dikirim / Selesai) */}
          <div className="p-4 rounded-2xl bg-white border border-[#E5E0D5] space-y-3">
            <div className="flex flex-wrap items-center gap-2 border-b border-[#F0ECE2] pb-3">
              {[
                { id: 'belum-bayar', label: `Belum Bayar (${unpaidOrders.length})` },
                { id: 'perlu-dikirim', label: `Perlu Dikirim (${needToShipOrders.length})` },
                { id: 'dikirim', label: `Dikirim (${shippedOrders.length})` },
                { id: 'selesai', label: `Selesai (${completedSellerOrders.length})` },
                { id: 'semua', label: `Semua (${sellerOrders.length})` },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setOrderStatusFilter(st.id as any)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                    orderStatusFilter === st.id
                      ? 'bg-[#4F6F52] text-white'
                      : 'bg-[#FAF8F3] border border-[#E5E0D5] text-[#5A655C] hover:text-[#1D241E]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Sub-filter bar under Perlu Dikirim + Urutkan + Jasa Kirim */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {orderStatusFilter === 'perlu-dikirim' ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'semua', label: `Semua (${needToShipOrders.length})` },
                    { id: 'perlu-diproses', label: `Perlu Diproses (${needProcessOrders.length})` },
                    { id: 'telah-diproses', label: `Telah Diproses (${processedOrders.length})` },
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setNeedShipSubTab(sub.id as any)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                        needShipSubTab === sub.id
                          ? 'bg-[#E3EBE3] text-[#1D241E] font-semibold border border-[#4F6F52]/40'
                          : 'bg-[#FAF8F3] text-[#5A655C] hover:text-[#1D241E]'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-[#5A655C]">
                  Menampilkan {displayedOrders.length} pesanan pada status ini
                </span>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={orderSort}
                  onChange={(e) => setOrderSort(e.target.value as any)}
                  aria-label="Urutkan pesanan masuk"
                  className="px-3 py-1.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs text-[#1D241E]"
                >
                  <option value="terbaru">Urutkan: Terbaru</option>
                  <option value="terlama">Urutkan: Terlama</option>
                </select>
                <select
                  value={shippingServiceFilter}
                  onChange={(e) => setShippingServiceFilter(e.target.value)}
                  aria-label="Filter jasa kirim"
                  className="px-3 py-1.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs text-[#1D241E]"
                >
                  <option value="Semua">Jasa Kirim: Semua</option>
                  <option value="Ekonomis">Ekonomis</option>
                  <option value="Reguler">Reguler</option>
                  <option value="Kilat">Kilat</option>
                </select>
              </div>
            </div>
          </div>

          {displayedOrders.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white border border-[#E5E0D5] text-center space-y-2">
              <Package className="w-8 h-8 text-[#5A655C]/60 mx-auto" />
              <p className="font-display font-semibold text-base text-[#1D241E]">
                Belum ada pesanan pada kategori ini
              </p>
              <p className="text-xs text-[#5A655C]">
                Ketika ada pembeli yang membeli produk Anda, pesanan akan muncul di tab Perlu Dikirim untuk diproses dan dikirim.
              </p>
            </div>
          ) : (
            displayedOrders.map((order) => {
              const isNeedProcess = order.orderStatus === 'Menunggu Konfirmasi';
              const isReadyToShip = ['Dikonfirmasi', 'Sedang Diproses', 'Sedang Dikemas'].includes(
                order.orderStatus,
              );
              const isShipped = order.orderStatus === 'Dikirim';
              const isInTransit = order.orderStatus === 'Dalam Perjalanan';
              const isCompleted = order.orderStatus === 'Selesai';

              return (
                <div
                  key={order.id}
                  className="p-6 rounded-2xl bg-white border border-[#E5E0D5] space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-3 border-b border-[#F0ECE2]">
                    <div className="flex items-start gap-3.5">
                      <div className="relative w-16 aspect-[4/3] rounded-xl overflow-hidden bg-[#EFEAE0] shrink-0">
                        <ProductArtwork
                          src={order.productSnapshot.photo}
                          alt={order.productSnapshot.name}
                          category={order.productSnapshot.category}
                          className="w-full h-full object-cover grayscale-[20%]"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-red-700/90 text-white text-[8px] font-bold text-center py-0.5 tracking-wider uppercase">
                          SOLD OUT
                        </span>
                      </div>
                      <div>
                        <p className="font-mono tabular-nums text-xs font-bold text-[#4F6F52]">
                          {order.orderNumber}
                        </p>
                        <h3 className="font-display font-semibold text-base text-[#1D241E]">
                          {order.productSnapshot.name}
                        </h3>
                        <p className="text-xs text-[#5A655C]">
                          Pembeli: {order.buyerName} · Penerima: {order.recipientName}{' '}
                          ({order.recipientPhone})
                        </p>
                      </div>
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

                  <div className="text-xs text-[#5A655C] grid grid-cols-1 md:grid-cols-2 gap-3">
                    <p>
                      <span className="font-semibold text-[#1D241E]">Alamat Tujuan:</span>{' '}
                      {order.fullAddress}, {order.district}, {order.city},{' '}
                      {order.province} {order.postalCode}
                    </p>
                    <p>
                      <span className="font-semibold text-[#1D241E]">Jasa Kirim:</span>{' '}
                      {order.shippingService} ({order.shippingEta}) · Resi:{' '}
                      <span className="font-mono font-semibold text-[#1D241E]">
                        {order.shipping?.trackingNumber || 'Belum diinput'}
                      </span>
                    </p>
                  </div>

                  {/* Lanjutan Pengiriman Produk */}
                  {!isCompleted ? (
                    <div className="pt-3 border-t border-[#F0ECE2] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#1D241E]">
                          {isNeedProcess
                            ? 'Langkah Berikutnya: Konfirmasi & Kemas Produk'
                            : isReadyToShip
                              ? 'Langkah Berikutnya: Input Nomor Resi & Kirim Produk'
                              : isShipped
                                ? 'Langkah Berikutnya: Update Pengiriman Dalam Perjalanan'
                                : 'Paket dalam perjalanan — Menunggu konfirmasi penerimaan dari pembeli'}
                        </p>
                        {(isNeedProcess || isReadyToShip) && (
                          <button
                            type="button"
                            onClick={() =>
                              setResiInputs((prev) => ({
                                ...prev,
                                [order.id]: `RW-RESI-${String(order.id).padStart(4, '0')}-${Math.floor(100 + Math.random() * 900)}`,
                              }))
                            }
                            className="text-[11px] font-semibold text-[#4F6F52] hover:underline"
                          >
                            Buat Nomor Resi Simulasi
                          </button>
                        )}
                      </div>

                      {(isNeedProcess || isReadyToShip) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Nama kurir (mis. JNE Reguler / SiCepat)"
                            value={
                              courierInputs[order.id] ??
                              (order.shipping?.courierName !== 'Belum ditentukan'
                                ? order.shipping?.courierName || ''
                                : '')
                            }
                            onChange={(e) =>
                              setCourierInputs((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            className="px-3.5 py-2 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs"
                          />
                          <input
                            type="text"
                            placeholder="Nomor resi pengiriman"
                            value={
                              resiInputs[order.id] ??
                              order.shipping?.trackingNumber ??
                              ''
                            }
                            onChange={(e) =>
                              setResiInputs((prev) => ({
                                ...prev,
                                [order.id]: e.target.value,
                              }))
                            }
                            className="px-3.5 py-2 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs font-mono"
                          />
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {isNeedProcess && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateOrderStatus(order, 'Dikonfirmasi')
                            }
                            className="px-4 py-2 rounded-full bg-[#EFEAE0] text-xs font-semibold hover:bg-[#E5E0D5]"
                          >
                            Konfirmasi Pesanan
                          </button>
                        )}
                        {(isNeedProcess || order.orderStatus === 'Dikonfirmasi') && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateOrderStatus(order, 'Sedang Diproses')
                            }
                            className="px-4 py-2 rounded-full bg-[#EFEAE0] text-xs font-semibold hover:bg-[#E5E0D5]"
                          >
                            Proses Pesanan
                          </button>
                        )}
                        {(isNeedProcess ||
                          order.orderStatus === 'Dikonfirmasi' ||
                          order.orderStatus === 'Sedang Diproses') && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateOrderStatus(order, 'Sedang Dikemas')
                            }
                            className="px-4 py-2 rounded-full bg-[#EFEAE0] text-xs font-semibold hover:bg-[#E5E0D5]"
                          >
                            Sedang Dikemas
                          </button>
                        )}
                        {(isNeedProcess || isReadyToShip) && (
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(order, 'Dikirim')}
                            className="px-5 py-2 rounded-full bg-[#4F6F52] text-white text-xs font-semibold hover:bg-[#3D5740]"
                          >
                            Tandai Dikirim + Simpan Resi
                          </button>
                        )}
                        {isShipped && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateOrderStatus(order, 'Dalam Perjalanan')
                            }
                            className="px-5 py-2 rounded-full bg-[#4F6F52] text-white text-xs font-semibold hover:bg-[#3D5740]"
                          >
                            Update: Dalam Perjalanan
                          </button>
                        )}
                        {isInTransit && (
                          <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F3F6F3] text-[#4F6F52] text-xs font-semibold">
                            <Truck className="w-3.5 h-3.5" />
                            <span>Sedang Dikirim — Menunggu Konfirmasi Pembeli</span>
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-[#F0ECE2] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#4F6F52]">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Transaksi Selesai & Barang Diterima Pembeli</span>
                        </span>
                        {order.transaction?.buyerRating && (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                            <Star className="w-4 h-4 fill-current" />
                            <span>{order.transaction.buyerRating}/5</span>
                          </span>
                        )}
                      </div>
                      {order.transaction?.buyerRating && (
                        <div className="p-3 rounded-xl bg-[#FAF8F3] border border-[#EFEAE0] text-xs text-[#1D241E]">
                          <p className="font-semibold mb-0.5">
                            Ulasan dari {order.buyerName}:
                          </p>
                          <p className="text-[#5A655C]">
                            {order.transaction.buyerReview
                              ? `"${order.transaction.buyerReview}"`
                              : 'Pembeli memberikan rating tanpa komentar tambahan.'}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* D. Pesan Masuk Pembeli */}
      {tab === 'pesan' && (
        <div className="space-y-4">
          {loadingMessages ? (
            <div className="h-40 rounded-2xl bg-[#EFEAE0] animate-pulse" />
          ) : conversations.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white border border-[#E5E0D5] text-center space-y-2">
              <p className="font-display font-semibold text-base text-[#1D241E]">
                Belum ada pesan masuk dari calon pembeli
              </p>
              <p className="text-xs text-[#5A655C]">
                Ketika pembeli menghubungi Anda lewat tombol Hubungi Penjual pada produk Anda, pesannya akan muncul di sini.
              </p>
            </div>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.key}
                className="p-6 rounded-2xl bg-white border border-[#E5E0D5] space-y-4"
              >
                <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#F0ECE2]">
                  <div className="flex items-center gap-3">
                    <div className="w-14 aspect-[4/3] rounded-xl overflow-hidden bg-[#EFEAE0] shrink-0">
                      <ProductArtwork
                        src={conv.productPhoto}
                        alt={conv.productName}
                        category="Pakaian"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <p className="text-xs text-[#5A655C]">
                        Dari:{' '}
                        <span className="font-semibold text-[#1D241E]">
                          {conv.buyerName}
                        </span>
                      </p>
                      <h3 className="font-display font-semibold text-sm text-[#1D241E]">
                        {conv.productName}
                      </h3>
                      <p className="text-xs font-mono text-[#4F6F52]">
                        {formatRupiah(conv.productPrice)}
                      </p>
                    </div>
                  </div>
                  {conv.unreadCount > 0 && (
                    <span className="px-3 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-semibold">
                      {conv.unreadCount} pesan belum dibalas
                    </span>
                  )}
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {conv.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-2xl text-xs leading-relaxed ${
                        m.senderRole === 'seller'
                          ? 'bg-[#4F6F52] text-white ml-10'
                          : 'bg-[#FAF8F3] border border-[#E5E0D5] text-[#1D241E] mr-10'
                      }`}
                    >
                      <p className="text-[10px] opacity-80 font-medium mb-0.5">
                        {m.senderRole === 'seller' ? 'Anda (Penjual)' : m.buyerName}
                      </p>
                      <p>{m.message}</p>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendReply(conv.key, conv.productId, conv.buyerUid);
                  }}
                  className="flex gap-2 pt-2 border-t border-[#F0ECE2]"
                >
                  <input
                    type="text"
                    value={replyInputs[conv.key] || ''}
                    onChange={(e) =>
                      setReplyInputs((prev) => ({
                        ...prev,
                        [conv.key]: e.target.value,
                      }))
                    }
                    placeholder={`Balas pesan ${conv.buyerName}...`}
                    aria-label={`Balas pesan ${conv.buyerName}`}
                    className="flex-1 px-4 py-2.5 rounded-full border border-[#D4CEC2] bg-[#FAF8F3] text-xs text-[#1D241E] focus:outline-none focus:border-[#4F6F52]"
                  />
                  <button
                    type="submit"
                    disabled={
                      sendingReplyKey === conv.key ||
                      !(replyInputs[conv.key] || '').trim()
                    }
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#4F6F52] text-white text-xs font-semibold hover:bg-[#3D5740] disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Kirim Balasan</span>
                  </button>
                </form>
              </div>
            ))
          )}
        </div>
      )}

      {/* E. Ulasan & Rating Pembeli */}
      {tab === 'ulasan' && (
        <div className="space-y-5">
          <div className="p-6 rounded-3xl bg-white border border-[#E5E0D5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-lg text-[#1D241E]">
                Penilaian & Komentar Pembeli
              </h2>
              <p className="text-xs text-[#5A655C] mt-0.5">
                Semua rating bintang dan ulasan yang dikirim pembeli setelah pesanan diterima tampil otomatis di sini.
              </p>
            </div>
            <div className="flex items-center gap-3 bg-[#FAF8F3] px-5 py-3 rounded-2xl border border-[#E5E0D5]">
              <Star className="w-7 h-7 text-amber-500 fill-current shrink-0" />
              <div>
                <p className="font-mono tabular-nums font-bold text-xl text-[#1D241E]">
                  {reviewedOrders.length > 0 ? `${averageRating} / 5.0` : 'Belum ada rating'}
                </p>
                <p className="text-[11px] text-[#5A655C]">
                  Dari {reviewedOrders.length} ulasan pembeli
                </p>
              </div>
            </div>
          </div>

          {reviewedOrders.length === 0 ? (
            <div className="p-10 rounded-3xl bg-white border border-[#E5E0D5] text-center space-y-2">
              <Star className="w-8 h-8 text-amber-400 mx-auto" />
              <p className="font-display font-semibold text-base text-[#1D241E]">
                Belum ada ulasan pembeli
              </p>
              <p className="text-xs text-[#5A655C]">
                Saat pembeli menekan Pesanan Diterima dan memberikan bintang serta komentar, ulasan akan masuk ke sini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {reviewedOrders.map((order) => {
                const rating = order.transaction?.buyerRating || 0;
                const reviewText = order.transaction?.buyerReview || '';
                return (
                  <div
                    key={order.id}
                    className="p-6 rounded-2xl bg-white border border-[#E5E0D5] space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-14 aspect-[4/3] rounded-xl overflow-hidden bg-[#EFEAE0] shrink-0">
                          <ProductArtwork
                            src={order.productSnapshot.photo}
                            alt={order.productSnapshot.name}
                            category={order.productSnapshot.category}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="text-xs text-[#5A655C]">
                            Pembeli:{' '}
                            <span className="font-semibold text-[#1D241E]">
                              {order.buyerName}
                            </span>{' '}
                            · {order.orderNumber}
                          </p>
                          <h3 className="font-display font-semibold text-sm text-[#1D241E]">
                            {order.productSnapshot.name}
                          </h3>
                        </div>
                      </div>

                      <div className="flex items-center gap-1" aria-label={`Rating ${rating} dari 5 bintang`}>
                        {[1, 2, 3, 4, 5].map((starIdx) => (
                          <Star
                            key={starIdx}
                            className={`w-4 h-4 ${
                              starIdx <= rating
                                ? 'text-amber-500 fill-current'
                                : 'text-[#D4CEC2]'
                            }`}
                          />
                        ))}
                        <span className="ml-1.5 font-mono text-xs font-bold text-[#1D241E]">
                          {rating}/5
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#EFEAE0] text-xs text-[#1D241E]">
                      {reviewText
                        ? `"${reviewText}"`
                        : 'Pembeli memberikan rating bintang tanpa komentar tambahan.'}
                    </div>

                    {order.transaction?.completedAt && (
                      <p className="text-[11px] text-[#5A655C]">
                        Selesai pada{' '}
                        {new Date(order.transaction.completedAt).toLocaleDateString(
                          'id-ID',
                          {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          },
                        )}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
