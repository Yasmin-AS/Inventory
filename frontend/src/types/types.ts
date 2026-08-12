export type UserRole = 'user' | 'admin';
export type PaymentStatus = 'full_payment' | 'credit' | 'overpayment';

export interface Profile {
  id: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Brand {
  id: string;
  owner_id: string;
  name: string;
  current_stock: number;
  purchase_price: number;
  threshold: number;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  owner_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Receipt {
  id: string;
  owner_id: string;
  supplier_name: string;
  brand_id: string;
  quantity: number;
  purchase_price: number;
  total_cost: number;
  date: string;
  created_at: string;
  brands?: Brand;
}

export interface Sale {
  id: string;
  owner_id: string;
  customer_id: string;
  brand_id: string;
  quantity: number;
  sale_price: number;
  total_revenue: number;
  status: PaymentStatus;
  credit_balance: number | null;
  overpayment_amount: number | null;
  credit_opening_date: string | null;
  date: string;
  created_at: string;
  customers?: Customer;
  brands?: Brand;
}