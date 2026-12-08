import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase.js';
import { categories as demoCategories, demoProducts, demoShops } from '../data/demo.js';

async function loadCatalog() {
  if (!supabase) return { products: demoProducts, categories: demoCategories, shops: demoShops };
  try {
    const [productResponse, categoryResponse, shopResponse] = await Promise.all([
      supabase.from('products').select('*, category:categories(*), shop:shops(*)').eq('is_available', true).gt('stock_qty', 0).limit(100),
      supabase.from('categories').select('*').order('name'),
      supabase.from('shops').select('*').eq('is_active', true)
    ]);
    for (const response of [productResponse, categoryResponse, shopResponse]) {
      if (response.error) throw response.error;
    }
    const result = {
      products: productResponse.data || [],
      categories: categoryResponse.data || [],
      shops: shopResponse.data || []
    };
    try {
      localStorage.setItem('matadi-public-catalog', JSON.stringify({ saved_at: Date.now(), ...result }));
    } catch (storageError) {
      console.warn('Le catalogue ne peut pas être conservé hors ligne:', storageError);
    }
    return result;
  } catch (error) {
    const cached = localStorage.getItem('matadi-public-catalog');
    if (cached) {
      const saved = JSON.parse(cached);
      if (Date.now() - saved.saved_at < 7 * 24 * 60 * 60 * 1000) return { ...saved, offline: true };
    }
    throw error;
  }
}

export function useCatalog() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['catalog'], queryFn: loadCatalog });
  useEffect(() => {
    if (!supabase) return undefined;
    const channel = supabase.channel('public-catalogue')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => queryClient.invalidateQueries({ queryKey: ['catalog'] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shops' }, () => queryClient.invalidateQueries({ queryKey: ['catalog'] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, () => queryClient.invalidateQueries({ queryKey: ['catalog'] }))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);
  return query;
}
