export type Product = {
  id: string;
  name: string;
  category: string | null;
  unit: string;
  pieces_per_unit: number;
  cost_price: number;
  price: number;
  retail_price: number;
  reorder_level: number;
  active: boolean;
};

export type Salesperson = {
  id: string;
  name: string;
  phone: string | null;
  van_label: string | null;
  active: boolean;
};

// Shape of a line sent from LineItems to the database functions.
export type Line = { product_id: string; qty: number; unit_price?: number; qty_waybill?: number };
