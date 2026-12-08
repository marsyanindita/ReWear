import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  CATEGORIES,
  CONDITION_SEVERITIES,
  ConditionSeverity,
  MainCategory,
} from '../utils/catalogConfig.ts';
import { computeConditionScore } from '../utils/pricing.ts';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientError(err: any): boolean {
  const status = err?.status ?? err?.code;
  const msg = String(err?.message || '');
  return (
    status === 503 ||
    status === 429 ||
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand')
  );
}

export function formatGeminiErrorMessage(err: any, fallback: string): string {
  const msg = String(err?.message || '');
  if (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand')
  ) {
    return 'Layanan AI sedang mengalami lonjakan trafik sementara. Silakan coba lagi beberapa saat lagi atau gunakan Mode Simulasi Aturan.';
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return 'Batas permintaan layanan AI sementara tercapai. Silakan coba beberapa saat lagi.';
  }
  if (msg.includes('403') || msg.includes('API_KEY_INVALID')) {
    return 'API Key Gemini tidak valid atau belum memiliki izin. Periksa konfigurasi pada panel Secrets.';
  }
  if (msg.startsWith('{')) {
    return fallback;
  }
  return msg || fallback;
}

async function callWithFastModelFallback<T>(
  primaryFn: () => Promise<T>,
  fallbackModelFn?: () => Promise<T>,
): Promise<T> {
  try {
    return await primaryFn();
  } catch (err) {
    if (isTransientError(err)) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      if (fallbackModelFn) {
        return await fallbackModelFn();
      }
      return await primaryFn();
    }
    throw err;
  }
}

export const REWEAR_OBJECT_REJECTION_MESSAGE =
  'Pengunggahan dibatalkan: Barang tersebut bukan kategori barang yang dapat dijual di web ReWear';

export interface ImageValidationResponse {
  isValidFashionItem: boolean;
  detectedObject: string;
  rejectionMessage?: string;
}

export interface VisionAnalysisResponse {
  isValidFashionItem: boolean;
  detectedObject: string;
  rejectionMessage?: string;
  score: number;
  grade: string;
  details: Array<{
    aspect: string;
    severity: ConditionSeverity;
    score: number;
    note: string;
  }>;
  summaryNote: string;
  analysisMode: 'ai_vision' | 'rule_simulation';
}

export async function validateFashionImageWithAI(input: {
  images: Array<{ mimeType: string; data: string }>;
  category?: string;
}): Promise<ImageValidationResponse> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY belum aktif pada server untuk memvalidasi gambar.',
    );
  }

  const imageParts = input.images
    .filter((img) => img.data && img.mimeType.startsWith('image/'))
    .slice(0, 3)
    .map((img) => ({
      inlineData: {
        mimeType: img.mimeType,
        data: img.data,
      },
    }));

  if (imageParts.length === 0) {
    throw new Error('Tidak ada file gambar valid untuk divalidasi.');
  }

  const promptPart = {
    text: `Anda adalah gerbang validasi objek marketplace preloved ReWear.
Periksa apakah gambar yang diunggah menampilkan produk fashion atau barang pakai personal yang dapat dijual di ReWear:
- Kategori yang DITERIMA (isValidFashionItem = true): pakaian atasan (kaos, kemeja, blouse, jaket, hoodie, dress), bawahan (celana panjang/pendek, jeans, rok), sepatu/sandal/boots/heels, tas/dompet/ransel, hijab/kerudung, serta aksesori fashion personal (jam tangan, kacamata, ikat pinggang).
- Kategori yang DITOLAK (isValidFashionItem = false): hewan (seperti kucing, anjing, burung), makanan/minuman, poster/tulisan/meme, tangkapan layar (screenshot UI/chat/aplikasi), pemandangan alam, kendaraan, furnitur, barang elektronik bukan wearable, atau objek non-fashion acak lainnya.

Kategori target yang dipilih penjual: ${input.category || 'Umum'}.
Jika gambar mengandung objek terlarang/non-fashion, set isValidFashionItem = false dan isi detectedObject dengan nama singkat objek yang tampak dalam Bahasa Indonesia (misal: "kucing", "poster", "makanan", "tangkapan layar").`,
  };

  const runValidation = (model: string, thinkingLevel: ThinkingLevel) =>
    ai.models.generateContent({
      model,
      contents: { parts: [...imageParts, promptPart] },
      config: {
        thinkingConfig: { thinkingLevel },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isValidFashionItem: { type: Type.BOOLEAN },
            detectedObject: { type: Type.STRING },
          },
          required: ['isValidFashionItem', 'detectedObject'],
        },
      },
    });

  let response;
  try {
    response = await callWithFastModelFallback(
      () => runValidation('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL),
      () => runValidation('gemini-4-hydrogen', ThinkingLevel.LOW),
    );
  } catch (err) {
    throw new Error(
      formatGeminiErrorMessage(
        err,
        'Gagal memvalidasi foto produk dengan AI. Silakan coba lagi.',
      ),
    );
  }

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    isValidFashionItem: boolean;
    detectedObject: string;
  };

  if (!parsed.isValidFashionItem) {
    return {
      isValidFashionItem: false,
      detectedObject: parsed.detectedObject || 'objek non-fashion',
      rejectionMessage: REWEAR_OBJECT_REJECTION_MESSAGE,
    };
  }

  return {
    isValidFashionItem: true,
    detectedObject: parsed.detectedObject || 'produk fashion',
  };
}

export async function analyzeProductConditionWithAI(input: {
  images: Array<{ mimeType: string; data: string }>;
  category: MainCategory;
  subCategory: string;
  name: string;
  brand: string;
  usageMonths: number;
}): Promise<VisionAnalysisResponse> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY belum aktif pada server. Anda dapat mengaktifkan API Key atau memilih Mode Simulasi Aturan.',
    );
  }

  const categoryDef = CATEGORIES[input.category] || CATEGORIES.Pakaian;
  const aspectsList = categoryDef.aspects;
  const validSeverities = CONDITION_SEVERITIES.map((s) => s.value);

  const parts: Array<
    { inlineData: { mimeType: string; data: string } } | { text: string }
  > = [];

  for (const img of input.images.slice(0, 4)) {
    if (img.data && img.mimeType.startsWith('image/')) {
      parts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.data,
        },
      });
    }
  }

  if (parts.length === 0) {
    throw new Error(
      'Tidak ada gambar valid (JPG/PNG) untuk dianalisis oleh AI Vision.',
    );
  }

  parts.push({
    text: `Anda adalah kurator kualitas barang fashion preloved di marketplace ReWear.
Tugas Anda ada 2 tahap WAJIB:
TAHAP 1 - VALIDASI OBJEK:
Periksa apakah foto yang diunggah benar-benar menampilkan produk fashion / barang pakai personal resmi ReWear (pakaian atasan, celana, rok, dress, sepatu, sandal, tas, hijab, jam tangan, kacamata, atau aksesori fashion).
Jika foto menampilkan objek di luar kategori tersebut — seperti hewan (kucing/anjing), makanan/minuman, poster, tangkapan layar (screenshot), pemandangan, kendaraan, elektronik non-wearable, atau benda acak lainnya — set "isValidFashionItem" = false dan sebutkan objek apa yang terdeteksi di "detectedObject" lalu kosongkan daftar aspects.

TAHAP 2 - ANALISIS KONDISI (hanya jika isValidFashionItem = true):
Produk yang didaftarkan penjual:
- Nama: ${input.name}
- Kategori: ${input.category} (${input.subCategory})
- Merek: ${input.brand}
- Lama penggunaan: ${input.usageMonths} bulan

Evaluasi HANYA aspek yang terlihat secara visual dari foto untuk kategori ${input.category}:
Daftar aspek wajib: ${aspectsList.join(', ')}.
Jangan mengklaim kerusakan tersembunyi yang tidak tampak pada foto.
Untuk setiap aspek, pilih tingkat keparahan persis salah satu dari:
${validSeverities.map((v) => `- "${v}"`).join('\n')}

Berikan catatan singkat, jujur, dan profesional dalam Bahasa Indonesia.`,
  });

  const runAnalysis = (model: string, thinkingLevel: ThinkingLevel) =>
    ai.models.generateContent({
      model,
      contents: { parts },
      config: {
        thinkingConfig: { thinkingLevel },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isValidFashionItem: { type: Type.BOOLEAN },
            detectedObject: { type: Type.STRING },
            summaryNote: { type: Type.STRING },
            aspects: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  aspect: { type: Type.STRING },
                  severity: { type: Type.STRING },
                  note: { type: Type.STRING },
                },
                required: ['aspect', 'severity', 'note'],
              },
            },
          },
          required: [
            'isValidFashionItem',
            'detectedObject',
            'summaryNote',
            'aspects',
          ],
        },
      },
    });

  let response;
  try {
    response = await callWithFastModelFallback(
      () => runAnalysis('gemini-4-hydrogen', ThinkingLevel.LOW),
      () => runAnalysis('gemini-3.1-flash-lite', ThinkingLevel.LOW),
    );
  } catch (err) {
    throw new Error(
      formatGeminiErrorMessage(
        err,
        'Gagal menganalisis foto produk dengan AI Vision. Silakan coba lagi atau gunakan Mode Simulasi Aturan.',
      ),
    );
  }

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as {
    isValidFashionItem: boolean;
    detectedObject: string;
    summaryNote: string;
    aspects: Array<{ aspect: string; severity: string; note: string }>;
  };

  if (!parsed.isValidFashionItem) {
    return {
      isValidFashionItem: false,
      detectedObject: parsed.detectedObject || 'Objek non-fashion',
      rejectionMessage: REWEAR_OBJECT_REJECTION_MESSAGE,
      score: 0,
      grade: 'Kurang Baik',
      details: [],
      summaryNote: `Terdeteksi objek: ${parsed.detectedObject || 'di luar kategori fashion ReWear'}.`,
      analysisMode: 'ai_vision',
    };
  }

  const normalizedAspects = aspectsList.map((aspectName) => {
    const matched = parsed.aspects?.find(
      (a) => a.aspect.toLowerCase() === aspectName.toLowerCase(),
    );
    const severity = validSeverities.includes(
      matched?.severity as ConditionSeverity,
    )
      ? (matched!.severity as ConditionSeverity)
      : 'Samar / Minim';
    return {
      aspect: aspectName,
      severity,
      note: matched?.note || 'Terpantau dalam batas wajar sesuai foto.',
    };
  });

  const evaluation = computeConditionScore(normalizedAspects);

  return {
    isValidFashionItem: true,
    detectedObject: parsed.detectedObject || input.subCategory,
    score: evaluation.score,
    grade: evaluation.grade,
    details: evaluation.details,
    summaryNote:
      parsed.summaryNote ||
      `Berdasarkan foto yang diunggah, ${input.name} berada dalam kondisi ${evaluation.grade}.`,
    analysisMode: 'ai_vision',
  };
}

export async function generateProductChatReply(input: {
  question: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  product: {
    name: string;
    brand: string;
    category: string;
    subCategory: string;
    sellingPrice: number;
    stock: number;
    status: string;
    usageLabel: string;
    conditionScore: number;
    conditionGrade: string;
    conditionNotes: string;
    conditionDetails?: Array<{
      aspect: string;
      severity: string;
      score: number;
      note: string;
    }>;
    description: string;
    sellerName: string;
    attributes: Record<string, string | undefined>;
    priceMin: number;
    priceMax: number;
  };
}): Promise<{ reply: string; mode: 'ai' | 'rule_fallback' }> {
  const ai = getGeminiClient();

  const detailKondisiText =
    input.product.conditionDetails && input.product.conditionDetails.length > 0
      ? input.product.conditionDetails
          .map((d) => `  • ${d.aspect}: ${d.severity} (${d.score}/100) — ${d.note}`)
          .join('\n')
      : '  • Belum ada rincian per bagian';

  const productContext = `Data Produk Aktual di Database ReWear:
- Nama Produk: ${input.product.name}
- Penjual: ${input.product.sellerName}
- Kategori: ${input.product.category} (${input.product.subCategory})
- Merek: ${input.product.brand}
- Harga Jual: Rp${input.product.sellingPrice.toLocaleString('id-ID')}
- Rentang Rekomendasi Sistem: Rp${input.product.priceMin.toLocaleString('id-ID')} - Rp${input.product.priceMax.toLocaleString('id-ID')}
- Stok Tersedia: ${input.product.stock} unit (Status: ${input.product.status === 'published' && input.product.stock > 0 ? 'Tersedia / Aktif' : 'Sudah Terjual'})
- Ukuran: ${input.product.attributes?.size || 'Tidak tercantum'}
- Bahan / Material: ${input.product.attributes?.material || 'Tidak tercantum'}
- Warna: ${input.product.attributes?.color || 'Sesuai foto'}
- Spesifikasi Tambahan: ${JSON.stringify(input.product.attributes)}
- Lama Penggunaan: ${input.product.usageLabel}
- Skor Kondisi Total: ${input.product.conditionScore}/100 (${input.product.conditionGrade})
- Catatan Kondisi Utama: ${input.product.conditionNotes}
- Rincian Kondisi per Bagian:
${detailKondisiText}
- Deskripsi Penjual: ${input.product.description}`;

  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY belum tersedia di server untuk asisten chat produk.',
    );
  }

  const chatHistoryText = input.history
    .slice(-4)
    .map((m) => `${m.role === 'user' ? 'Pembeli' : 'Asisten'}: ${m.text}`)
    .join('\n');

  const systemInstruction = `Anda adalah asisten produk interaktif di platform ReWear. Jawab pertanyaan calon pembeli secara CEPAT, TO-THE-POINT, dan AKURAT berdasarkan Data Produk Aktual di bawah ini.

ATURAN WAJIB:
1. Jawab tepat pada inti pertanyaan pembeli (jika tanya ukuran/bahan, sebutkan ukuran dan bahan persis dari data; jika tanya minus/kondisi, sebutkan skor kondisi, catatan kondisi, dan rincian per bagian yang relevan; jika tanya stok, sebutkan stok dan statusnya; jika tanya harga/nego, sebutkan harga jual dan rentang rekomendasi sistem).
2. DILARANG mengarang informasi yang tidak ada di data (seperti panjang cm/lingkar dada jika tidak tertulis, atau diskon sepihak).
3. Jika detail spesifik tidak ada di data, nyatakan dengan jelas bahwa detail tersebut belum tercantum dan sarankan mengirim pesan langsung ke penjual melalui tab "Chat ke Penjual".
4. Maksimal 2 kalimat padat, ramah, dan jelas dalam Bahasa Indonesia.

${productContext}`;

  const runChat = (model: string, thinkingLevel: ThinkingLevel) =>
    ai.models.generateContent({
      model,
      contents: `${chatHistoryText ? `Riwayat singkat:\n${chatHistoryText}\n\n` : ''}Pertanyaan Pembeli: ${input.question}`,
      config: {
        thinkingConfig: { thinkingLevel },
        systemInstruction,
      },
    });

  let response;
  try {
    response = await callWithFastModelFallback(
      () => runChat('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL),
      () => runChat('gemini-4-hydrogen', ThinkingLevel.LOW),
    );
  } catch (err) {
    throw new Error(
      formatGeminiErrorMessage(
        err,
        'Asisten interaktif sedang sibuk sementara. Silakan kirim ulang pertanyaan Anda atau gunakan Chat ke Penjual.',
      ),
    );
  }

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Asisten gagal menghasilkan jawaban.');
  }

  return { reply: text, mode: 'ai' };
}
