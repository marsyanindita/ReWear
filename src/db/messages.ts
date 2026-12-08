import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { productMessages, products } from './schema.ts';

export async function listProductMessagesForThread(
  productId: number,
  buyerUid: string,
) {
  try {
    return await db
      .select()
      .from(productMessages)
      .where(
        and(
          eq(productMessages.productId, productId),
          eq(productMessages.buyerUid, buyerUid),
        ),
      )
      .orderBy(asc(productMessages.createdAt));
  } catch (error) {
    console.error('Database error in listProductMessagesForThread:', error);
    throw new Error('Gagal memuat riwayat pesan produk.', { cause: error });
  }
}

export async function createBuyerMessage(input: {
  productId: number;
  buyerUid: string;
  buyerName: string;
  message: string;
}) {
  try {
    const [prod] = await db
      .select()
      .from(products)
      .where(eq(products.id, input.productId));

    if (!prod) {
      throw new Error('Produk tidak ditemukan.');
    }

    const [inserted] = await db
      .insert(productMessages)
      .values({
        productId: prod.id,
        sellerUid: prod.sellerUid,
        buyerUid: input.buyerUid,
        buyerName: input.buyerName,
        senderRole: 'buyer',
        message: input.message,
        isReadBySeller: false,
      })
      .returning();

    return {
      message: inserted,
      sellerName: prod.sellerName,
      sellerUid: prod.sellerUid,
    };
  } catch (error: any) {
    if (error?.message?.includes('tidak ditemukan')) {
      throw error;
    }
    console.error('Database error in createBuyerMessage:', error);
    throw new Error('Gagal mengirim pesan ke penjual.', { cause: error });
  }
}

export async function listSellerInboxMessages(sellerUid: string) {
  try {
    const rows = await db
      .select({
        msg: productMessages,
        productName: products.name,
        productPhoto: products.photos,
        productPrice: products.sellingPrice,
      })
      .from(productMessages)
      .innerJoin(products, eq(productMessages.productId, products.id))
      .where(eq(productMessages.sellerUid, sellerUid))
      .orderBy(desc(productMessages.createdAt));

    return rows.map((r) => ({
      id: r.msg.id,
      productId: r.msg.productId,
      productName: r.productName,
      productPhoto: r.productPhoto?.[0] || '',
      productPrice: r.productPrice,
      sellerUid: r.msg.sellerUid,
      buyerUid: r.msg.buyerUid,
      buyerName: r.msg.buyerName,
      senderRole: r.msg.senderRole as 'buyer' | 'seller',
      message: r.msg.message,
      isReadBySeller: r.msg.isReadBySeller,
      createdAt: r.msg.createdAt,
    }));
  } catch (error) {
    console.error('Database error in listSellerInboxMessages:', error);
    throw new Error('Gagal memuat kotak masuk pesan penjual.', { cause: error });
  }
}

export async function createSellerReply(input: {
  productId: number;
  sellerUid: string;
  buyerUid: string;
  message: string;
}) {
  try {
    const [prod] = await db
      .select()
      .from(products)
      .where(
        and(
          eq(products.id, input.productId),
          eq(products.sellerUid, input.sellerUid),
        ),
      );

    if (!prod) {
      return null;
    }

    // Look up existing buyer name from thread
    const existingThread = await db
      .select()
      .from(productMessages)
      .where(
        and(
          eq(productMessages.productId, input.productId),
          eq(productMessages.buyerUid, input.buyerUid),
        ),
      )
      .limit(1);

    const buyerName = existingThread[0]?.buyerName || 'Pembeli ReWear';

    const [inserted] = await db
      .insert(productMessages)
      .values({
        productId: prod.id,
        sellerUid: input.sellerUid,
        buyerUid: input.buyerUid,
        buyerName,
        senderRole: 'seller',
        message: input.message,
        isReadBySeller: true,
      })
      .returning();

    await db
      .update(productMessages)
      .set({ isReadBySeller: true })
      .where(
        and(
          eq(productMessages.productId, input.productId),
          eq(productMessages.sellerUid, input.sellerUid),
          eq(productMessages.buyerUid, input.buyerUid),
        ),
      );

    return inserted;
  } catch (error) {
    console.error('Database error in createSellerReply:', error);
    throw new Error('Gagal mengirim balasan ke pembeli.', { cause: error });
  }
}
