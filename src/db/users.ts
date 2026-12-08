import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, name: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        name,
        role: 'keduanya',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || undefined,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database error in getOrCreateUser:', error);
    const existing = await db.select().from(users).where(eq(users.uid, uid));
    if (existing[0]) return existing[0];
    throw new Error('Gagal menyinkronkan profil pengguna.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const result = await db.select().from(users).where(eq(users.uid, uid));
    return result[0] || null;
  } catch (error) {
    console.error('Database error in getUserByUid:', error);
    throw new Error('Gagal memuat profil pengguna.', { cause: error });
  }
}

export async function updateUserProfile(
  uid: string,
  payload: {
    name?: string;
    role?: string;
    phone?: string;
    province?: string;
    city?: string;
    district?: string;
    postalCode?: string;
    address?: string;
  },
) {
  try {
    const result = await db
      .update(users)
      .set(payload)
      .where(eq(users.uid, uid))
      .returning();
    return result[0] || null;
  } catch (error) {
    console.error('Database error in updateUserProfile:', error);
    throw new Error('Gagal memperbarui profil pengguna.', { cause: error });
  }
}
