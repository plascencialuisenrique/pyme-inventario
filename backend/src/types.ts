// Tipos compartidos del dominio: un producto, una venta y el resumen.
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
  lowStockProducts: number; // productos con 5 unidades o menos
  totalSales: number;
  totalRevenue: number;
}

export interface ProductInput {
  name: string;
  sku: string;
  price: number;
  stock: number;
}
