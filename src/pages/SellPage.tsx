import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { ProductArtwork } from '../components/ProductArtwork';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { AppPage } from '../types';
import {
  CATEGORIES,
  CONDITION_SEVERITIES,
  ConditionSeverity,
  ILLUSTRATION_PRESETS,
  MainCategory,
  POPULAR_BRANDS,
  loadCustomBrands,
  saveCustomBrand,
} from '../utils/catalogConfig';
import {
  PriceRecommendationResult,
  computeConditionScore,
  formatRupiah,
} from '../utils/pricing';

interface SellPageProps {
  onNavigate: (page: AppPage) => void;
  onPublished: () => void;
}

interface UploadedMedia {
  id: string;
  name: string;
  type: 'image' | 'video';
  mimeType: string;
  dataUrl: string;
  base64Data: string;
}

async function compressImageFile(file: File): Promise<{
  dataUrl: string;
  base64Data: string;
  mimeType: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas gagal diinisialisasi.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve({
          dataUrl,
          base64Data: dataUrl.split(',')[1] || '',
          mimeType: 'image/jpeg',
        });
      };
      img.onerror = () => reject(new Error('File gambar tidak dapat dibaca.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

async function fetchPresetAsBase64(imageUrl: string): Promise<{
  mimeType: string;
  data: string;
} | null> {
  try {
    const res = await fetch(imageUrl);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const base64 = result.split(',')[1] || '';
        resolve(base64 ? { mimeType: blob.type || 'image/jpeg', data: base64 } : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export const SellPage: React.FC<SellPageProps> = ({
  onNavigate,
  onPublished,
}) => {
  const { firebaseUser, signInWithGoogle, apiFetch } = useAuth();
  const { refreshProducts } = useStore();

  const [step, setStep] = useState<'form' | 'analysis' | 'pricing' | 'published'>('form');

  // Step 1: Media + Dynamic Category Form
  const [mediaList, setMediaList] = useState<UploadedMedia[]>([]);
  const [illustrationPreset, setIllustrationPreset] = useState<string>('kemeja');
  const [category, setCategory] = useState<MainCategory>('Pakaian');
  const [subCategory, setSubCategory] = useState<string>(
    CATEGORIES.Pakaian.subCategories[1],
  );
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('Uniqlo');
  const [customBrands, setCustomBrands] = useState<string[]>(() => loadCustomBrands());
  const [customBrand, setCustomBrand] = useState('');
  const [initialPrice, setInitialPrice] = useState<string>('399000');
  const [usageMonths, setUsageMonths] = useState<string>('6');
  const [description, setDescription] = useState('');

  // Dynamic category attributes
  const [size, setSize] = useState('M');
  const [material, setMaterial] = useState('Katun');
  const [color, setColor] = useState('');
  const [capacity, setCapacity] = useState('Sedang (3L – 10L)');
  const [finishing, setFinishing] = useState('Jahit Tepi');

  // Step 2: Condition Analysis & Pre-Upload Validation State
  const [validatingUpload, setValidatingUpload] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [objectRejectedMessage, setObjectRejectedMessage] = useState<string | null>(
    null,
  );
  const [detectedObject, setDetectedObject] = useState<string>('');
  const [analysisMode, setAnalysisMode] = useState<'ai_vision' | 'rule_simulation'>(
    'rule_simulation',
  );
  const [aspectRatings, setAspectRatings] = useState<
    Array<{ aspect: string; severity: ConditionSeverity; note: string }>
  >([]);
  const [summaryNote, setSummaryNote] = useState('');

  // Step 3: Pricing & Publish State
  const [priceRec, setPriceRec] = useState<PriceRecommendationResult | null>(null);
  const [finalPrice, setFinalPrice] = useState<string>('');
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const categoryDef = CATEGORIES[category];
  const allBrands = useMemo(
    () => Array.from(new Set([...POPULAR_BRANDS, ...customBrands])),
    [customBrands],
  );

  const handleCategoryChange = (nextCat: MainCategory) => {
    setCategory(nextCat);
    const def = CATEGORIES[nextCat];
    setSubCategory(def.subCategories[0]);
    setSize(def.sizes[0]);
    setMaterial(def.materials[0]);
    if (nextCat === 'Sepatu') setIllustrationPreset('sepatu');
    else if (nextCat === 'Tas') setIllustrationPreset('tas');
    else if (nextCat === 'Hijab') setIllustrationPreset('hijab');
    else if (nextCat === 'Lainnya') setIllustrationPreset('editorial');
    else setIllustrationPreset('kemeja');
  };

  const validateImageBeforeUpload = async (
    payload: { mimeType: string; data: string },
    fileName: string,
  ): Promise<{ ok: boolean; detectedObject?: string; rejectionMessage?: string }> => {
    try {
      const res = await fetch('/api/ai/validate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: [payload],
          fileNames: [fileName],
          name: name.trim(),
          category,
        }),
      });
      if (!res.ok) {
        return { ok: true };
      }
      const data = await res.json();
      if (data.isValidFashionItem === false) {
        return {
          ok: false,
          detectedObject: data.detectedObject || 'Objek non-fashion',
          rejectionMessage:
            data.rejectionMessage ||
            'Pengunggahan dibatalkan: Barang tersebut bukan kategori barang yang dapat dijual di web ReWear',
        };
      }
      return { ok: true, detectedObject: data.detectedObject };
    } catch {
      return { ok: true };
    }
  };

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setObjectRejectedMessage(null);
    setDetectedObject('');
    setAnalysisError(null);

    const remainingSlots = Math.max(0, 10 - mediaList.length);
    const selected = files.slice(0, remainingSlots);
    const nextItems: UploadedMedia[] = [];

    setValidatingUpload(true);
    try {
      for (const file of selected) {
        if (file.type.startsWith('video/')) {
          const videoUrl = URL.createObjectURL(file);
          nextItems.push({
            id: `${Date.now()}-${Math.random()}`,
            name: file.name,
            type: 'video',
            mimeType: file.type,
            dataUrl: videoUrl,
            base64Data: '',
          });
        } else if (file.type.startsWith('image/')) {
          const compressed = await compressImageFile(file);
          const check = await validateImageBeforeUpload(
            { mimeType: compressed.mimeType, data: compressed.base64Data },
            file.name,
          );
          if (!check.ok) {
            setObjectRejectedMessage(
              check.rejectionMessage ||
                'Pengunggahan dibatalkan: Barang tersebut bukan kategori barang yang dapat dijual di web ReWear',
            );
            setDetectedObject(check.detectedObject || 'Objek non-fashion');
            continue;
          }
          nextItems.push({
            id: `${Date.now()}-${Math.random()}`,
            name: file.name,
            type: 'image',
            mimeType: compressed.mimeType,
            dataUrl: compressed.dataUrl,
            base64Data: compressed.base64Data,
          });
        }
      }

      if (nextItems.length > 0) {
        setMediaList((prev) => [...prev, ...nextItems]);
      }
    } finally {
      setValidatingUpload(false);
      e.target.value = '';
    }
  };

  const handleReplacePhoto = async (
    id: string,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setObjectRejectedMessage(null);
    setDetectedObject('');
    setValidatingUpload(true);
    try {
      const compressed = await compressImageFile(file);
      const check = await validateImageBeforeUpload(
        { mimeType: compressed.mimeType, data: compressed.base64Data },
        file.name,
      );
      if (!check.ok) {
        setObjectRejectedMessage(
          check.rejectionMessage ||
            'Pengunggahan dibatalkan: Barang tersebut bukan kategori barang yang dapat dijual di web ReWear',
        );
        setDetectedObject(check.detectedObject || 'Objek non-fashion');
        return;
      }
      setMediaList((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                name: file.name,
                type: 'image',
                mimeType: compressed.mimeType,
                dataUrl: compressed.dataUrl,
                base64Data: compressed.base64Data,
              }
            : m,
        ),
      );
    } finally {
      setValidatingUpload(false);
      e.target.value = '';
    }
  };

  const removeMedia = (id: string) => {
    setMediaList((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSaveCustomBrand = () => {
    const trimmed = customBrand.trim();
    if (!trimmed) return;
    const updated = saveCustomBrand(trimmed);
    setCustomBrands(updated);
    setBrand(trimmed);
    setCustomBrand('');
  };

  const effectiveBrand =
    brand === 'Merek Lainnya' && customBrand.trim()
      ? customBrand.trim()
      : brand;

  const currentEvaluation = useMemo(
    () => computeConditionScore(aspectRatings),
    [aspectRatings],
  );

  const runConditionAnalysis = async (
    requestedMode: 'ai' | 'simulation',
  ) => {
    setAnalysisError(null);
    setObjectRejectedMessage(null);
    setDetectedObject('');

    if (!name.trim() || !initialPrice || Number(initialPrice) < 10000) {
      setAnalysisError(
        'Mohon isi nama produk dan harga beli awal (minimal Rp10.000) terlebih dahulu.',
      );
      return;
    }

    setAnalyzing(true);
    try {
      let imagePayloads = mediaList
        .filter((m) => m.type === 'image' && m.base64Data)
        .map((m) => ({ mimeType: m.mimeType, data: m.base64Data }));

      if (requestedMode === 'ai' && imagePayloads.length === 0) {
        const presetObj = ILLUSTRATION_PRESETS.find(
          (p) => p.id === illustrationPreset,
        );
        if (presetObj) {
          const presetPayload = await fetchPresetAsBase64(presetObj.image);
          if (presetPayload) {
            imagePayloads = [presetPayload];
          }
        }
      }

      const modeToSend: 'ai' | 'simulation' =
        requestedMode === 'ai' && imagePayloads.length > 0 ? 'ai' : 'simulation';

      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: modeToSend,
          images: imagePayloads,
          fileNames: mediaList.map((m) => m.name),
          category,
          subCategory,
          name: name.trim(),
          brand: effectiveBrand,
          usageMonths: Number(usageMonths) || 6,
        }),
      });

      const data = await res.json();

      if (data.isValidFashionItem === false) {
        setMediaList((prev) => prev.filter((m) => m.type === 'video'));
        setObjectRejectedMessage(
          data.rejectionMessage ||
            'Pengunggahan dibatalkan: Barang tersebut bukan kategori barang yang dapat dijual di web ReWear',
        );
        setDetectedObject(data.detectedObject || 'Objek non-fashion');
        setStep('form');
        return;
      }

      if (!res.ok) {
        setAnalysisError(
          data.error ||
            'Analisis AI Vision gagal. Silakan coba lagi atau gunakan Mode Simulasi Aturan.',
        );
        return;
      }

      setAnalysisMode(data.analysisMode || 'rule_simulation');
      setAspectRatings(
        (data.details || []).map((d: any) => ({
          aspect: d.aspect,
          severity: d.severity,
          note: d.note,
        })),
      );
      setSummaryNote(data.summaryNote || '');
      setStep('analysis');
    } catch {
      setAnalysisError('Gagal terhubung ke layanan analisis kondisi.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGoToPricing = async () => {
    setPublishError(null);
    const res = await fetch('/api/ai/recommend-price', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        initialPrice: Number(initialPrice),
        brand: effectiveBrand,
        category,
        subCategory,
        usageMonths: Number(usageMonths) || 0,
        conditionScore: currentEvaluation.score,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setPriceRec(data);
      setFinalPrice(String(data.suggestedPrice));
      setStep('pricing');
    } else {
      setAnalysisError(data.error || 'Gagal menghitung rekomendasi harga.');
    }
  };

  const handlePublish = async () => {
    if (!priceRec) return;
    setPublishError(null);

    if (!firebaseUser) {
      const ok = await signInWithGoogle();
      if (!ok) {
        setPublishError(
          'Silakan masuk dengan akun Google agar produk dapat dipublikasikan atas nama Anda.',
        );
        return;
      }
    }

    const numericPrice = Number(finalPrice);
    if (!Number.isFinite(numericPrice) || numericPrice < 1000) {
      setPublishError('Masukkan harga jual akhir yang valid dalam Rupiah.');
      return;
    }

    setPublishing(true);
    try {
      const presetObj = ILLUSTRATION_PRESETS.find(
        (p) => p.id === illustrationPreset,
      );
      const imageUrls = mediaList
        .filter((m) => m.type === 'image')
        .map((m) => m.dataUrl);
      const photosToSave =
        imageUrls.length > 0
          ? imageUrls
          : [presetObj?.image || ILLUSTRATION_PRESETS[0].image];

      const res = await apiFetch('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          category,
          subCategory,
          brand: effectiveBrand,
          photos: photosToSave,
          illustrationPreset,
          initialPrice: Number(initialPrice),
          usageMonths: Number(usageMonths) || 0,
          usageLabel: `${usageMonths || 0} bulan`,
          description: description.trim(),
          attributes: {
            size,
            material,
            ...(category === 'Hijab' && color ? { color } : {}),
            ...(category === 'Tas' ? { capacity } : {}),
            ...(category === 'Hijab' ? { finishing } : {}),
          },
          conditionScore: currentEvaluation.score,
          conditionGrade: currentEvaluation.grade,
          conditionDetails: currentEvaluation.details,
          conditionNotes: summaryNote,
          analysisMode,
          priceMin: priceRec.minRecommendedPrice,
          priceMax: priceRec.maxRecommendedPrice,
          priceSuggested: priceRec.suggestedPrice,
          sellingPrice: numericPrice,
          priceExplanation: priceRec.explanation,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPublishError(data.error || 'Gagal mempublikasikan produk.');
        return;
      }

      await refreshProducts();
      setStep('published');
      onPublished();
    } catch {
      setPublishError('Terjadi kesalahan jaringan saat mempublikasikan produk.');
    } finally {
      setPublishing(false);
    }
  };

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    circumference - (currentEvaluation.score / 100) * circumference;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#1D241E] text-balance">
          Punya barang preloved? Yuk, jual di ReWear
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#5A655C]">
          Ubah barang yang tidak lagi digunakan menjadi peluang baru. Pasarkan
          barang prelovedmu dengan mudah melalui ReWear.
        </p>

        {/* Progress Stepper */}
        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs font-medium">
          {[
            { id: 'form', label: '01. Foto & Info Produk' },
            { id: 'analysis', label: '02. Analisis Kondisi' },
            { id: 'pricing', label: '03. Rekomendasi Harga & Publikasi' },
          ].map((s) => (
            <span
              key={s.id}
              className={`px-3.5 py-1.5 rounded-full ${
                step === s.id
                  ? 'bg-[#4F6F52] text-white'
                  : 'bg-[#EFEAE0] text-[#5A655C]'
              }`}
            >
              {s.label}
            </span>
          ))}
        </div>
      </div>

      {/* STEP 1: FORM */}
      {step === 'form' && (
        <div className="space-y-8">
          {/* A. Upload Media & Illustration Customizer */}
          <section className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E0D5] space-y-5">
            <div>
              <h2 className="font-display font-bold text-lg text-[#1D241E]">
                A. Unggah Foto atau Video Barang (1–10 Media)
              </h2>
              <p className="mt-1 text-xs text-[#5A655C]">
                Mendukung JPG, JPEG, PNG, dan video singkat (MP4/WebM). Unggah
                foto dari beberapa sisi barang (depan, belakang, label, atau
                detail sol/jahitan) agar analisis lebih akurat.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {mediaList.map((item) => (
                <div
                  key={item.id}
                  className="relative aspect-[4/3] rounded-xl overflow-hidden border border-[#E5E0D5] bg-[#FAF8F3] group"
                >
                  {item.type === 'video' ? (
                    <video
                      src={item.dataUrl}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={item.dataUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1">
                    {item.type === 'image' && (
                      <label className="px-2 py-1 rounded-md bg-white/95 text-[10px] font-medium text-[#1D241E] cursor-pointer">
                        Ganti
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/jpg"
                          onChange={(e) => handleReplacePhoto(item.id, e)}
                          className="sr-only"
                        />
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={() => removeMedia(item.id)}
                      aria-label={`Hapus ${item.name}`}
                      className="p-1 rounded-md bg-red-600 text-white ml-auto"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}

              {mediaList.length < 10 && (
                <label className="aspect-[4/3] rounded-xl border-2 border-dashed border-[#C8D7C9] bg-[#F3F6F3]/60 hover:bg-[#F3F6F3] flex flex-col items-center justify-center gap-1.5 cursor-pointer text-[#4F6F52] p-3 text-center">
                  <ImagePlus className="w-5 h-5" />
                  <span className="text-xs font-medium">
                    {validatingUpload ? 'Memvalidasi objek...' : 'Tambah Foto / Video'}
                  </span>
                  <span className="text-[10px] text-[#5A655C]">
                    {mediaList.length}/10 terunggah
                  </span>
                  <input
                    type="file"
                    multiple
                    disabled={validatingUpload}
                    accept="image/png,image/jpeg,image/jpg,video/mp4,video/webm"
                    onChange={handleMediaUpload}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            {objectRejectedMessage && (
              <div
                role="alert"
                className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3"
              >
                <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-display font-bold text-sm text-red-900">
                    ❌ {objectRejectedMessage}
                  </p>
                  <p className="mt-1 text-xs text-red-800">
                    {detectedObject ? (
                      <>
                        Objek terdeteksi:{' '}
                        <span className="font-semibold">{detectedObject}</span>.{' '}
                      </>
                    ) : null}
                    Unggah hanya foto fashion atau barang pakai resmi ReWear
                    (Pakaian, Sepatu, Tas, Hijab, atau Aksesori). Proses tidak
                    dilanjutkan ke analisis kondisi.
                  </p>
                </div>
              </div>
            )}

            {/* Editable Illustration Fallback Picker */}
            <div className="pt-4 border-t border-[#F0ECE2]">
              <p className="text-xs font-semibold text-[#1D241E] mb-2">
                Atau pilih / sesuaikan ilustrasi katalog cadangan (dapat diedit):
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {ILLUSTRATION_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setIllustrationPreset(preset.id)}
                    className={`rounded-xl overflow-hidden border-2 text-left transition-colors ${
                      illustrationPreset === preset.id
                        ? 'border-[#4F6F52]'
                        : 'border-[#E5E0D5]'
                    }`}
                  >
                    <img
                      src={preset.image}
                      alt={preset.label}
                      className="w-full aspect-[4/3] object-cover"
                    />
                    <span className="block px-2 py-1 text-[10px] font-medium text-[#1D241E] truncate">
                      {preset.label.replace('Ilustrasi ', '')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* B. Pilih Kategori & C. Informasi Dinamis */}
          <section className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E0D5] space-y-6">
            <div>
              <h2 className="font-display font-bold text-lg text-[#1D241E]">
                B. Pilih Kategori Barang
              </h2>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {(Object.keys(CATEGORIES) as MainCategory[]).map((catKey) => (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => handleCategoryChange(catKey)}
                    className={`px-4 py-3 rounded-xl text-xs font-semibold border transition-colors ${
                      category === catKey
                        ? 'bg-[#4F6F52] text-white border-[#4F6F52]'
                        : 'bg-[#FAF8F3] text-[#1D241E] border-[#E5E0D5] hover:border-[#4F6F52]'
                    }`}
                  >
                    {catKey}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#F0ECE2] space-y-5">
              <h2 className="font-display font-bold text-lg text-[#1D241E]">
                C. Informasi Produk ({category})
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1D241E] mb-1.5">
                    Nama Produk *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={`Contoh: ${subCategory} Preloved Terawat`}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1D241E] mb-1.5">
                    Jenis {category} *
                  </label>
                  <select
                    value={subCategory}
                    onChange={(e) => setSubCategory(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                  >
                    {categoryDef.subCategories.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1D241E] mb-1.5">
                    Merek *
                  </label>
                  <select
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                  >
                    {allBrands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                  {brand === 'Merek Lainnya' && (
                    <div className="mt-2 flex gap-2">
                      <input
                        type="text"
                        value={customBrand}
                        onChange={(e) => setCustomBrand(e.target.value)}
                        placeholder="Tulis nama merek baru..."
                        className="flex-1 px-3.5 py-2 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleSaveCustomBrand}
                        disabled={!customBrand.trim()}
                        className="px-3.5 py-2 rounded-xl bg-[#4F6F52] text-white text-xs font-semibold hover:bg-[#3D5740] disabled:opacity-40 whitespace-nowrap"
                      >
                        Simpan ke Daftar
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1D241E] mb-1.5">
                    Harga Beli Awal (Rp) *
                  </label>
                  <input
                    type="number"
                    min={10000}
                    step={5000}
                    value={initialPrice}
                    onChange={(e) => setInitialPrice(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm font-mono tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1D241E] mb-1.5">
                    Lama Penggunaan (bulan) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={120}
                    value={usageMonths}
                    onChange={(e) => setUsageMonths(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm font-mono tabular-nums"
                  />
                </div>

                {/* Dynamic Category-Specific Columns */}
                <div>
                  <label className="block text-xs font-medium text-[#1D241E] mb-1.5">
                    Ukuran {category}
                  </label>
                  <select
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                  >
                    {categoryDef.sizes.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1D241E] mb-1.5">
                    {category === 'Pakaian' || category === 'Hijab'
                      ? 'Jenis Bahan'
                      : 'Material'}
                  </label>
                  <select
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                  >
                    {categoryDef.materials.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                {category === 'Tas' && categoryDef.capacities && (
                  <div>
                    <label className="block text-xs font-medium text-[#1D241E] mb-1.5">
                      Kapasitas Tas
                    </label>
                    <select
                      value={capacity}
                      onChange={(e) => setCapacity(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                    >
                      {categoryDef.capacities.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {category === 'Hijab' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-[#1D241E] mb-1.5">
                        Warna Hijab
                      </label>
                      <input
                        type="text"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        placeholder="Contoh: Dusty Sage / Oat"
                        className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                      />
                    </div>
                    {categoryDef.finishings && (
                      <div>
                        <label className="block text-xs font-medium text-[#1D241E] mb-1.5">
                          Finishing Tepian
                        </label>
                        <select
                          value={finishing}
                          onChange={(e) => setFinishing(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                        >
                          {categoryDef.finishings.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1D241E] mb-1.5">
                  Deskripsi Tambahan
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ceritakan riwayat pemakaian, kenyamanan bahan, atau detail minus bila ada..."
                  className="w-full px-4 py-2.5 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-sm"
                />
              </div>

              {objectRejectedMessage && (
                <div
                  role="alert"
                  className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-3"
                >
                  <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-display font-bold text-sm text-red-900">
                      ❌ {objectRejectedMessage}
                    </p>
                    <p className="mt-1 text-xs text-red-800">
                      {detectedObject ? (
                        <>
                          Objek terdeteksi:{' '}
                          <span className="font-semibold">{detectedObject}</span>.{' '}
                        </>
                      ) : null}
                      Ganti foto atau nama barang dengan produk fashion resmi ReWear sebelum melanjutkan ke analisis kondisi.
                    </p>
                  </div>
                </div>
              )}

              {analysisError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {analysisError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={analyzing || validatingUpload}
                  onClick={() => runConditionAnalysis('ai')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740] disabled:opacity-60 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {analyzing
                      ? 'Memvalidasi Objek & Menganalisis Kondisi...'
                      : 'Analisis Kondisi Barang'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={analyzing || validatingUpload}
                  onClick={() => runConditionAnalysis('simulation')}
                  className="px-5 py-3 rounded-full bg-[#EFEAE0] text-[#1D241E] text-xs font-semibold hover:bg-[#E5E0D5] disabled:opacity-60"
                >
                  Gunakan Mode Simulasi Aturan
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* STEP 2: CONDITION ANALYSIS */}
      {step === 'analysis' && (
        <section className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E0D5] space-y-6">
          {analyzing ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full border-4 border-[#E3EBE3] border-t-[#4F6F52] animate-spin mx-auto" />
              <p className="font-display font-semibold text-base text-[#1D241E]">
                Memvalidasi objek dan menganalisis kondisi {name}...
              </p>
              <p className="text-xs text-[#5A655C]">
                Memeriksa kelayakan kategori serta parameter visual khusus{' '}
                {category}.
              </p>
            </div>
          ) : objectRejectedMessage ? (
            <div className="p-6 rounded-2xl bg-red-50 border border-red-200 space-y-4">
              <div className="flex items-start gap-3">
                <XCircle className="w-7 h-7 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display font-bold text-lg text-red-900">
                    ❌ {objectRejectedMessage}
                  </h2>
                  <p className="mt-1 text-sm text-red-800">
                    Objek terdeteksi:{' '}
                    <span className="font-semibold">{detectedObject}</span>.
                    ReWear hanya menerima produk fashion & barang pakai personal
                    (Pakaian, Celana, Rok, Sepatu, Tas, Hijab, atau Aksesori).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setObjectRejectedMessage(null);
                  setStep('form');
                }}
                className="px-5 py-2.5 rounded-full bg-red-700 text-white text-xs font-semibold hover:bg-red-800"
              >
                Ganti Foto & Kembali ke Formulir
              </button>
            </div>
          ) : analysisError ? (
            <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 space-y-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display font-semibold text-base text-amber-900">
                    Analisis AI Vision Sedang Terkendala
                  </h2>
                  <p className="mt-1 text-xs text-amber-800">{analysisError}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => runConditionAnalysis('simulation')}
                  className="px-5 py-2.5 rounded-full bg-[#4F6F52] text-white text-xs font-semibold hover:bg-[#3D5740]"
                >
                  Lanjutkan dengan Mode Simulasi Aturan
                </button>
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="px-5 py-2.5 rounded-full bg-white border border-[#D4CEC2] text-xs font-semibold text-[#1D241E]"
                >
                  Kembali ke Formulir
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#F0ECE2]">
                <div>
                  <p className="text-xs font-semibold text-[#4F6F52]">
                    {analysisMode === 'ai_vision'
                      ? 'Analisis AI Vision Aktual (Gemini)'
                      : 'Simulasi Berbasis Aturan — Bukan Analisis AI Sungguhan'}
                  </p>
                  <h2 className="mt-1 font-display font-bold text-2xl text-[#1D241E]">
                    {name} · {effectiveBrand}
                  </h2>
                  <p className="text-xs text-[#5A655C]">
                    Kategori {category} ({subCategory})
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="relative w-24 h-24 flex items-center justify-center">
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                      <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        stroke="#EFEAE0"
                        strokeWidth="8"
                        fill="none"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        stroke="#4F6F52"
                        strokeWidth="8"
                        fill="none"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute font-mono tabular-nums font-bold text-xl text-[#1D241E]">
                      {currentEvaluation.score}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-[#5A655C]">Skor Kondisi</p>
                    <p className="font-display font-bold text-lg text-[#4F6F52]">
                      {currentEvaluation.grade}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs text-[#5A655C] mb-1.5">
                  <span>Progress Skor Kondisi (dapat dikoreksi di bawah)</span>
                  <span className="font-mono tabular-nums font-semibold text-[#1D241E]">
                    {currentEvaluation.score}/100
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-[#EFEAE0] overflow-hidden">
                  <div
                    className="h-full bg-[#4F6F52] rounded-full transition-all"
                    style={{ width: `${currentEvaluation.score}%` }}
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#EFEAE0]">
                <label className="block text-xs font-semibold text-[#1D241E] mb-1">
                  Catatan Hasil Analisis (dapat diedit penjual):
                </label>
                <textarea
                  rows={2}
                  value={summaryNote}
                  onChange={(e) => setSummaryNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D4CEC2] bg-white text-sm text-[#1D241E]"
                />
              </div>

              <div className="space-y-3">
                <h3 className="font-display font-semibold text-sm text-[#1D241E]">
                  Rincian Kondisi Setiap Bagian ({category}) — Koreksi jika perlu
                </h3>
                <div className="divide-y divide-[#F0ECE2]">
                  {aspectRatings.map((item, idx) => (
                    <div
                      key={item.aspect}
                      className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                    >
                      <div className="sm:col-span-4">
                        <p className="text-sm font-medium text-[#1D241E]">
                          {item.aspect}
                        </p>
                        <p className="text-xs text-[#5A655C]">{item.note}</p>
                      </div>
                      <div className="sm:col-span-6">
                        <select
                          value={item.severity}
                          onChange={(e) => {
                            const val = e.target.value as ConditionSeverity;
                            const matched = CONDITION_SEVERITIES.find(
                              (opt) => opt.value === val,
                            );
                            setAspectRatings((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? {
                                      ...row,
                                      severity: val,
                                      note: matched?.description || row.note,
                                    }
                                  : row,
                              ),
                            );
                          }}
                          aria-label={`Koreksi kondisi ${item.aspect}`}
                          className="w-full px-3 py-2 rounded-xl border border-[#D4CEC2] bg-[#FAF8F3] text-xs font-medium"
                        >
                          {CONDITION_SEVERITIES.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.value}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="sm:col-span-2 sm:text-right font-mono tabular-nums text-xs font-semibold text-[#4F6F52]">
                        Skor {currentEvaluation.details[idx]?.score ?? 80}/100
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F0ECE2]">
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="px-5 py-3 rounded-full bg-[#EFEAE0] text-[#1D241E] text-xs font-semibold"
                >
                  ← Ubah Info Barang
                </button>
                <button
                  type="button"
                  onClick={handleGoToPricing}
                  className="px-6 py-3.5 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740]"
                >
                  Lihat Rekomendasi Harga
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* STEP 3: PRICE RECOMMENDATION & PUBLISH */}
      {step === 'pricing' && priceRec && (
        <section className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E0D5] space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <p className="text-xs font-medium text-[#5A655C]">
                  {name} · Harga Beli Awal {formatRupiah(Number(initialPrice))} ·
                  Skor {currentEvaluation.score}/100 ({currentEvaluation.grade})
                </p>
                <h2 className="mt-2 font-display font-bold text-2xl text-[#1D241E]">
                  Rekomendasi Harga Jual ReWear
                </h2>
              </div>

              <div className="p-6 rounded-2xl bg-[#F3F6F3] border border-[#C8D7C9] space-y-4">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-[#5A655C]">
                    RENTANG HARGA REKOMENDASI
                  </p>
                  <p className="mt-1 font-mono tabular-nums font-bold text-2xl sm:text-3xl text-[#1D241E]">
                    {formatRupiah(priceRec.minRecommendedPrice)} –{' '}
                    {formatRupiah(priceRec.maxRecommendedPrice)}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#C8D7C9]">
                  <p className="text-xs font-semibold tracking-wide text-[#4F6F52]">
                    HARGA JUAL YANG DISARANKAN
                  </p>
                  <p className="mt-1 font-mono tabular-nums font-bold text-3xl text-[#4F6F52]">
                    {formatRupiah(priceRec.suggestedPrice)}
                  </p>
                </div>

                <p className="text-xs text-[#5A655C] leading-relaxed">
                  {priceRec.explanation}
                </p>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display font-semibold text-sm text-[#1D241E]">
                  Penjelasan Faktor Perhitungan
                </h3>
                {priceRec.factors.map((f) => (
                  <div
                    key={f.label}
                    className="p-3.5 rounded-xl bg-[#FAF8F3] border border-[#EFEAE0] flex items-start justify-between gap-4 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#1D241E]">{f.label}</p>
                      <p className="text-[#5A655C] mt-0.5">{f.detail}</p>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-[#4F6F52] shrink-0">
                      {f.impact}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 p-6 rounded-2xl bg-[#FAF8F3] border border-[#E5E0D5] space-y-5">
              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#EFEAE0]">
                <ProductArtwork
                  src={
                    mediaList.find((m) => m.type === 'image')?.dataUrl ||
                    ILLUSTRATION_PRESETS.find((p) => p.id === illustrationPreset)
                      ?.image
                  }
                  alt={name}
                  category={category}
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D241E] mb-1.5">
                  Tentukan Harga Jual Akhir (Rp)
                </label>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={finalPrice}
                  onChange={(e) => setFinalPrice(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-[#D4CEC2] bg-white font-mono tabular-nums font-bold text-lg text-[#1D241E]"
                />
                <div className="mt-2 flex items-center justify-between text-xs text-[#5A655C]">
                  <span>
                    Harga tampil: {formatRupiah(Number(finalPrice) || 0)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFinalPrice(String(priceRec.suggestedPrice))}
                    className="text-[#4F6F52] font-semibold hover:underline"
                  >
                    Gunakan Harga Saran
                  </button>
                </div>
              </div>

              {!firebaseUser && (
                <div className="p-3.5 rounded-xl bg-white border border-[#D4CEC2] text-xs text-[#5A655C]">
                  Untuk mempublikasikan ke katalog pusat ReWear, Anda akan
                  diminta masuk dengan akun Google saat menekan tombol di bawah.
                </div>
              )}

              {publishError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {publishError}
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handlePublish}
                  disabled={publishing}
                  className="w-full py-3.5 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740] disabled:opacity-50 transition-colors"
                >
                  {publishing ? 'Mempublikasikan...' : 'Publikasikan Produk'}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('analysis')}
                  className="w-full py-2.5 rounded-full bg-white border border-[#D4CEC2] text-xs font-semibold text-[#5A655C]"
                >
                  ← Kembali ke Analisis Kondisi
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* STEP 4: PUBLISHED */}
      {step === 'published' && (
        <section className="p-10 rounded-3xl bg-white border border-[#E5E0D5] text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#4F6F52] mx-auto" />
          <h2 className="font-display font-bold text-2xl text-[#1D241E]">
            Produk Berhasil Dipublikasikan di Marketplace ReWear!
          </h2>
          <p className="text-sm text-[#5A655C] max-w-lg mx-auto">
            Produk Anda telah tersimpan di basis data pusat dengan status aktif
            dan langsung tampil bagi seluruh calon pembeli di halaman Jelajahi
            Produk.
          </p>
          <div className="pt-4 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="px-6 py-3 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740]"
            >
              Lihat di Marketplace
            </button>
            <button
              type="button"
              onClick={() => onNavigate('seller-dashboard')}
              className="px-6 py-3 rounded-full bg-[#EFEAE0] text-[#1D241E] text-sm font-semibold"
            >
              Kelola di Dashboard Penjual
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
