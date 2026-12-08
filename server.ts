import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  REWEAR_OBJECT_REJECTION_MESSAGE,
  analyzeProductConditionWithAI,
  generateProductChatReply,
  validateFashionImageWithAI,
} from './src/ai/geminiService.ts';
import {
  createBuyerMessage,
  createSellerReply,
  listProductMessagesForThread,
  listSellerInboxMessages,
} from './src/db/messages.ts';
import {
  addToCart,
  confirmOrderReceivedByBuyer,
  createSimulatedOrder,
  getUserCart,
  listOrdersForUser,
  removeFromCart,
  updateOrderBySeller,
} from './src/db/orders.ts';
import {
  createProduct,
  deleteSellerProduct,
  getProductById,
  listActiveProducts,
  listSellerProducts,
  listUserFavorites,
  toggleFavorite,
  updateSellerProduct,
} from './src/db/products.ts';
import { ensureDemoProductsSeeded } from './src/db/seed.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { getUserByUid, updateUserProfile } from './src/db/users.ts';
import { AuthRequest, requireAuth } from './src/middleware/auth.ts';
import {
  CATEGORIES,
  MainCategory,
  SHIPPING_OPTIONS,
} from './src/utils/catalogConfig.ts';
import {
  ConditionAspectInput,
  calculatePriceRecommendation,
  computeConditionScore,
} from './src/utils/pricing.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const NON_FASHION_HINT_KEYWORDS = [
  'kucing',
  'cat',
  'anjing',
  'dog',
  'makanan',
  'food',
  'nasi',
  'bakso',
  'poster',
  'screenshot',
  'tangkapan layar',
  'screen_shot',
  'meme',
  'gunung',
  'motor',
  'mobil',
  'hewan',
];

const SAMPLE_COMPARABLES: Record<string, number> = {
  Pakaian: 185000,
  Sepatu: 475000,
  Tas: 295000,
  Hijab: 72000,
  Lainnya: 250000,
};

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(
        process.env.GEMINI_API_KEY &&
          process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
      ),
    });
  });

  // Public Catalog Routes (Synchronized across all buyers & sellers)
  app.get('/api/products', async (_req, res) => {
    try {
      await ensureDemoProductsSeeded();
      const items = await listActiveProducts();
      res.json({ products: items });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Gagal memuat katalog produk ReWear.',
      });
    }
  });

  app.get('/api/products/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID produk tidak valid.' });
      }
      const product = await getProductById(id);
      if (!product) {
        return res.status(404).json({ error: 'Produk tidak ditemukan.' });
      }
      res.json({ product });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Gagal memuat produk.' });
    }
  });

  // Fast Pre-Upload / Pre-Analysis Photo Object Validation Gate
  app.post('/api/ai/validate-image', async (req, res) => {
    try {
      const {
        images = [],
        fileNames = [],
        name = '',
        category = '',
      } = req.body as {
        images?: Array<{ mimeType: string; data: string }>;
        fileNames?: string[];
        name?: string;
        category?: string;
      };

      const combinedNames = `${name} ${fileNames.join(' ')}`.toLowerCase();
      const matchedBadKeyword = NON_FASHION_HINT_KEYWORDS.find((kw) =>
        combinedNames.includes(kw),
      );
      if (matchedBadKeyword) {
        return res.json({
          isValidFashionItem: false,
          detectedObject: matchedBadKeyword,
          rejectionMessage: REWEAR_OBJECT_REJECTION_MESSAGE,
        });
      }

      const hasKey = Boolean(
        process.env.GEMINI_API_KEY &&
          process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
      );
      if (hasKey && images.length > 0) {
        const result = await validateFashionImageWithAI({ images, category });
        return res.json(result);
      }

      return res.json({
        isValidFashionItem: true,
        detectedObject: category || 'produk fashion',
      });
    } catch (error: any) {
      console.error('Error in /api/ai/validate-image:', error);
      res.status(502).json({
        error:
          error.message ||
          'Gagal memvalidasi objek pada gambar yang diunggah.',
      });
    }
  });

  // AI Condition Analysis + Object Validation Gate
  app.post('/api/ai/analyze', async (req, res) => {
    try {
      const {
        mode = 'ai',
        images = [],
        fileNames = [],
        category = 'Pakaian',
        subCategory = 'Kaos',
        name = '',
        brand = 'Tanpa Merek',
        usageMonths = 6,
        manualAspects = [],
      } = req.body as {
        mode?: 'ai' | 'simulation';
        images?: Array<{ mimeType: string; data: string }>;
        fileNames?: string[];
        category?: MainCategory;
        subCategory?: string;
        name?: string;
        brand?: string;
        usageMonths?: number;
        manualAspects?: ConditionAspectInput[];
      };

      const validCategory: MainCategory = CATEGORIES[category]
        ? category
        : 'Pakaian';

      // Fast object-hint guard for product names/filenames before analysis
      const combinedNames = `${name} ${fileNames.join(' ')}`.toLowerCase();
      const matchedBadKeyword = NON_FASHION_HINT_KEYWORDS.find((kw) =>
        combinedNames.includes(kw),
      );
      if (matchedBadKeyword) {
        return res.json({
          isValidFashionItem: false,
          detectedObject: matchedBadKeyword,
          rejectionMessage: REWEAR_OBJECT_REJECTION_MESSAGE,
          analysisMode: mode === 'ai' ? 'ai_vision' : 'rule_simulation',
        });
      }

      if (mode === 'ai' && images.length > 0) {
        const result = await analyzeProductConditionWithAI({
          images,
          category: validCategory,
          subCategory,
          name: name || subCategory,
          brand,
          usageMonths: Number(usageMonths) || 6,
        });
        return res.json(result);
      }

      // Deterministic Rule-Based Simulation (explicitly labeled as simulation)
      const categoryDef = CATEGORIES[validCategory];
      const aspectInputs: ConditionAspectInput[] =
        manualAspects.length > 0
          ? manualAspects
          : categoryDef.aspects.map((aspect) => ({
              aspect,
              severity:
                Number(usageMonths) <= 3
                  ? 'Mulus / Seperti baru'
                  : Number(usageMonths) <= 12
                    ? 'Samar / Minim'
                    : 'Sedang / Terlihat',
            }));

      const evaluation = computeConditionScore(aspectInputs);
      return res.json({
        isValidFashionItem: true,
        detectedObject: subCategory || validCategory,
        score: evaluation.score,
        grade: evaluation.grade,
        details: evaluation.details,
        summaryNote: `Hasil evaluasi simulasi berbasis aturan untuk ${name || subCategory} (${validCategory}) menunjukkan kondisi ${evaluation.grade} (${evaluation.score}/100) berdasarkan parameter kategori dan usia pemakaian ${usageMonths} bulan.`,
        analysisMode: 'rule_simulation',
      });
    } catch (error: any) {
      console.error('Error in /api/ai/analyze:', error);
      res.status(502).json({
        error:
          error.message ||
          'Gagal menganalisis kondisi gambar dengan AI. Pastikan API Key aktif atau gunakan Mode Simulasi Aturan.',
      });
    }
  });

  // Transparent Price Recommendation
  app.post('/api/ai/recommend-price', (req, res) => {
    try {
      const {
        initialPrice,
        brand = 'Tanpa Merek',
        category = 'Pakaian',
        subCategory = '',
        usageMonths = 6,
        conditionScore = 80,
      } = req.body as {
        initialPrice: number;
        brand?: string;
        category?: MainCategory;
        subCategory?: string;
        usageMonths?: number;
        conditionScore?: number;
      };

      if (!initialPrice || Number(initialPrice) < 10000) {
        return res.status(400).json({
          error: 'Harga beli awal harus diisi minimal Rp10.000.',
        });
      }

      const validCategory: MainCategory = CATEGORIES[category]
        ? category
        : 'Pakaian';
      const comparablePrice = SAMPLE_COMPARABLES[validCategory] || null;

      const recommendation = calculatePriceRecommendation({
        initialPrice: Number(initialPrice),
        brand,
        category: validCategory,
        subCategory,
        usageMonths: Number(usageMonths) || 0,
        conditionScore: Number(conditionScore),
        comparablePrice,
      });

      res.json({
        ...recommendation,
        comparablePrice,
        comparableIsDemo: true,
      });
    } catch (error: any) {
      res.status(500).json({
        error: error.message || 'Gagal menghitung rekomendasi harga.',
      });
    }
  });

  // Interactive DB-Grounded Seller/Product Chat
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { productId, question, history = [] } = req.body as {
        productId: number;
        question: string;
        history?: Array<{ role: 'user' | 'assistant'; text: string }>;
      };

      if (!productId || !question?.trim()) {
        return res.status(400).json({
          error: 'ID produk dan pertanyaan tidak boleh kosong.',
        });
      }

      const product = await getProductById(Number(productId));
      if (!product) {
        return res.status(404).json({ error: 'Produk tidak ditemukan.' });
      }

      const hasKey = Boolean(
        process.env.GEMINI_API_KEY &&
          process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
      );

      if (!hasKey) {
        // Explicit, honest DB-grounded rule reply when API key is absent
        const q = question.toLowerCase();
        const stockText =
          product.status === 'published' && product.stock > 0
            ? 'Masih tersedia (1 unit preloved siap kirim).'
            : 'Saat ini produk sudah terjual.';
        let reply = `Halo! Untuk ${product.name} (${product.brand}), harga jualnya Rp${product.sellingPrice.toLocaleString('id-ID')} dengan kondisi ${product.conditionGrade} (${product.conditionScore}/100). ${stockText}`;

        if (q.includes('ukuran') || q.includes('size')) {
          reply = `Ukuran yang tercantum untuk ${product.name} adalah ${product.attributes.size || 'belum tercantum di deskripsi'}. ${stockText}`;
        } else if (q.includes('bahan') || q.includes('material')) {
          reply = `Material produk ini adalah ${product.attributes.material || 'belum dirinci di deskripsi'} dengan lama pemakaian sekitar ${product.usageLabel}.`;
        } else if (q.includes('minus') || q.includes('kondisi') || q.includes('cacat')) {
          reply = `Skor kondisinya ${product.conditionScore}/100 (${product.conditionGrade}). Catatan: ${product.conditionNotes}`;
        } else if (q.includes('nego') || q.includes('harga')) {
          reply = `Harga yang terpasang Rp${product.sellingPrice.toLocaleString('id-ID')} (rentang rekomendasi sistem ReWear Rp${product.priceMin.toLocaleString('id-ID')} – Rp${product.priceMax.toLocaleString('id-ID')}).`;
        }

        return res.json({
          reply,
          mode: 'rule_fallback',
        });
      }

      const result = await generateProductChatReply({
        question: question.trim(),
        history,
        product: {
          name: product.name,
          brand: product.brand,
          category: product.category,
          subCategory: product.subCategory,
          sellingPrice: product.sellingPrice,
          stock: product.stock,
          status: product.status,
          usageLabel: product.usageLabel,
          conditionScore: product.conditionScore,
          conditionGrade: product.conditionGrade,
          conditionNotes: product.conditionNotes,
          conditionDetails: product.conditionDetails,
          description: product.description,
          sellerName: product.sellerName,
          attributes: product.attributes as Record<string, string | undefined>,
          priceMin: product.priceMin,
          priceMax: product.priceMax,
        },
      });

      res.json(result);
    } catch (error: any) {
      console.error('Error in /api/ai/chat:', error);
      res.status(502).json({
        error: error.message || 'Gagal menghubungi asisten produk.',
      });
    }
  });

  // Buyer-to-Seller Direct Messaging Routes (Persisted in PostgreSQL & Routed to Seller Dashboard)
  app.get('/api/products/:id/messages', async (req, res) => {
    try {
      const productId = Number(req.params.id);
      if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({ error: 'ID produk tidak valid.' });
      }

      let buyerUid = String(req.query.buyerUid || '').trim();
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const decoded = await adminAuth.verifyIdToken(
            authHeader.split('Bearer ')[1],
          );
          buyerUid = decoded.uid;
        } catch {
          // Fall back to query buyerUid if token expired
        }
      }

      if (!buyerUid) {
        return res.json({ messages: [] });
      }

      const rows = await listProductMessagesForThread(productId, buyerUid);
      res.json({ messages: rows });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/products/:id/messages', async (req, res) => {
    try {
      const productId = Number(req.params.id);
      if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({ error: 'ID produk tidak valid.' });
      }

      const { message, buyerName, buyerUid: clientBuyerUid } = req.body as {
        message: string;
        buyerName?: string;
        buyerUid?: string;
      };

      if (!message || !message.trim()) {
        return res
          .status(400)
          .json({ error: 'Pesan tidak boleh kosong.' });
      }

      let resolvedBuyerUid = String(clientBuyerUid || '').trim();
      let resolvedBuyerName = String(buyerName || '').trim() || 'Calon Pembeli';

      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const decoded = await adminAuth.verifyIdToken(
            authHeader.split('Bearer ')[1],
          );
          resolvedBuyerUid = decoded.uid;
          const profile = await getUserByUid(decoded.uid);
          resolvedBuyerName =
            profile?.name ||
            decoded.name ||
            decoded.email?.split('@')[0] ||
            resolvedBuyerName;
        } catch {
          // Use client fallback if token missing/invalid
        }
      }

      if (!resolvedBuyerUid) {
        resolvedBuyerUid = `guest_${Date.now()}`;
      }

      const created = await createBuyerMessage({
        productId,
        buyerUid: resolvedBuyerUid,
        buyerName: resolvedBuyerName,
        message: message.trim(),
      });

      res.status(201).json(created);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get('/api/seller/messages', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rows = await listSellerInboxMessages(req.user!.uid);
      res.json({ messages: rows });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/seller/messages/reply', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { productId, buyerUid, message } = req.body as {
        productId: number;
        buyerUid: string;
        message: string;
      };
      if (!productId || !buyerUid || !message?.trim()) {
        return res.status(400).json({
          error: 'Produk, penerima, dan isi balasan wajib diisi.',
        });
      }

      const reply = await createSellerReply({
        productId: Number(productId),
        sellerUid: req.user!.uid,
        buyerUid: String(buyerUid),
        message: message.trim(),
      });

      if (!reply) {
        return res.status(404).json({
          error: 'Produk tidak ditemukan atau Anda bukan penjual produk ini.',
        });
      }

      res.status(201).json({ message: reply });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Protected User Profile Routes
  app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = await getUserByUid(req.user!.uid);
      res.json({ user });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put('/api/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { name, role, phone, province, city, district, postalCode, address } =
        req.body;
      const updated = await updateUserProfile(req.user!.uid, {
        name,
        role,
        phone,
        province,
        city,
        district,
        postalCode,
        address,
      });
      res.json({ user: updated });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Protected Seller Product Management Routes
  app.get('/api/seller/products', requireAuth, async (req: AuthRequest, res) => {
    try {
      const items = await listSellerProducts(req.user!.uid);
      res.json({ products: items });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/products', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body;
      if (!body.name || !body.category || !body.sellingPrice) {
        return res.status(400).json({
          error: 'Nama produk, kategori, dan harga jual wajib diisi.',
        });
      }

      const userProfile = await getUserByUid(req.user!.uid);
      const sellerName =
        userProfile?.name ||
        req.user!.name ||
        req.user!.email?.split('@')[0] ||
        'Penjual ReWear';

      const created = await createProduct({
        sellerUid: req.user!.uid,
        sellerName,
        name: String(body.name).trim(),
        category: String(body.category),
        subCategory: String(body.subCategory || body.category),
        brand: String(body.brand || 'Tanpa Merek'),
        photos: Array.isArray(body.photos) ? body.photos : [],
        videoUrl: String(body.videoUrl || ''),
        illustrationPreset: String(body.illustrationPreset || ''),
        initialPrice: Number(body.initialPrice) || Number(body.sellingPrice),
        usageMonths: Number(body.usageMonths) || 6,
        usageLabel: String(body.usageLabel || `${body.usageMonths || 6} bulan`),
        description: String(body.description || ''),
        attributes: body.attributes || {},
        conditionScore: Number(body.conditionScore) || 80,
        conditionGrade: String(body.conditionGrade || 'Sangat Baik'),
        conditionDetails: Array.isArray(body.conditionDetails)
          ? body.conditionDetails
          : [],
        conditionNotes: String(body.conditionNotes || ''),
        analysisMode: String(body.analysisMode || 'rule_simulation'),
        priceMin: Number(body.priceMin) || Number(body.sellingPrice),
        priceMax: Number(body.priceMax) || Number(body.sellingPrice),
        priceSuggested: Number(body.priceSuggested) || Number(body.sellingPrice),
        sellingPrice: Number(body.sellingPrice),
        priceExplanation: String(body.priceExplanation || ''),
      });

      res.status(201).json({ product: created });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.patch('/api/products/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const updated = await updateSellerProduct(id, req.user!.uid, req.body);
      if (!updated) {
        return res.status(404).json({
          error: 'Produk tidak ditemukan atau Anda tidak memiliki akses.',
        });
      }
      res.json({ product: updated });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete('/api/products/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const deleted = await deleteSellerProduct(id, req.user!.uid);
      if (!deleted) {
        return res.status(404).json({
          error: 'Produk tidak ditemukan atau Anda tidak memiliki akses.',
        });
      }
      res.json({ deleted: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Protected Favorites Routes
  app.get('/api/favorites', requireAuth, async (req: AuthRequest, res) => {
    try {
      const items = await listUserFavorites(req.user!.uid);
      res.json({ favorites: items });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/favorites/:productId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const productId = Number(req.params.productId);
      const result = await toggleFavorite(req.user!.uid, productId);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Protected Cart Routes
  app.get('/api/cart', requireAuth, async (req: AuthRequest, res) => {
    try {
      const items = await getUserCart(req.user!.uid);
      res.json({ items });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/cart', requireAuth, async (req: AuthRequest, res) => {
    try {
      const productId = Number(req.body.productId);
      const added = await addToCart(req.user!.uid, productId);
      res.status(201).json({ item: added });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete('/api/cart/:productId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const productId = Number(req.params.productId);
      await removeFromCart(req.user!.uid, productId);
      res.json({ removed: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Protected Orders & Shipping Routes
  app.get('/api/orders', requireAuth, async (req: AuthRequest, res) => {
    try {
      const allOrders = await listOrdersForUser(req.user!.uid);
      const buyerOrders = allOrders.filter((o) => o.buyerUid === req.user!.uid);
      const sellerOrders = allOrders.filter((o) => o.sellerUid === req.user!.uid);
      res.json({ buyerOrders, sellerOrders });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/orders', requireAuth, async (req: AuthRequest, res) => {
    try {
      const {
        productIds,
        recipientName,
        recipientPhone,
        province,
        city,
        district,
        postalCode,
        fullAddress,
        buyerNote = '',
        shippingService = 'Reguler',
        paymentMethod = 'QRIS',
      } = req.body;

      if (
        !Array.isArray(productIds) ||
        productIds.length === 0 ||
        !recipientName ||
        !recipientPhone ||
        !province ||
        !city ||
        !district ||
        !postalCode ||
        !fullAddress
      ) {
        return res.status(400).json({
          error: 'Lengkapi seluruh data penerima dan pilih minimal satu produk.',
        });
      }

      const shippingTier =
        SHIPPING_OPTIONS.find((opt) => opt.id === shippingService) ||
        SHIPPING_OPTIONS[1];

      const userProfile = await getUserByUid(req.user!.uid);
      const buyerName =
        userProfile?.name ||
        req.user!.name ||
        req.user!.email?.split('@')[0] ||
        recipientName;

      const created = await createSimulatedOrder({
        buyerUid: req.user!.uid,
        buyerName,
        productIds: productIds.map(Number),
        recipientName: String(recipientName).trim(),
        recipientPhone: String(recipientPhone).trim(),
        province: String(province).trim(),
        city: String(city).trim(),
        district: String(district).trim(),
        postalCode: String(postalCode).trim(),
        fullAddress: String(fullAddress).trim(),
        buyerNote: String(buyerNote).trim(),
        shippingService: shippingTier.id,
        shippingEta: shippingTier.eta,
        shippingCost: shippingTier.cost,
        paymentMethod: paymentMethod === 'COD' ? 'COD' : 'QRIS',
      });

      res.status(201).json({ orders: created });
    } catch (error: any) {
      res.status(400).json({
        error: error.message || 'Gagal menyelesaikan pesanan.',
      });
    }
  });

  app.patch('/api/orders/:id/seller', requireAuth, async (req: AuthRequest, res) => {
    try {
      const orderId = Number(req.params.id);
      const updated = await updateOrderBySeller(orderId, req.user!.uid, req.body);
      if (!updated) {
        return res.status(404).json({
          error: 'Pesanan tidak ditemukan atau Anda bukan penjual pesanan ini.',
        });
      }
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post(
    '/api/orders/:id/confirm-received',
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const orderId = Number(req.params.id);
        const { rating = 5, review = '' } = req.body;
        const result = await confirmOrderReceivedByBuyer(
          orderId,
          req.user!.uid,
          Number(rating),
          String(review),
        );
        if (!result) {
          return res.status(404).json({
            error: 'Pesanan tidak ditemukan atau Anda bukan pembeli pesanan ini.',
          });
        }
        res.json(result);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ReWear server listening on http://localhost:${PORT}`);
  });
}

startServer();
