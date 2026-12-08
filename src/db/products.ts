import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import {
  ConditionAspectResult,
  ProductAttributes,
  favorites,
  products,
} from './schema.ts';

export async function listActiveProducts() {
  try {
    return await db
      .select()
      .from(products)
      .where(inArray(products.status, ['published', 'sold']))
      .orderBy(asc(products.status), desc(products.createdAt));
  } catch (error) {
    console.error('Database error in listActiveProducts:', error);
    throw new Error('Gagal memuat katalog produk dari database.', {
      cause: error,
    });
  }
}

export async function listSellerProducts(sellerUid: string) {
  try {
    return await db
      .select()
      .from(products)
      .where(eq(products.sellerUid, sellerUid))
      .orderBy(desc(products.createdAt));
  } catch (error) {
    console.error('Database error in listSellerProducts:', error);
    throw new Error('Gagal memuat daftar produk penjual.', { cause: error });
  }
}

export async function getProductById(id: number) {
  try {
    const result = await db.select().from(products).where(eq(products.id, id));
    return result[0] || null;
  } catch (error) {
    console.error('Database error in getProductById:', error);
    throw new Error('Gagal memuat detail produk.', { cause: error });
  }
}

export async function createProduct(input: {
  sellerUid: string;
  sellerName: string;
  name: string;
  category: string;
  subCategory: string;
  brand: string;
  photos: string[];
  videoUrl?: string;
  illustrationPreset?: string;
  initialPrice: number;
  usageMonths: number;
  usageLabel: string;
  description: string;
  attributes: ProductAttributes;
  conditionScore: number;
  conditionGrade: string;
  conditionDetails: ConditionAspectResult[];
  conditionNotes: string;
  analysisMode: string;
  priceMin: number;
  priceMax: number;
  priceSuggested: number;
  sellingPrice: number;
  priceExplanation: string;
}) {
  try {
    const result = await db
      .insert(products)
      .values({
        sellerUid: input.sellerUid,
        sellerName: input.sellerName,
        name: input.name,
        category: input.category,
        subCategory: input.subCategory,
        brand: input.brand || 'Tanpa Merek',
        photos: input.photos,
        videoUrl: input.videoUrl || '',
        illustrationPreset: input.illustrationPreset || '',
        initialPrice: input.initialPrice,
        usageMonths: input.usageMonths,
        usageLabel: input.usageLabel,
        description: input.description,
        attributes: input.attributes,
        conditionScore: input.conditionScore,
        conditionGrade: input.conditionGrade,
        conditionDetails: input.conditionDetails,
        conditionNotes: input.conditionNotes,
        analysisMode: input.analysisMode,
        priceMin: input.priceMin,
        priceMax: input.priceMax,
        priceSuggested: input.priceSuggested,
        sellingPrice: input.sellingPrice,
        priceExplanation: input.priceExplanation,
        status: 'published',
        stock: 1,
        isDemo: false,
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database error in createProduct:', error);
    throw new Error('Gagal mempublikasikan produk ke database.', {
      cause: error,
    });
  }
}

export async function updateSellerProduct(
  productId: number,
  sellerUid: string,
  updates: {
    name?: string;
    brand?: string;
    description?: string;
    sellingPrice?: number;
    status?: string;
    photos?: string[];
    illustrationPreset?: string;
    attributes?: ProductAttributes;
  },
) {
  try {
    const result = await db
      .update(products)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(and(eq(products.id, productId), eq(products.sellerUid, sellerUid)))
      .returning();

    return result[0] || null;
  } catch (error) {
    console.error('Database error in updateSellerProduct:', error);
    throw new Error('Gagal memperbarui produk.', { cause: error });
  }
}

export async function deleteSellerProduct(productId: number, sellerUid: string) {
  try {
    const result = await db
      .delete(products)
      .where(and(eq(products.id, productId), eq(products.sellerUid, sellerUid)))
      .returning();
    return result[0] || null;
  } catch (error) {
    console.error('Database error in deleteSellerProduct:', error);
    throw new Error('Gagal menghapus produk.', { cause: error });
  }
}

export async function listUserFavorites(userUid: string) {
  try {
    const rows = await db
      .select({
        favoriteId: favorites.id,
        product: products,
      })
      .from(favorites)
      .innerJoin(products, eq(favorites.productId, products.id))
      .where(eq(favorites.userUid, userUid));
    return rows;
  } catch (error) {
    console.error('Database error in listUserFavorites:', error);
    throw new Error('Gagal memuat daftar favorit.', { cause: error });
  }
}

export async function toggleFavorite(userUid: string, productId: number) {
  try {
    const existing = await db
      .select()
      .from(favorites)
      .where(
        and(eq(favorites.userUid, userUid), eq(favorites.productId, productId)),
      );

    if (existing.length > 0) {
      await db.delete(favorites).where(eq(favorites.id, existing[0].id));
      return { favorited: false };
    }

    await db.insert(favorites).values({ userUid, productId });
    return { favorited: true };
  } catch (error) {
    console.error('Database error in toggleFavorite:', error);
    throw new Error('Gagal memperbarui status favorit.', { cause: error });
  }
}
