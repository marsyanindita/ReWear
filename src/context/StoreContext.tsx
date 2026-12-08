import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { OrderRecord, ProductRecord } from '../types';
import { useAuth } from './AuthContext';

const HERO_IMAGE_PREF_KEY = 'rewear_hero_image_pref';
const DEFAULT_HERO_IMAGE = '/src/assets/images/hero_rewear_editorial_1796717791488.jpg';

interface StoreContextValue {
  products: ProductRecord[];
  productsLoading: boolean;
  productsError: string | null;
  cart: ProductRecord[];
  favoriteIds: number[];
  buyerOrders: OrderRecord[];
  sellerOrders: OrderRecord[];
  heroImage: string;
  setHeroImage: (url: string) => void;
  resetHeroImage: () => void;
  refreshProducts: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  addToCart: (product: ProductRecord) => Promise<{ ok: boolean; message: string }>;
  removeFromCart: (productId: number) => Promise<void>;
  toggleFavorite: (productId: number) => Promise<{ ok: boolean; message: string }>;
  clearCartItems: (productIds: number[]) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { firebaseUser, authReady, apiFetch } = useAuth();
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [cart, setCart] = useState<ProductRecord[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [buyerOrders, setBuyerOrders] = useState<OrderRecord[]>([]);
  const [sellerOrders, setSellerOrders] = useState<OrderRecord[]>([]);
  const [heroImage, setHeroImageState] = useState<string>(() => {
    try {
      return localStorage.getItem(HERO_IMAGE_PREF_KEY) || DEFAULT_HERO_IMAGE;
    } catch {
      return DEFAULT_HERO_IMAGE;
    }
  });

  const setHeroImage = useCallback((url: string) => {
    setHeroImageState(url);
    try {
      localStorage.setItem(HERO_IMAGE_PREF_KEY, url);
    } catch {
      // Ignore storage quota errors for UI preference
    }
  }, []);

  const resetHeroImage = useCallback(() => {
    setHeroImageState(DEFAULT_HERO_IMAGE);
    try {
      localStorage.removeItem(HERO_IMAGE_PREF_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const refreshProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductsError(null);
    try {
      const res = await fetch('/api/products');
      if (!res.ok) {
        throw new Error('Gagal memuat katalog produk dari server.');
      }
      const data = await res.json();
      setProducts(data.products || []);
    } catch (err: any) {
      setProductsError(err.message || 'Gagal memuat katalog produk.');
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const refreshUserData = useCallback(async () => {
    if (!firebaseUser) {
      setFavoriteIds([]);
      setBuyerOrders([]);
      setSellerOrders([]);
      return;
    }
    try {
      const [cartRes, favRes, ordersRes] = await Promise.all([
        apiFetch('/api/cart'),
        apiFetch('/api/favorites'),
        apiFetch('/api/orders'),
      ]);
      if (cartRes.ok) {
        const cartData = await cartRes.json();
        const serverCartProducts: ProductRecord[] = (cartData.items || []).map(
          (i: any) => i.product,
        );
        setCart((prev) => {
          const merged = [...serverCartProducts];
          for (const localItem of prev) {
            if (
              localItem.status === 'published' &&
              localItem.stock > 0 &&
              !merged.some((m) => m.id === localItem.id)
            ) {
              merged.push(localItem);
            }
          }
          return merged;
        });
      }
      if (favRes.ok) {
        const favData = await favRes.json();
        setFavoriteIds(
          (favData.favorites || []).map((f: any) => f.product.id),
        );
      }
      if (ordersRes.ok) {
        const ordData = await ordersRes.json();
        setBuyerOrders(ordData.buyerOrders || []);
        setSellerOrders(ordData.sellerOrders || []);
      }
    } catch (err) {
      console.error('Failed to load user workspace data:', err);
    }
  }, [firebaseUser, apiFetch]);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  useEffect(() => {
    if (authReady) {
      refreshUserData();
    }
  }, [authReady, firebaseUser, refreshUserData]);

  const addToCart = useCallback(
    async (product: ProductRecord) => {
      if (product.status !== 'published' || product.stock <= 0) {
        return { ok: false, message: 'Produk ini sudah terjual.' };
      }
      if (cart.some((c) => c.id === product.id)) {
        return {
          ok: true,
          message: 'Produk sudah ada di keranjang belanja Anda.',
        };
      }

      if (firebaseUser) {
        const res = await apiFetch('/api/cart', {
          method: 'POST',
          body: JSON.stringify({ productId: product.id }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          return {
            ok: false,
            message: data.error || 'Gagal menambahkan ke keranjang.',
          };
        }
      }

      setCart((prev) => [product, ...prev]);
      return { ok: true, message: 'Produk ditambahkan ke keranjang belanja.' };
    },
    [cart, firebaseUser, apiFetch],
  );

  const removeFromCart = useCallback(
    async (productId: number) => {
      if (firebaseUser) {
        await apiFetch(`/api/cart/${productId}`, { method: 'DELETE' });
      }
      setCart((prev) => prev.filter((item) => item.id !== productId));
    },
    [firebaseUser, apiFetch],
  );

  const clearCartItems = useCallback((productIds: number[]) => {
    setCart((prev) => prev.filter((item) => !productIds.includes(item.id)));
  }, []);

  const toggleFavorite = useCallback(
    async (productId: number) => {
      if (!firebaseUser) {
        // Allow local quick-favorite for guests too, persisted in session state
        setFavoriteIds((prev) =>
          prev.includes(productId)
            ? prev.filter((id) => id !== productId)
            : [...prev, productId],
        );
        return {
          ok: true,
          message: 'Status favorit diperbarui (masuk untuk sinkronisasi akun).',
        };
      }
      const res = await apiFetch(`/api/favorites/${productId}`, {
        method: 'POST',
      });
      if (!res.ok) {
        return { ok: false, message: 'Gagal memperbarui favorit.' };
      }
      const data = await res.json();
      setFavoriteIds((prev) =>
        data.favorited
          ? Array.from(new Set([...prev, productId]))
          : prev.filter((id) => id !== productId),
      );
      return {
        ok: true,
        message: data.favorited
          ? 'Disimpan ke daftar favorit.'
          : 'Dihapus dari daftar favorit.',
      };
    },
    [firebaseUser, apiFetch],
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        productsLoading,
        productsError,
        cart,
        favoriteIds,
        buyerOrders,
        sellerOrders,
        heroImage,
        setHeroImage,
        resetHeroImage,
        refreshProducts,
        refreshUserData,
        addToCart,
        removeFromCart,
        toggleFavorite,
        clearCartItems,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
