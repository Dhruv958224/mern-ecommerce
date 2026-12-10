import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import wishlistService from '../services/wishlistService';
import useAuth from '../hooks/useAuth';

export const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const userId = user?._id;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    if (!userId) {
      setProducts([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    wishlistService
      .get()
      .then((data) => active && setProducts(data.products))
      .catch(() => active && setProducts([]))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [userId]);

  const ids = useMemo(() => new Set(products.map((p) => p._id)), [products]);

  const isWishlisted = useCallback((productId) => ids.has(productId), [ids]);

  const add = useCallback(async (productId) => {
    const data = await wishlistService.add(productId);
    setProducts(data.products);
  }, []);

  const remove = useCallback(async (productId) => {
    const data = await wishlistService.remove(productId);
    setProducts(data.products);
  }, []);

  // Returns true if the product was added, false if it was removed
  const toggle = useCallback(
    async (productId) => {
      if (ids.has(productId)) {
        await remove(productId);
        return false;
      }
      await add(productId);
      return true;
    },
    [ids, add, remove]
  );

  const value = useMemo(
    () => ({ products, loading, isWishlisted, add, remove, toggle }),
    [products, loading, isWishlisted, add, remove, toggle]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}