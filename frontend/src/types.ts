// Mismos tipos que devuelve la API (backend/src/types.ts).
export interface Product {
  id: number;
  name: string;
  sku: string;
  price: number;
  stock: number;
  createdAt: string;
}

export interface Sale {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
  createdAt: string;
}

export interface Summary {
  totalProducts: number;
  totalStock: number;
  lowStockProducts: number;
  totalSales: number;
  totalRevenue: number;
}
