/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Tenant {
  id: string;
  name: string;
  brandName: string;
  cnpj: string;
  email: string;
}

export type ProductCategory = 'Motor' | 'Suspensão' | 'Freios' | 'Transmissão' | 'Elétrica' | 'Filtros' | 'Outros';

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: ProductCategory;
  price: number;
  quantity: number;
  minStockAlert: number;
  supplier: string;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

export type MovementType = 'entrada' | 'saida' | 'ajuste';
export type MovementSource = 'manual' | 'sheets-sync' | 'api-sale' | 'import-excel';

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  type: MovementType;
  quantity: number;
  note: string;
  timestamp: string;
  operator: string;
  source: MovementSource;
  tenantId: string;
}

export interface SalesOrder {
  id: string;
  code: string;
  platform: 'Shopify' | 'Mercado Livre' | 'WooCommerce' | 'API Autopeças';
  items: Array<{
    productId: string;
    productName: string;
    sku: string;
    quantity: number;
    unitPrice: number;
  }>;
  totalPrice: number;
  timestamp: string;
  status: 'concluido' | 'recusado_sem_estoque';
}

export interface SheetsIntegration {
  spreadsheetUrl: string;
  isActive: boolean;
  lastSync: string | null;
  syncIntervalMinutes: number;
  mappedColumns: {
    sku: string;
    quantity: string;
    price: string;
    name: string;
  };
}
