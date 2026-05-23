/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Product, StockMovement, SalesOrder, Tenant } from './types';

export const INITIAL_TENANTS: Tenant[] = [
  {
    id: 'brand-01',
    name: 'MetalLeve Autopeças',
    brandName: 'MetalLeve',
    cnpj: '12.345.678/0001-90',
    email: 'admin@metalleve.com.br',
  },
  {
    id: 'brand-02',
    name: 'Cofap Sistemas Suspensão',
    brandName: 'Cofap',
    cnpj: '98.765.432/0001-10',
    email: 'gestor@cofap.com.br',
  }
];

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'prod-01',
    name: 'Amortecedor Traseiro Turbogás',
    sku: 'AMT-COF-Turbogas01',
    category: 'Suspensão',
    price: 349.90,
    quantity: 45,
    minStockAlert: 15,
    supplier: 'Cofap Industrias S/A',
    tenantId: 'brand-01',
    createdAt: '2026-05-10T10:00:00Z',
    updatedAt: '2026-05-23T14:30:00Z',
  },
  {
    id: 'prod-02',
    name: 'Kit Pastilha de Freio Dianteiro Carbon',
    sku: 'FRE-BRM-Carbon55A',
    category: 'Freios',
    price: 189.90,
    quantity: 8, // Low stock, triggers warning!
    minStockAlert: 10,
    supplier: 'Brembo Premium S.p.A.',
    tenantId: 'brand-01',
    createdAt: '2026-05-12T11:00:00Z',
    updatedAt: '2026-05-22T09:15:00Z',
  },
  {
    id: 'prod-03',
    name: 'Vela de Ignição Iridium G-Power',
    sku: 'VEL-NGK-IriGPower',
    category: 'Elétrica',
    price: 45.50,
    quantity: 120,
    minStockAlert: 30,
    supplier: 'NGK Spark Plugs Ltda',
    tenantId: 'brand-01',
    createdAt: '2026-05-15T08:00:00Z',
    updatedAt: '2026-05-23T16:00:00Z',
  },
  {
    id: 'prod-04',
    name: 'Filtro de Óleo Sintético Ultra',
    sku: 'FLT-FRM-OilSint92',
    category: 'Filtros',
    price: 38.90,
    quantity: 5, // Low stock!
    minStockAlert: 15,
    supplier: 'Fram Filters Group',
    tenantId: 'brand-01',
    createdAt: '2026-05-14T09:20:00Z',
    updatedAt: '2026-05-20T17:45:00Z',
  },
  {
    id: 'prod-05',
    name: 'Pistão Motor Gasolina AP 1.8 Standard',
    sku: 'MOT-MET-AP18Std',
    category: 'Motor',
    price: 890.00,
    quantity: 12,
    minStockAlert: 5,
    supplier: 'MetalLeve S/A Brasil',
    tenantId: 'brand-01',
    createdAt: '2026-05-01T14:00:00Z',
    updatedAt: '2026-05-23T11:20:00Z',
  },
  {
    id: 'prod-06',
    name: 'Correia Alternador Estriada Gates',
    sku: 'CRR-GAT-AltEstriada',
    category: 'Transmissão',
    price: 79.90,
    quantity: 64,
    minStockAlert: 20,
    supplier: 'Gates Rubber Company',
    tenantId: 'brand-01',
    createdAt: '2026-05-11T16:30:00Z',
    updatedAt: '2026-05-21T10:40:00Z',
  },
  {
    id: 'prod-07',
    name: 'Sensor de Oxigênio Sonda Lambda',
    sku: 'ELT-BOS-SondaMax9',
    category: 'Elétrica',
    price: 299.00,
    quantity: 3, // Exhaustively low!
    minStockAlert: 8,
    supplier: 'Bosch Autopeças Ltda',
    tenantId: 'brand-01',
    createdAt: '2026-05-18T10:15:00Z',
    updatedAt: '2026-05-23T12:00:00Z',
  }
];

export const INITIAL_MOVEMENTS: StockMovement[] = [
  {
    id: 'mov-101',
    productId: 'prod-01',
    productName: 'Amortecedor Traseiro Turbogás',
    productSku: 'AMT-COF-Turbogas01',
    type: 'entrada',
    quantity: 20,
    note: 'Entrada via Sincronização automática com planilha Google Sheets',
    timestamp: '2026-05-23T14:30:00Z',
    operator: 'Google Sheets Sync',
    source: 'sheets-sync',
    tenantId: 'brand-01'
  },
  {
    id: 'mov-102',
    productId: 'prod-02',
    productName: 'Kit Pastilha de Freio Dianteiro Carbon',
    productSku: 'FRE-BRM-Carbon55A',
    type: 'saida',
    quantity: 2,
    note: 'Venda realizada automaticamente via integração Shopify (API Gateway)',
    timestamp: '2026-05-23T13:15:00Z',
    operator: 'Shopify Webhook',
    source: 'api-sale',
    tenantId: 'brand-01'
  },
  {
    id: 'mov-103',
    productId: 'prod-03',
    productName: 'Vela de Ignição Iridium G-Power',
    productSku: 'VEL-NGK-IriGPower',
    type: 'entrada',
    quantity: 50,
    note: 'Ajuste manual de estoque de segurança de vela de ignição',
    timestamp: '2026-05-23T11:10:00Z',
    operator: 'Jackson Morais (Admin)',
    source: 'manual',
    tenantId: 'brand-01'
  },
  {
    id: 'mov-104',
    productId: 'prod-04',
    productName: 'Filtro de Óleo Sintético Ultra',
    productSku: 'FLT-FRM-OilSint92',
    type: 'saida',
    quantity: 4,
    note: 'Saída por venda realizada integrada com Mercado Livre',
    timestamp: '2026-05-22T17:45:00Z',
    operator: 'MercadoLivre Bot',
    source: 'api-sale',
    tenantId: 'brand-01'
  },
  {
    id: 'mov-105',
    productId: 'prod-05',
    productName: 'Pistão Motor Gasolina AP 1.8 Standard',
    productSku: 'MOT-MET-AP18Std',
    type: 'ajuste',
    quantity: -1,
    note: 'Correção de inventário físico - Peça com avaria superficial',
    timestamp: '2026-05-21T11:20:00Z',
    operator: 'Jackson Morais (Admin)',
    source: 'manual',
    tenantId: 'brand-01'
  }
];

export const INITIAL_SALES: SalesOrder[] = [
  {
    id: 'sale-001',
    code: 'ORD-SHPF-99827',
    platform: 'Shopify',
    items: [
      {
        productId: 'prod-02',
        productName: 'Kit Pastilha de Freio Dianteiro Carbon',
        sku: 'FRE-BRM-Carbon55A',
        quantity: 2,
        unitPrice: 189.90
      }
    ],
    totalPrice: 379.80,
    timestamp: '2026-05-23T13:15:00Z',
    status: 'concluido'
  },
  {
    id: 'sale-002',
    code: 'ORD-ML-5524190',
    platform: 'Mercado Livre',
    items: [
      {
        productId: 'prod-04',
        productName: 'Filtro de Óleo Sintético Ultra',
        sku: 'FLT-FRM-OilSint92',
        quantity: 4,
        unitPrice: 38.90
      }
    ],
    totalPrice: 155.60,
    timestamp: '2026-05-22T17:45:00Z',
    status: 'concluido'
  }
];
