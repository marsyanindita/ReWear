import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  MessageCircle,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
} from 'lucide-react';
import { ProductArtwork } from '../components/ProductArtwork';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { AppPage, ProductMessageRecord, ProductRecord } from '../types';
import { formatRupiah } from '../utils/pricing';

interface ProductDetailPageProps {
  productId: number;
  onBack: () => void;
  onNavigate: (page: AppPage) => void;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

const GUEST_BUYER_UID_KEY = 'rewear_guest_buyer_uid_v1';

function getOrCreateGuestBuyerUid(): string {
  if (typeof window === 'undefined') return 'guest_buyer';
  try {
    const existing = window.localStorage.getItem(GUEST_BUYER_UID_KEY);
    if (existing) return existing;
    const created = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    window.localStorage.setItem(GUEST_BUYER_UID_KEY, created);
    return created;
  } catch {
    return `guest_${Date.now()}`;
  }
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  productId,
  onBack,
  onNavigate,
}) => {
  const { firebaseUser, userProfile, apiFetch } = useAuth();
  const { products, favoriteIds, toggleFavorite, addToCart } = useStore();
  const [product, setProduct] = useState<ProductRecord | null>(
    () => products.find((p) => p.id === productId) || null,
  );
  const [loading, setLoading] = useState(!product);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Hubungi Penjual: Direct Seller Chat + Interactive AI Assistant
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTab, setChatTab] = useState<'seller' | 'assistant'>('seller');

  // Direct Seller Chat State
  const [guestUid] = useState<string>(() => getOrCreateGuestBuyerUid());
  const [guestName, setGuestName] = useState<string>('Calon Pembeli');
  const [sellerMessages, setSellerMessages] = useState<ProductMessageRecord[]>([]);
  const [sellerInput, setSellerInput] = useState('');
  const [sellerSending, setSellerSending] = useState(false);
  const [sellerNotice, setSellerNotice] = useState<string | null>(null);

  // Fast Interactive AI Assistant State
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const loadSellerMessages = useCallback(async () => {
    try {
      const url = firebaseUser
        ? `/api/products/${productId}/messages`
        : `/api/products/${productId}/messages?buyerUid=${encodeURIComponent(guestUid)}`;
      const res = firebaseUser ? await apiFetch(url) : await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setSellerMessages(data.messages || []);
      }
    } catch {
      // ignore initial message fetch failure
    }
  }, [productId, firebaseUser, guestUid, apiFetch]);

  useEffect(() => {
    let mounted = true;
    const loadLatest = async () => {
      try {
        const res = await fetch(`/api/products/${productId}`);
        if (res.ok && mounted) {
          const data = await res.json();
          setProduct(data.product);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadLatest();
    loadSellerMessages();
    return () => {
      mounted = false;
    };
  }, [productId, loadSellerMessages]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-96 rounded-3xl bg-[#EFEAE0] animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display font-bold text-2xl text-[#1D241E]">
          Produk tidak ditemukan
        </h1>
        <button
          type="button"
          onClick={onBack}
          className="mt-5 px-6 py-3 rounded-full bg-[#4F6F52] text-white text-sm font-semibold"
        >
          Kembali ke Katalog
        </button>
      </div>
    );
  }

  const isFavorited = favoriteIds.includes(product.id);
  const isSold = product.status !== 'published' || product.stock <= 0;
  const photos = product.photos?.length ? product.photos : [''];
  const activePhoto = photos[activeImageIdx] || photos[0];

  const handleAddToCart = async () => {
    const res = await addToCart(product);
    setFeedback(res.message);
  };

  const handleBuyNow = async () => {
    const res = await addToCart(product);
    if (res.ok) {
      onNavigate('checkout');
    } else {
      setFeedback(res.message);
    }
  };

  const handleSendSellerMessage = async (
    e?: React.FormEvent,
    overrideText?: string,
  ) => {
    if (e) e.preventDefault();
    const text = (overrideText ?? sellerInput).trim();
    if (!text || sellerSending) return;

    setSellerSending(true);
    setSellerNotice(null);
    if (!overrideText) setSellerInput('');

    try {
      const payload = {
        message: text,
        buyerUid: firebaseUser?.uid || guestUid,
        buyerName:
          userProfile?.name ||
          firebaseUser?.displayName ||
          guestName.trim() ||
          'Calon Pembeli',
      };
      const res = firebaseUser
        ? await apiFetch(`/api/products/${product.id}/messages`, {
            method: 'POST',
            body: JSON.stringify(payload),
          })
        : await fetch(`/api/products/${product.id}/messages`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });

      const data = await res.json();
      if (!res.ok) {
        setSellerNotice(data.error || 'Gagal mengirim pesan ke penjual.');
        return;
      }

      if (data.message) {
        setSellerMessages((prev) => [...prev, data.message]);
      } else {
        await loadSellerMessages();
      }
      setSellerNotice(
        `Pesan terkirim langsung ke Dashboard Penjual (${product.sellerName}).`,
      );
    } catch {
      setSellerNotice('Terjadi kendala jaringan saat menghubungi penjual.');
    } finally {
      setSellerSending(false);
    }
  };

  const handleSendChat = async (
    e?: React.FormEvent,
    overrideQuestion?: string,
  ) => {
    if (e) e.preventDefault();
    const q = (overrideQuestion ?? chatInput).trim();
    if (!q || chatLoading) return;

    const nextHistory = [...chatMessages, { role: 'user' as const, text: q }];
    setChatMessages(nextHistory);
    if (!overrideQuestion) setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          question: q,
          history: chatMessages,
        }),
      });
      const data = await res.json();
      setChatMessages([
        ...nextHistory,
        {
          role: 'assistant',
          text:
            data.reply ||
            data.error ||
            'Maaf, asisten belum dapat membalas saat ini.',
        },
      ]);
    } catch {
      setChatMessages([
        ...nextHistory,
        {
          role: 'assistant',
          text: 'Terjadi gangguan koneksi saat menghubungi asisten produk.',
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference - (product.conditionScore / 100) * circumference;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#5A655C] hover:text-[#1D241E]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Kembali ke Katalog</span>
      </button>

      {/* Main Split PDP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Gallery Left */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-[4/3] w-full rounded-3xl overflow-hidden bg-[#EFEAE0] border border-[#E5E0D5]">
            <ProductArtwork
              src={activePhoto}
              alt={product.name}
              category={product.category}
              preset={product.illustrationPreset}
              className={`w-full h-full object-cover ${
                isSold ? 'grayscale-[35%] brightness-90' : ''
              }`}
            />
            {isSold && (
              <div
                aria-label="Status produk: Sold Out"
                className="absolute inset-0 bg-black/40 flex items-center justify-center pointer-events-none"
              >
                <span className="px-6 py-2.5 rounded-xl border-2 border-white/95 bg-red-700/90 text-white font-display font-extrabold text-xl tracking-[0.22em] uppercase -rotate-6 shadow-xl">
                  SOLD OUT
                </span>
              </div>
            )}
          </div>

          {photos.length > 1 && (
            <div className="grid grid-cols-5 gap-3">
              {photos.map((photo, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[4/3] rounded-xl overflow-hidden border-2 transition-colors ${
                    idx === activeImageIdx
                      ? 'border-[#4F6F52]'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <ProductArtwork
                    src={photo}
                    alt={`${product.name} sisi ${idx + 1}`}
                    category={product.category}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {product.videoUrl && (
            <div className="p-4 rounded-2xl bg-white border border-[#E5E0D5]">
              <p className="text-xs font-semibold text-[#1D241E] mb-2">
                Video Produk dari Penjual
              </p>
              <video
                src={product.videoUrl}
                controls
                className="w-full rounded-xl max-h-64 bg-black"
              />
            </div>
          )}
        </div>

        {/* Purchase & Transparency Module Right */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#5A655C]">
              {product.brand} · {product.category} · {product.subCategory} ·{' '}
              <span className="text-[#4F6F52]">
                {product.isDemo
                  ? 'Produk Contoh Kurasi'
                  : 'Produk Unggahan Penjual'}
              </span>
            </p>
            <h1 className="mt-2 font-display font-bold text-3xl text-[#1D241E] text-balance">
              {product.name}
            </h1>
            <p className="mt-3 font-mono tabular-nums font-bold text-3xl text-[#1D241E]">
              {formatRupiah(product.sellingPrice)}
            </p>
            <p className="mt-1 text-xs text-[#5A655C]">
              Penjual: <span className="font-medium text-[#1D241E]">{product.sellerName}</span> · Stok:{' '}
              <span className="font-semibold text-[#4F6F52]">
                {isSold ? 'Terjual (0 unit)' : 'Tersedia (1 unit preloved)'}
              </span>
            </p>
          </div>

          {/* Specs Table */}
          <div className="p-5 rounded-2xl bg-white border border-[#E5E0D5] grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#5A655C]">Ukuran / Spesifikasi</p>
              <p className="font-medium text-[#1D241E]">
                {product.attributes?.size || 'Standar'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A655C]">Bahan / Material</p>
              <p className="font-medium text-[#1D241E]">
                {product.attributes?.material || 'Sesuai foto'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A655C]">Lama Penggunaan</p>
              <p className="font-medium text-[#1D241E]">{product.usageLabel}</p>
            </div>
            <div>
              <p className="text-xs text-[#5A655C]">Harga Beli Awal</p>
              <p className="font-mono tabular-nums font-medium text-[#1D241E]">
                {formatRupiah(product.initialPrice)}
              </p>
            </div>
            {product.attributes?.color && (
              <div>
                <p className="text-xs text-[#5A655C]">Warna</p>
                <p className="font-medium text-[#1D241E]">
                  {product.attributes.color}
                </p>
              </div>
            )}
            {product.attributes?.capacity && (
              <div>
                <p className="text-xs text-[#5A655C]">Kapasitas</p>
                <p className="font-medium text-[#1D241E]">
                  {product.attributes.capacity}
                </p>
              </div>
            )}
          </div>

          {/* Transparansi Harga ReWear */}
          <div className="p-5 rounded-2xl bg-[#F3F6F3] border border-[#C8D7C9] space-y-3">
            <div className="flex items-center gap-2 text-sm font-display font-semibold text-[#1D241E]">
              <ShieldCheck className="w-4 h-4 text-[#4F6F52]" />
              <span>Transparansi Harga ReWear</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <p className="text-[#5A655C]">Harga Penjual</p>
                <p className="font-mono tabular-nums font-semibold text-sm text-[#1D241E]">
                  {formatRupiah(product.sellingPrice)}
                </p>
              </div>
              <div>
                <p className="text-[#5A655C]">Rekomendasi Sistem</p>
                <p className="font-mono tabular-nums font-semibold text-sm text-[#4F6F52]">
                  {formatRupiah(product.priceMin)} – {formatRupiah(product.priceMax)}
                </p>
              </div>
              <div>
                <p className="text-[#5A655C]">Kategori Kondisi</p>
                <p className="font-semibold text-sm text-[#1D241E]">
                  {product.conditionGrade} ({product.conditionScore}/100)
                </p>
              </div>
            </div>
            <p className="text-xs text-[#5A655C] leading-relaxed">
              Rekomendasi harga merupakan estimasi berdasarkan informasi produk
              dan kondisi yang dianalisis. Hasil tersebut bukan jaminan harga
              pasar maupun kondisi aktual barang.
            </p>
          </div>

          {/* Description */}
          <div>
            <h2 className="font-display font-semibold text-sm text-[#1D241E]">
              Deskripsi Produk
            </h2>
            <p className="mt-1.5 text-sm text-[#5A655C] leading-relaxed">
              {product.description || 'Tidak ada catatan tambahan dari penjual.'}
            </p>
          </div>

          {feedback && (
            <div className="p-3.5 rounded-xl bg-[#E3EBE3] text-xs font-medium text-[#1D241E] flex items-center gap-2">
              <Check className="w-4 h-4 text-[#4F6F52]" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={isSold}
              className="px-6 py-3.5 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740] disabled:opacity-50 transition-colors"
            >
              {isSold ? 'Sudah Terjual' : 'Beli Sekarang'}
            </button>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isSold}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white border border-[#D4CEC2] text-[#1D241E] text-sm font-semibold hover:bg-[#EFEAE0] disabled:opacity-50 transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Tambahkan ke Keranjang</span>
            </button>
            <button
              type="button"
              onClick={() => toggleFavorite(product.id)}
              className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border text-sm font-medium transition-colors ${
                isFavorited
                  ? 'bg-[#E3EBE3] border-[#4F6F52] text-[#1D241E]'
                  : 'bg-white border-[#D4CEC2] text-[#5A655C] hover:text-[#1D241E]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorited ? 'fill-current text-[#4F6F52]' : ''}`} />
              <span>{isFavorited ? 'Tersimpan di Favorit' : 'Tambahkan ke Favorit'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setChatOpen(true);
                setChatTab('seller');
                document
                  .getElementById('seller-chat')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#EFEAE0] text-[#1D241E] text-sm font-medium hover:bg-[#E5E0D5] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Hubungi Penjual</span>
            </button>
          </div>
        </div>
      </div>

      {/* Condition Analysis Full Section + Interactive Seller Chat */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
        <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E0D5] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-xl text-[#1D241E]">
                Hasil Analisis Kondisi Barang
              </h2>
              <p className="mt-1 text-xs text-[#5A655C]">
                Mode evaluasi:{' '}
                <span className="font-medium text-[#1D241E]">
                  {product.analysisMode === 'ai_vision'
                    ? 'Analisis AI Vision Aktual'
                    : 'Simulasi Berbasis Aturan & Input Kondisi'}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative w-20 h-20 flex items-center justify-center">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    stroke="#EFEAE0"
                    strokeWidth="7"
                    fill="none"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    stroke="#4F6F52"
                    strokeWidth="7"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute font-mono tabular-nums font-bold text-base text-[#1D241E]">
                  {product.conditionScore}
                </span>
              </div>
              <div>
                <p className="text-xs text-[#5A655C]">Kategori Kondisi</p>
                <p className="font-display font-bold text-lg text-[#4F6F52]">
                  {product.conditionGrade}
                </p>
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-[#5A655C] mb-1.5">
              <span>Skor Kelayakan Keseluruhan</span>
              <span className="font-mono tabular-nums font-semibold text-[#1D241E]">
                {product.conditionScore}/100
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#EFEAE0] overflow-hidden">
              <div
                className="h-full bg-[#4F6F52] rounded-full"
                style={{ width: `${product.conditionScore}%` }}
              />
            </div>
          </div>

          <p className="text-sm text-[#1D241E] bg-[#FAF8F3] p-4 rounded-xl border border-[#EFEAE0] leading-relaxed">
            &ldquo;{product.conditionNotes}&rdquo;
          </p>

          {product.conditionDetails?.length > 0 && (
            <div className="divide-y divide-[#F0ECE2]">
              {product.conditionDetails.map((item, idx) => (
                <div
                  key={idx}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <p className="font-medium text-[#1D241E]">{item.aspect}</p>
                    <p className="text-xs text-[#5A655C]">{item.note}</p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-xs font-semibold text-[#4F6F52]">
                      {item.severity}
                    </span>
                    <span className="ml-2 font-mono tabular-nums text-xs text-[#5A655C]">
                      ({item.score}/100)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Interactive Seller Chat & Fast Product Assistant */}
        <div
          id="seller-chat"
          className={`lg:col-span-5 p-6 rounded-3xl bg-white border border-[#E5E0D5] flex flex-col justify-between ${
            chatOpen ? 'ring-2 ring-[#4F6F52]/30' : ''
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F0ECE2]">
              <div>
                <h2 className="font-display font-bold text-lg text-[#1D241E]">
                  Hubungi Penjual
                </h2>
                <p className="text-xs text-[#5A655C]">
                  Penjual: <span className="font-semibold text-[#1D241E]">{product.sellerName}</span>
                </p>
              </div>
              <MessageCircle className="w-5 h-5 text-[#4F6F52] shrink-0" />
            </div>

            {/* Mode Switcher Tabs */}
            <div className="mt-3 grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#FAF8F3] border border-[#E5E0D5]">
              <button
                type="button"
                onClick={() => setChatTab('seller')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-semibold transition-colors ${
                  chatTab === 'seller'
                    ? 'bg-[#4F6F52] text-white'
                    : 'text-[#5A655C] hover:text-[#1D241E]'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Chat Penjual</span>
              </button>
              <button
                type="button"
                onClick={() => setChatTab('assistant')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-semibold transition-colors ${
                  chatTab === 'assistant'
                    ? 'bg-[#4F6F52] text-white'
                    : 'text-[#5A655C] hover:text-[#1D241E]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Asisten Interaktif</span>
              </button>
            </div>

            {chatTab === 'seller' ? (
              <div className="mt-4 space-y-3">
                {!firebaseUser && (
                  <div>
                    <label className="block text-[11px] font-medium text-[#5A655C] mb-1">
                      Nama Pengirim (ditampilkan ke penjual)
                    </label>
                    <input
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Calon Pembeli"
                      className="w-full px-3.5 py-1.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs text-[#1D241E]"
                    />
                  </div>
                )}

                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  <div className="p-3 rounded-2xl bg-[#F3F6F3] text-xs text-[#1D241E] leading-relaxed">
                    Kirim pesan langsung ke{' '}
                    <span className="font-semibold">{product.sellerName}</span>.
                    Pesan Anda akan masuk ke Dashboard Penjual dan balasannya tampil di sini.
                  </div>

                  {sellerMessages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-2xl text-xs leading-relaxed ${
                        m.senderRole === 'buyer'
                          ? 'bg-[#4F6F52] text-white ml-8'
                          : 'bg-[#FAF8F3] border border-[#E5E0D5] text-[#1D241E] mr-6'
                      }`}
                    >
                      <p className="text-[10px] opacity-80 mb-0.5 font-medium">
                        {m.senderRole === 'buyer'
                          ? m.buyerName
                          : `${product.sellerName} (Penjual)`}
                      </p>
                      <p>{m.message}</p>
                    </div>
                  ))}
                </div>

                {sellerNotice && (
                  <p className="text-[11px] font-medium text-[#4F6F52] bg-[#F3F6F3] px-3 py-2 rounded-xl">
                    {sellerNotice}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-4 space-y-3 max-h-72 overflow-y-auto pr-1">
                <div className="p-3.5 rounded-2xl bg-[#F3F6F3] text-xs text-[#1D241E] leading-relaxed">
                  Halo! Ada yang ingin ditanyakan tentang{' '}
                  <span className="font-semibold">{product.name}</span>? Jawaban
                  cepat berbasis data produk resmi di ReWear.
                </div>

                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#4F6F52] text-white ml-8'
                        : 'bg-[#FAF8F3] border border-[#E5E0D5] text-[#1D241E] mr-6'
                    }`}
                  >
                    {msg.text}
                  </div>
                ))}
                {chatLoading && (
                  <div className="p-3 rounded-2xl bg-[#FAF8F3] text-xs text-[#5A655C]">
                    Menjawab cepat dari data produk...
                  </div>
                )}
              </div>
            )}
          </div>

          {chatTab === 'seller' ? (
            <div className="mt-4 pt-3 border-t border-[#F0ECE2] space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Halo Kak, barang ini masih ada?',
                  'Boleh info detail minus atau kekurangannya?',
                  'Apakah harganya masih bisa nego?',
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSellerInput(q)}
                    className="px-3 py-1 rounded-full bg-[#FAF8F3] border border-[#E5E0D5] text-[11px] text-[#5A655C] hover:text-[#1D241E]"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form onSubmit={(e) => handleSendSellerMessage(e)} className="flex gap-2">
                <input
                  type="text"
                  value={sellerInput}
                  onChange={(e) => setSellerInput(e.target.value)}
                  placeholder={`Tulis pesan ke ${product.sellerName}...`}
                  aria-label="Pesan langsung untuk penjual"
                  className="flex-1 px-4 py-2.5 rounded-full border border-[#D4CEC2] bg-[#FAF8F3] text-xs text-[#1D241E] focus:outline-none focus:border-[#4F6F52]"
                />
                <button
                  type="submit"
                  disabled={sellerSending || !sellerInput.trim()}
                  aria-label="Kirim pesan ke penjual"
                  className="w-10 h-10 rounded-full bg-[#4F6F52] text-white flex items-center justify-center hover:bg-[#3D5740] disabled:opacity-50 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          ) : (
            <div className="mt-4 pt-3 border-t border-[#F0ECE2] space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Apakah stok masih tersedia?',
                  'Bagaimana detail kondisi dan minusnya?',
                  'Ukuran dan bahannya apa?',
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={chatLoading}
                    onClick={() => handleSendChat(undefined, q)}
                    className="px-3 py-1 rounded-full bg-[#FAF8F3] border border-[#E5E0D5] text-[11px] text-[#5A655C] hover:text-[#1D241E] disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form onSubmit={(e) => handleSendChat(e)} className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Tanyakan soal ukuran, bahan, stok, atau harga..."
                  aria-label="Pertanyaan untuk asisten produk"
                  className="flex-1 px-4 py-2.5 rounded-full border border-[#D4CEC2] bg-[#FAF8F3] text-xs text-[#1D241E] focus:outline-none focus:border-[#4F6F52]"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  aria-label="Kirim pertanyaan ke asisten"
                  className="w-10 h-10 rounded-full bg-[#4F6F52] text-white flex items-center justify-center hover:bg-[#3D5740] disabled:opacity-50 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
