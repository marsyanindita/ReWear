import { and, desc, eq, or } from 'drizzle-orm';
import { db } from './index.ts';
import {
  ProductSnapshot,
  ShippingTimelineEntry,
  cartItems,
  orders,
  products,
  shippings,
  transactions,
} from './schema.ts';

export async function getUserCart(buyerUid: string) {
  try {
    return await db
      .select({
        cartItemId: cartItems.id,
        quantity: cartItems.quantity,
        product: products,
      })
      .from(cartItems)
      .innerJoin(products, eq(cartItems.productId, products.id))
      .where(eq(cartItems.buyerUid, buyerUid))
      .orderBy(desc(cartItems.createdAt));
  } catch (error) {
    console.error('Database error in getUserCart:', error);
    throw new Error('Gagal memuat keranjang belanja.', { cause: error });
  }
}

export async function addToCart(buyerUid: string, productId: number) {
  try {
    const prod = await db
      .select()
      .from(products)
      .where(eq(products.id, productId));
    if (!prod[0]) {
      throw new Error('Produk tidak ditemukan.');
    }
    if (prod[0].status !== 'published' || prod[0].stock <= 0) {
      throw new Error('Produk ini sudah terjual atau tidak tersedia.');
    }

    const existing = await db
      .select()
      .from(cartItems)
      .where(
        and(eq(cartItems.buyerUid, buyerUid), eq(cartItems.productId, productId)),
      );
    if (existing.length > 0) {
      return existing[0];
    }

    const inserted = await db
      .insert(cartItems)
      .values({
        buyerUid,
        productId,
        quantity: 1,
      })
      .returning();
    return inserted[0];
  } catch (error: any) {
    if (error?.message?.includes('terjual') || error?.message?.includes('ditemukan')) {
      throw error;
    }
    console.error('Database error in addToCart:', error);
    throw new Error('Gagal menambahkan produk ke keranjang.', { cause: error });
  }
}

export async function removeFromCart(buyerUid: string, productId: number) {
  try {
    await db
      .delete(cartItems)
      .where(
        and(eq(cartItems.buyerUid, buyerUid), eq(cartItems.productId, productId)),
      );
    return { removed: true };
  } catch (error) {
    console.error('Database error in removeFromCart:', error);
    throw new Error('Gagal menghapus produk dari keranjang.', { cause: error });
  }
}

export async function createSimulatedOrder(input: {
  buyerUid: string;
  buyerName: string;
  productIds: number[];
  recipientName: string;
  recipientPhone: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  fullAddress: string;
  buyerNote: string;
  shippingService: string;
  shippingEta: string;
  shippingCost: number;
  paymentMethod: 'QRIS' | 'COD';
}) {
  try {
    return await db.transaction(async (tx) => {
      const createdOrders = [];
      const shippingPerItem =
        input.productIds.length > 1
          ? Math.round(input.shippingCost / input.productIds.length)
          : input.shippingCost;

      for (let i = 0; i < input.productIds.length; i++) {
        const productId = input.productIds[i];
        const prodRows = await tx
          .select()
          .from(products)
          .where(eq(products.id, productId));
        const prod = prodRows[0];

        if (!prod) {
          throw new Error(`Produk #${productId} tidak ditemukan.`);
        }
        if (prod.status !== 'published' || prod.stock <= 0) {
          throw new Error(
            `Produk "${prod.name}" sudah terjual atau tidak tersedia.`,
          );
        }

        // Lock stock atomically so no duplicate purchase occurs
        const updatedProd = await tx
          .update(products)
          .set({
            status: 'sold',
            stock: 0,
            updatedAt: new Date(),
          })
          .where(and(eq(products.id, productId), eq(products.stock, 1)))
          .returning();

        if (!updatedProd[0]) {
          throw new Error(
            `Produk "${prod.name}" baru saja dibeli pengguna lain.`,
          );
        }

        const now = new Date();
        const randomCode = Math.floor(1000 + Math.random() * 9000);
        const orderNumber = `RW-${now.getFullYear()}${String(
          now.getMonth() + 1,
        ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${randomCode}`;
        const transactionNumber = `TRX-${now.getTime().toString().slice(-6)}-${randomCode}`;

        const snapshot: ProductSnapshot = {
          id: prod.id,
          name: prod.name,
          brand: prod.brand,
          category: prod.category,
          subCategory: prod.subCategory,
          photo: prod.photos[0] || '',
          sellingPrice: prod.sellingPrice,
          conditionGrade: prod.conditionGrade,
          conditionScore: prod.conditionScore,
          attributes: prod.attributes,
        };

        const itemShipping = i === 0 ? shippingPerItem : 0;
        const totalPayment = prod.sellingPrice + itemShipping;
        const paymentStatus =
          input.paymentMethod === 'QRIS'
            ? 'Menunggu Paket / Diproses (QRIS Simulasi)'
            : 'Menunggu Paket / Diproses (COD Simulasi)';

        const [order] = await tx
          .insert(orders)
          .values({
            orderNumber,
            buyerUid: input.buyerUid,
            buyerName: input.buyerName,
            sellerUid: prod.sellerUid,
            productId: prod.id,
            productSnapshot: snapshot,
            recipientName: input.recipientName,
            recipientPhone: input.recipientPhone,
            province: input.province,
            city: input.city,
            district: input.district,
            postalCode: input.postalCode,
            fullAddress: input.fullAddress,
            buyerNote: input.buyerNote,
            shippingService: input.shippingService,
            shippingEta: input.shippingEta,
            shippingCost: itemShipping,
            productSubtotal: prod.sellingPrice,
            totalPayment,
            paymentMethod: input.paymentMethod,
            paymentStatus,
            orderStatus: 'Menunggu Konfirmasi',
            isSimulated: true,
          })
          .returning();

        const initialTimeline: ShippingTimelineEntry[] = [
          {
            step: 'Pesanan dibuat',
            label: 'Pembayaran Simulasi Dikonfirmasi',
            timestamp: now.toISOString(),
            note: `Metode ${input.paymentMethod} (Simulasi). Menunggu konfirmasi penjual.`,
          },
        ];

        const [shipping] = await tx
          .insert(shippings)
          .values({
            orderId: order.id,
            courierName: 'Belum ditentukan',
            trackingNumber: '',
            estimatedDelivery: input.shippingEta,
            shippingStatus: 'Pesanan dibuat',
            timeline: initialTimeline,
          })
          .returning();

        const [transaction] = await tx
          .insert(transactions)
          .values({
            transactionNumber,
            orderId: order.id,
            buyerUid: input.buyerUid,
            sellerUid: prod.sellerUid,
            totalAmount: totalPayment,
            paymentMethod: input.paymentMethod,
            status: 'Diproses',
          })
          .returning();

        // Remove item from buyer's cart
        await tx
          .delete(cartItems)
          .where(
            and(
              eq(cartItems.buyerUid, input.buyerUid),
              eq(cartItems.productId, prod.id),
            ),
          );

        createdOrders.push({ order, shipping, transaction });
      }

      return createdOrders;
    });
  } catch (error: any) {
    if (error?.message?.includes('terjual') || error?.message?.includes('dibeli') || error?.message?.includes('ditemukan')) {
      throw error;
    }
    console.error('Database error in createSimulatedOrder:', error);
    throw new Error('Gagal memproses pesanan simulasi.', { cause: error });
  }
}

export async function listOrdersForUser(uid: string) {
  try {
    const orderRows = await db
      .select()
      .from(orders)
      .where(or(eq(orders.buyerUid, uid), eq(orders.sellerUid, uid)))
      .orderBy(desc(orders.createdAt));

    const enriched = await Promise.all(
      orderRows.map(async (order) => {
        const [shipping] = await db
          .select()
          .from(shippings)
          .where(eq(shippings.orderId, order.id));
        const [transaction] = await db
          .select()
          .from(transactions)
          .where(eq(transactions.orderId, order.id));
        return {
          ...order,
          shipping: shipping || null,
          transaction: transaction || null,
        };
      }),
    );

    return enriched;
  } catch (error) {
    console.error('Database error in listOrdersForUser:', error);
    throw new Error('Gagal memuat riwayat pesanan.', { cause: error });
  }
}

export async function updateOrderBySeller(
  orderId: number,
  sellerUid: string,
  payload: {
    orderStatus:
      | 'Dikonfirmasi'
      | 'Sedang Diproses'
      | 'Sedang Dikemas'
      | 'Dikirim'
      | 'Dalam Perjalanan';
    courierName?: string;
    trackingNumber?: string;
    note?: string;
  },
) {
  try {
    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(orders)
        .where(and(eq(orders.id, orderId), eq(orders.sellerUid, sellerUid)));

      if (!existing) {
        return null;
      }

      const [updatedOrder] = await tx
        .update(orders)
        .set({
          orderStatus: payload.orderStatus,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, orderId))
        .returning();

      const [existingShipping] = await tx
        .select()
        .from(shippings)
        .where(eq(shippings.orderId, orderId));

      const stepMap: Record<string, string> = {
        Dikonfirmasi: 'Pesanan dikonfirmasi',
        'Sedang Diproses': 'Pesanan sedang diproses',
        'Sedang Dikemas': 'Pesanan dikemas',
        Dikirim: 'Pesanan dikirim',
        'Dalam Perjalanan': 'Dalam perjalanan',
      };

      const timeline = existingShipping?.timeline ? [...existingShipping.timeline] : [];
      timeline.push({
        step: stepMap[payload.orderStatus] || payload.orderStatus,
        label: payload.orderStatus,
        timestamp: new Date().toISOString(),
        note:
          payload.note ||
          (payload.trackingNumber
            ? `Dikirim via ${payload.courierName || 'Kurir'} · Resi: ${payload.trackingNumber}`
            : `Status diperbarui oleh penjual menjadi ${payload.orderStatus}.`),
      });

      const [updatedShipping] = await tx
        .update(shippings)
        .set({
          courierName:
            payload.courierName || existingShipping?.courierName || 'Belum ditentukan',
          trackingNumber:
            payload.trackingNumber ?? existingShipping?.trackingNumber ?? '',
          shippingStatus: stepMap[payload.orderStatus] || payload.orderStatus,
          timeline,
          updatedAt: new Date(),
        })
        .where(eq(shippings.orderId, orderId))
        .returning();

      return { order: updatedOrder, shipping: updatedShipping };
    });
  } catch (error) {
    console.error('Database error in updateOrderBySeller:', error);
    throw new Error('Gagal memperbarui status pesanan.', { cause: error });
  }
}

export async function confirmOrderReceivedByBuyer(
  orderId: number,
  buyerUid: string,
  rating: number,
  review: string,
) {
  try {
    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(orders)
        .where(and(eq(orders.id, orderId), eq(orders.buyerUid, buyerUid)));

      if (!existing) return null;

      const now = new Date();
      const [updatedOrder] = await tx
        .update(orders)
        .set({
          orderStatus: 'Selesai',
          paymentStatus: 'Selesai (Simulasi)',
          updatedAt: now,
        })
        .where(eq(orders.id, orderId))
        .returning();

      const [existingShipping] = await tx
        .select()
        .from(shippings)
        .where(eq(shippings.orderId, orderId));

      const timeline = existingShipping?.timeline ? [...existingShipping.timeline] : [];
      timeline.push(
        {
          step: 'Pesanan diterima',
          label: 'Pesanan Diterima Pembeli',
          timestamp: now.toISOString(),
          note: review
            ? `Ulasan (${rating}/5): "${review}"`
            : `Pembeli mengonfirmasi barang diterima (${rating}/5).`,
        },
        {
          step: 'Transaksi selesai',
          label: 'Transaksi Selesai',
          timestamp: now.toISOString(),
          note: 'Transaksi preloved selesai dan tercatat dalam riwayat.',
        },
      );

      const [updatedShipping] = await tx
        .update(shippings)
        .set({
          shippingStatus: 'Transaksi selesai',
          timeline,
          updatedAt: now,
        })
        .where(eq(shippings.orderId, orderId))
        .returning();

      const [updatedTx] = await tx
        .update(transactions)
        .set({
          status: 'Selesai',
          buyerRating: Math.max(1, Math.min(5, Math.round(rating))),
          buyerReview: review || '',
          completedAt: now,
        })
        .where(eq(transactions.orderId, orderId))
        .returning();

      return {
        order: updatedOrder,
        shipping: updatedShipping,
        transaction: updatedTx,
      };
    });
  } catch (error) {
    console.error('Database error in confirmOrderReceivedByBuyer:', error);
    throw new Error('Gagal mengonfirmasi penerimaan barang.', { cause: error });
  }
}
