import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase.js';
import { defaultSettings } from '../data/demo.js';

const AppContext = createContext(null);

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch (error) {
    console.warn(`Impossible de lire le stockage local « ${key} »:`, error);
    return fallback;
  }
}

function readTheme() {
  try {
    const savedTheme = localStorage.getItem('matadi-theme');
    return savedTheme === 'light' ? 'light' : 'dark';
  } catch (error) {
    console.warn('Impossible de lire le thème enregistré :', error);
    return 'light';
  }
}

export function AppProvider({ children }) {
  const [currency, setCurrency] = useState(() => localStorage.getItem('matadi-currency') || 'CDF');
  const [theme, setTheme] = useState(readTheme);
  const [cart, setCart] = useState(() => readStorage('matadi-cart', []));
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(() => isSupabaseConfigured ? null : readStorage('matadi-demo-profile', null));
  const [settings, setSettings] = useState(defaultSettings);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);

  const loadProfile = useCallback(async (user) => {
    if (!user || !supabase) {
      setProfile(null);
      return;
    }
    const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).single();
    if (error) throw error;
    setProfile(data);
    return data;
  }, []);

  useEffect(() => {
    localStorage.setItem('matadi-currency', currency);
  }, [currency]);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('matadi-theme', theme);
    } catch (error) {
      console.warn('Impossible d’enregistrer le thème :', error);
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('matadi-cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    supabase.auth.getSession().then(async ({ data, error }) => {
      if (error) throw error;
      if (!active) return;
      setSession(data.session);
      if (data.session?.user) await loadProfile(data.session.user);
      else setProfile(null);
      if (active) setAuthReady(true);
    }).catch((error) => {
      console.error('Impossible de charger la session Supabase:', error);
      if (active) setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setAuthReady(true);
      } else {
        setAuthReady(false);
        try {
          await loadProfile(nextSession.user);
        } catch (error) {
          console.error('Impossible de charger le profil:', error);
        } finally {
          setAuthReady(true);
        }
      }
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    supabase.from('app_settings').select('usd_to_cdf_rate,homepage_banner_url').eq('id', 1).single()
      .then(({ data, error }) => {
        if (error) throw error;
        if (active && data) setSettings((current) => ({
          ...current,
          usd_to_cdf_rate: Number(data.usd_to_cdf_rate),
          homepage_banner_url: data.homepage_banner_url || defaultSettings.homepage_banner_url
        }));
      })
      .catch((error) => console.error('Impossible de charger le taux de change:', error));
    supabase.from('delivery_zones').select('*').then(({ data, error }) => {
      if (error) throw error;
      if (active && data?.length) setSettings((current) => ({ ...current, delivery_zones: data }));
    }).catch((error) => console.error('Impossible de charger les zones de livraison:', error));
    return () => { active = false; };
  }, []);

  const addToCart = useCallback((product) => {
    setCart((items) => {
      const current = items.find((item) => item.id === product.id);
      if (current) {
        return items.map((item) => item.id === product.id
          ? { ...item, quantity: Math.min(item.quantity + 1, product.stock_qty) }
          : item);
      }
      return [...items, { ...product, quantity: 1 }];
    });
  }, []);

  const updateQuantity = useCallback((id, quantity) => {
    if (quantity <= 0) setCart((items) => items.filter((item) => item.id !== id));
    else setCart((items) => items.map((item) => item.id === id
      ? { ...item, quantity: Math.min(quantity, item.stock_qty) }
      : item));
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    if (!supabase) throw new Error('Supabase n’est pas configuré.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setSession(data.session);
    const signedInProfile = await loadProfile(data.user);
    return signedInProfile;
  }, [loadProfile]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) throw new Error('Supabase n’est pas configuré.');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: { prompt: 'select_account' }
      }
    });
    if (error) throw error;
  }, []);

  const signUp = useCallback(async ({ email, password, full_name, phone, neighborhood, requested_role }) => {
    if (!supabase) throw new Error('Supabase n’est pas configuré.');
    const { data, error } = await supabase.auth.signUp({
      email, password, options: { data: { full_name, phone, neighborhood, requested_role } }
    });
    if (error) throw error;
    if (data.session) {
      setSession(data.session);
      await loadProfile(data.user);
    }
    return data;
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    }
    setSession(null);
    setProfile(null);
    localStorage.removeItem('matadi-demo-profile');
  }, []);

  const value = useMemo(() => ({
    currency, setCurrency, theme, setTheme, cart, setCart, addToCart, updateQuantity,
    session, profile, setProfile, settings, setSettings, signIn, signInWithGoogle, signUp, signOut,
    authReady, isSupabaseConfigured, isAuthenticated: Boolean(session || (!isSupabaseConfigured && profile))
  }), [currency, theme, cart, addToCart, updateQuantity, session, profile, settings, signIn, signInWithGoogle, signUp, signOut, authReady]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp doit être utilisé dans AppProvider.');
  return context;
}
