import { Brand, Customer, Receipt, Sale, Profile } from '@/types/types';
import { supabase } from '../lib/supabase';

// ==========================================
// BRANDS & INVENTORY API
// ==========================================
export const apiFetchBrands = async () => {
  const { data, error } = await supabase.from('brands').select('*').order('name');
  if (error) throw error;
  return data as Brand[];
};

export const apiCreateBrand = async (name: string) => {
  const { data, error } = await supabase
    .from('brands')
    .insert({ name: name.trim(), current_stock: 0, purchase_price: 0 })
    .select()
    .single();
  if (error) throw error;
  return data as Brand;
};

export const apiUpdateBrandThreshold = async (id: string, threshold: number) => {
  const { error } = await supabase.from('brands').update({ threshold }).eq('id', id);
  if (error) throw error;
};

// ==========================================
// CUSTOMERS API
// ==========================================
export const apiFetchCustomers = async () => {
  const { data, error } = await supabase.from('customers').select('*').order('name');
  if (error) throw error;
  return data as Customer[];
};

export const apiCreateCustomer = async (name: string) => {
  const { data, error } = await supabase
    .from('customers')
    .insert({ name: name.trim() })
    .select()
    .single();
  if (error) throw error;
  return data as Customer;
};

// ==========================================
// RECEIPTS (GOODS RECEIVING) API
// ==========================================
export const apiFetchReceipts = async () => {
  const { data, error } = await supabase
    .from('receipts')
    .select('*, brands(*)')
    .order('date', { ascending: false });
  if (error) throw error;
  return data as Receipt[];
};

export const apiCreateReceipt = async (payload: { supplier_name: string; brand_id: string; quantity: number; purchase_price: number; }) => {
  const { error } = await supabase.from('receipts').insert(payload);
  if (error) throw error;
};

// ==========================================
// SALES API
// ==========================================
export const apiFetchSales = async () => {
  const { data, error } = await supabase
    .from('sales')
    .select('*, brands(*), customers(*)')
    .order('date', { ascending: false });
  if (error) throw error;
  return data as Sale[];
};

export const apiFetchCreditSales = async () => {
  const { data, error } = await supabase
    .from('sales')
    .select('*, customers(*), brands(*)')
    .eq('status', 'credit')
    .order('date', { ascending: false });
  if (error) throw error;
  return data as Sale[];
};

export const apiFetchPendingCreditSum = async () => {
  const { data, error } = await supabase
    .from('sales')
    .select('credit_balance')
    .eq('status', 'credit');
  if (error) throw error;
  return data.reduce((acc, curr) => acc + (curr.credit_balance || 0), 0);
};

export const apiCreateSale = async (payload: Partial<Sale>) => {
  const { error } = await supabase.from('sales').insert(payload);
  if (error) throw error;
};

export const apiUpdateSalePayment = async (id: string, payload: Partial<Sale>) => {
  const { error } = await supabase.from('sales').update(payload).eq('id', id);
  if (error) throw error;
};

// ==========================================
// USERS & PROFILES API
// ==========================================
export const apiFetchProfiles = async () => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as Profile[];
};

export const apiUpdateProfileRole = async (userId: string, role: 'user' | 'admin') => {
  const { error } = await supabase.from('profiles').update({ role }).eq('id', userId);
  if (error) throw error;
};

// ==========================================
// REPORTS API
// ==========================================
export const apiFetchPurchaseReport = async (startDate: string) => {
  const { data, error } = await supabase
    .from('receipts')
    .select('*, brands(*)')
    .gte('date', startDate)
    .order('date', { ascending: false });
  if (error) throw error;
  return data;
};

export const apiFetchSalesReport = async (startDate: string) => {
  const { data, error } = await supabase
    .from('sales')
    .select('*, brands(*), customers(*)')
    .gte('date', startDate)
    .order('date', { ascending: false });
  if (error) throw error;
  return data;
};

export const apiFetchProfitLossReport = async (startDate: string) => {
  const [salesData, receiptsData] = await Promise.all([
    supabase.from('sales').select('total_revenue').gte('date', startDate),
    supabase.from('receipts').select('total_cost').gte('date', startDate)
  ]);
  if (salesData.error) throw salesData.error;
  if (receiptsData.error) throw receiptsData.error;
  return { salesData: salesData.data, receiptsData: receiptsData.data };
};