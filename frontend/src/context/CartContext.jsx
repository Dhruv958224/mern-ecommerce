import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import cartService from '../services/cartService';
import useAuth from '../hooks/useAuth';

export const CartContext = createContext(null);

const EMPTY = {
  items: [],
  summary: { itemCount: 0, subtotal: 0, mrpTotal: 0, savings: 0, hasIssues: false },
};

export function CartProvider({ children }) {
  const { user } = useAuth();
  const userId = user?._id;

  const [cart, setCart] = useState(EMPTY);
  const [loading, setLoading] = useState(true);

  // Load the cart when someone logs in; reset it when they log out
  useEffect(() => {
    let active = true;

    if (!userId) {
      setCart(EMPTY);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    cartService
      .get()
      .then((data) => active && setCart(data.cart))
      .catch(() => active && setCart(EMPTY))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [userId]);

  const refreshCart = useCallback(async () => {
    try {
      const data = await cartService.get();
      setCart(data.cart);
    } catch {
      setCart(EMPTY);
    }
  }, []);

  const addItem = useCallback(async (productId, { quantity = 1, size = '', color = '' } = {}) => {
    const data = await cartService.add({ productId, quantity, size, color });
    setCart(data.cart);
    return data;
  }, []);

  const updateQuantity = useCallback(async (itemId, quantity) => {
    const data = await cartService.update(itemId, quantity);
    setCart(data.cart);
  }, []);

  const removeItem = useCallback(async (itemId) => {
    const data = await cartService.remove(itemId);
    setCart(data.cart);
  }, []);

  const clearCart = useCallback(async () => {
    const data = await cartService.clear();
    setCart(data.cart);
  }, []);

  const value = useMemo(
    () => ({
      items: cart.items,
      summary: cart.summary,
      loading,
      refreshCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [cart, loading, refreshCart, addItem, updateQuantity, removeItem, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}