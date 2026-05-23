/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Cpu, LayoutDashboard, Database, RefreshCw, Layers, ShieldCheck, LogOut, 
  Sun, Moon, MessageCircle, AlertTriangle, Play, HelpCircle, Package, Activity, Compass, Terminal, ShieldAlert
} from 'lucide-react';
import { Product, StockMovement, SalesOrder, Tenant, SheetsIntegration } from './types';
import { INITIAL_PRODUCTS, INITIAL_MOVEMENTS, INITIAL_SALES } from './data';
import AdminDashboard from './components/AdminDashboard';
import IntegrationPanel from './components/IntegrationPanel';
import TechnicalDoc from './components/TechnicalDoc';
import AuthScreen from './components/AuthScreen';
import { motion, AnimatePresence } from 'motion/react';

// Firebase Integrations
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDoc,
  writeBatch
} from 'firebase/firestore';

export default function App() {
  const [activeTenant, setActiveTenant] = useState<Tenant | null>(null);
  const [systemActiveTab, setSystemActiveTab] = useState<'dashboard' | 'integrations' | 'tech_doc'>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);

  // Central Cloud Database States
  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [sales, setSales] = useState<SalesOrder[]>([]);
  
  const [sheetsConfig, setSheetsConfig] = useState<SheetsIntegration>({
    spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/1B_8Sg7024u9W_KTMiB7u3c5gH6Cq7f_OP58G8VOp74A/edit',
    isActive: true,
    lastSync: '2026-05-23T14:30:00Z',
    syncIntervalMinutes: 15,
    mappedColumns: {
      sku: 'A',
      quantity: 'D',
      price: 'C',
      name: 'B'
    }
  });
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);

  // 1. Listen for Firebase Auth Session Changes (User Persisted State)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setIsAuthLoading(true);
      if (user) {
        try {
          const tenantSnap = await getDoc(doc(db, 'tenants', user.uid));
          if (tenantSnap.exists()) {
            setActiveTenant(tenantSnap.data() as Tenant);
          } else {
            console.warn("Tenant document not found in Firestore. Logging out.");
            setActiveTenant(null);
            await signOut(auth);
          }
        } catch (error) {
          console.error("Error fetching tenant during session restore:", error);
          setActiveTenant(null);
        }
      } else {
        setActiveTenant(null);
      }
      setIsAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Setup Real-time Listeners once Tenant is loaded
  useEffect(() => {
    if (!activeTenant) {
      setProducts([]);
      setMovements([]);
      setSales([]);
      return;
    }

    // Subscribe to products
    const qProducts = query(collection(db, 'products'), where('tenantId', '==', activeTenant.id));
    const unsubProducts = onSnapshot(qProducts, (snapshot) => {
      const items: Product[] = [];
      snapshot.forEach((snapDoc) => {
        items.push(snapDoc.data() as Product);
      });
      // Order deterministically by creation date (newest first)
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      setProducts(items);
    }, (error) => {
      console.error("Error in products snapshot subscriber:", error);
      handleFirestoreError(error, OperationType.GET, 'products');
    });

    // Subscribe to movements history log
    const qMovements = query(collection(db, 'movements'), where('tenantId', '==', activeTenant.id));
    const unsubMovements = onSnapshot(qMovements, (snapshot) => {
      const logs: StockMovement[] = [];
      snapshot.forEach((snapDoc) => {
        logs.push(snapDoc.data() as StockMovement);
      });
      // Order chronologically (newest first)
      logs.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      setMovements(logs);
    }, (error) => {
      console.error("Error in movements snapshot subscriber:", error);
      handleFirestoreError(error, OperationType.GET, 'movements');
    });

    // Subscribe to simulated sales ledger
    const qSales = query(collection(db, 'sales'), where('tenantId', '==', activeTenant.id));
    const unsubSales = onSnapshot(qSales, (snapshot) => {
      const orders: SalesOrder[] = [];
      snapshot.forEach((snapDoc) => {
        orders.push(snapDoc.data() as SalesOrder);
      });
      // Order chronologically (newest first)
      orders.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      setSales(orders);
    }, (error) => {
      console.error("Error in sales snapshot subscriber:", error);
      handleFirestoreError(error, OperationType.GET, 'sales');
    });

    return () => {
      unsubProducts();
      unsubMovements();
      unsubSales();
    };
  }, [activeTenant]);

  // Sync mode and dark-theme class initiation
  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Handle Tenant Login Completion
  const handleLoginSuccess = (tenant: Tenant) => {
    setActiveTenant(tenant);
  };

  // Log out Brand Session securely from Firebase Auth
  const handleLogOut = async () => {
    try {
      await signOut(auth);
      setActiveTenant(null);
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  // Add Product (Persist to Firestore)
  const handleAddProduct = async (newP: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'tenantId'>) => {
    if (!activeTenant) return;
    const generatedId = `prod-${Date.now()}`;
    const timestamp = new Date().toISOString();
    
    const item: Product = {
      ...newP,
      id: generatedId,
      tenantId: activeTenant.id,
      createdAt: timestamp,
      updatedAt: timestamp
    };

    const movementId = `mov-${Date.now()}`;
    const moveRow: StockMovement = {
      id: movementId,
      productId: generatedId,
      productName: item.name,
      productSku: item.sku,
      type: 'entrada',
      quantity: item.quantity,
      note: 'Cadastro inicial de produto com lote físico inicial.',
      timestamp: timestamp,
      operator: activeTenant.brandName + ' Staff',
      source: 'manual',
      tenantId: activeTenant.id
    };

    try {
      await setDoc(doc(db, 'products', generatedId), item);
      await setDoc(doc(db, 'movements', movementId), moveRow);
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.CREATE, `products/${generatedId}`);
    }
  };

  // Update Product attributes
  const handleUpdateProduct = async (updatedP: Product) => {
    if (!activeTenant) return;
    try {
      await setDoc(doc(db, 'products', updatedP.id), {
        ...updatedP,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.UPDATE, `products/${updatedP.id}`);
    }
  };

  // Remove product from database index
  const handleDeleteProduct = async (id: string) => {
    const itemToDelete = products.find(p => p.id === id);
    if (!itemToDelete || !activeTenant) return;

    if (confirm(`Tem certeza que deseja descontinuar e remover o SKU ${itemToDelete.sku}?`)) {
      try {
        await deleteDoc(doc(db, 'products', id));
        
        // Track adjustment log trail in database
        const movementId = `mov-${Date.now()}`;
        const moveRow: StockMovement = {
          id: movementId,
          productId: id,
          productName: itemToDelete.name,
          productSku: itemToDelete.sku,
          type: 'ajuste',
          quantity: -itemToDelete.quantity,
          note: `Produto e catalogação desativados do sistema de estoque principal.`,
          timestamp: new Date().toISOString(),
          operator: activeTenant.brandName + ' Admin',
          source: 'manual',
          tenantId: activeTenant.id
        };
        await setDoc(doc(db, 'movements', movementId), moveRow);
      } catch (error) {
        console.error(error);
        handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
      }
    }
  };

  // Stock Manual adjustments ± (Entrada, Saída, Ajuste)
  const handleAdjustStock = async (productId: string, type: 'entrada' | 'saida' | 'ajuste', qty: number, note: string) => {
    if (!activeTenant) return;
    
    const targetProduct = products.find(p => p.id === productId);
    if (!targetProduct) return;

    let newQty = targetProduct.quantity;
    if (type === 'entrada') newQty += qty;
    else if (type === 'saida') newQty = Math.max(0, targetProduct.quantity - qty);
    else if (type === 'ajuste') newQty = targetProduct.quantity + qty;

    const timestamp = new Date().toISOString();
    const updated: Product = {
      ...targetProduct,
      quantity: newQty,
      updatedAt: timestamp
    };

    const movementId = `mov-${Date.now()}`;
    const moveRow: StockMovement = {
      id: movementId,
      productId: targetProduct.id,
      productName: targetProduct.name,
      productSku: targetProduct.sku,
      type: type,
      quantity: type === 'saida' ? -qty : qty,
      note: note,
      timestamp: timestamp,
      operator: activeTenant.brandName + ' Staff',
      source: 'manual',
      tenantId: activeTenant.id
    };

    try {
      await setDoc(doc(db, 'products', productId), updated);
      await setDoc(doc(db, 'movements', movementId), moveRow);
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.WRITE, 'adjust-stock');
    }
  };

  // Continuous Integration simulation of Google Sheets
  const handleSyncSheetsNow = async () => {
    if (!activeTenant || products.length === 0) return;
    setIsSyncingSheets(true);

    // Pick a low stock product or the first product and simulate imports
    const lowStockItems = products.filter(p => p.quantity <= p.minStockAlert);
    const targetToUpdate = lowStockItems.length > 0 ? lowStockItems[0] : products[0];
    
    if (targetToUpdate) {
      const syncAmount = 25; // Supposed newly catalogued package arriving
      const timestamp = new Date().toISOString();

      const updated: Product = {
        ...targetToUpdate,
        quantity: targetToUpdate.quantity + syncAmount,
        updatedAt: timestamp
      };

      const syncId = `mov-${Date.now()}`;
      const syncRow: StockMovement = {
        id: syncId,
        productId: targetToUpdate.id,
        productName: targetToUpdate.name,
        productSku: targetToUpdate.sku,
        type: 'entrada',
        quantity: syncAmount,
        note: `Lote de abastecimento detectado e sincronizado automaticamente via Google Sheets RANGE A2:D100`,
        timestamp: timestamp,
        operator: 'Google Sheets Integration',
        source: 'sheets-sync',
        tenantId: activeTenant.id
      };

      try {
        await setDoc(doc(db, 'products', targetToUpdate.id), updated);
        await setDoc(doc(db, 'movements', syncId), syncRow);
        
        // Update local configuration synchronized stamp
        setSheetsConfig(prev => ({
          ...prev,
          lastSync: timestamp
        }));
      } catch (error) {
        console.error(error);
        handleFirestoreError(error, OperationType.WRITE, 'sheets-sync');
      }
    }

    setIsSyncingSheets(false);
  };

  // POS / Webhook endpoint point of sale simulation
  const handleRegisterSale = async (productId: string, quantity: number, platform: string) => {
    if (!activeTenant) return { success: false, error: 'SESSION_EXPIRED' };

    const targetProduct = products.find(p => p.id === productId);
    if (!targetProduct) return { success: false, error: 'PRODUCT_NOT_FOUND' };

    const timestamp = new Date().toISOString();
    const orderCode = `ORD-${platform.toUpperCase().replace(' ', '')}-${Math.floor(10000 + Math.random() * 90000)}`;

    try {
      // SAFETY BLOCK against negative stock (Rupture safeguards)
      if (targetProduct.quantity < quantity) {
        // Record aborted sale order ledger
        const salesAbortedId = `sale-aborted-${Date.now()}`;
        const salesAbortedRow: SalesOrder & { tenantId: string } = {
          id: salesAbortedId,
          code: orderCode,
          platform: platform as any,
          items: [{
            productId: targetProduct.id,
            productName: targetProduct.name,
            sku: targetProduct.sku,
            quantity: quantity,
            unitPrice: targetProduct.price
          }],
          totalPrice: targetProduct.price * quantity,
          timestamp: timestamp,
          status: 'recusado_sem_estoque',
          tenantId: activeTenant.id
        };

        await setDoc(doc(db, 'sales', salesAbortedId), salesAbortedRow);

        return { 
          success: false, 
          error: `Sem estoque físico disponível! Solicitado ${quantity} un, disponível ${targetProduct.quantity} un.` 
        };
      }

      // Success transaction pathway
      const updatedProduct: Product = {
        ...targetProduct,
        quantity: targetProduct.quantity - quantity,
        updatedAt: timestamp
      };

      // Append standard order record
      const salesId = `sale-${Date.now()}`;
      const salesRow: SalesOrder & { tenantId: string } = {
        id: salesId,
        code: orderCode,
        platform: platform as any,
        items: [{
          productId: targetProduct.id,
          productName: targetProduct.name,
          sku: targetProduct.sku,
          quantity: quantity,
          unitPrice: targetProduct.price
        }],
        totalPrice: targetProduct.price * quantity,
        timestamp: timestamp,
        status: 'concluido',
        tenantId: activeTenant.id
      };

      // Append movement log trail
      const syncId = `mov-${Date.now()}`;
      const syncRow: StockMovement = {
        id: syncId,
        productId: targetProduct.id,
        productName: targetProduct.name,
        productSku: targetProduct.sku,
        type: 'saida',
        quantity: -quantity,
        note: `Faturamento automático do pedido #${orderCode} integrado via API ${platform}.`,
        timestamp: timestamp,
        operator: `${platform} Gateway`,
        source: 'api-sale',
        tenantId: activeTenant.id
      };

      // Write database entries
      await setDoc(doc(db, 'products', productId), updatedProduct);
      await setDoc(doc(db, 'sales', salesId), salesRow);
      await setDoc(doc(db, 'movements', syncId), syncRow);

      return { 
        success: true, 
        updatedProduct: updatedProduct 
      };
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.WRITE, 'sales-transaction');
    }
  };

  // Bulk Import logic for spreadsheet items
  const handleBulkImport = async (parsedItems: Array<{ sku: string; name: string; category: string; price: number; quantity: number; supplier: string; note?: string }>) => {
    if (!activeTenant) return { success: false, count: 0 };
    const batch = writeBatch(db);
    const timestamp = new Date().toISOString();

    for (const item of parsedItems) {
      const targetSku = item.sku.trim().toUpperCase();
      const existing = products.find(p => p.sku.trim().toUpperCase() === targetSku);
      
      const prodId = existing ? existing.id : `prod-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
      const prodDocRef = doc(db, 'products', prodId);
      
      // Determine correct Category Option
      const rawCat = item.category.trim();
      const categoryOptions = ["Motor", "Suspensão", "Freios", "Transmissão", "Elétrica", "Filtros", "Outros"];
      const finalCat = categoryOptions.includes(rawCat) ? rawCat : 'Outros';

      // Sum quantities (or set initial if new)
      const finalQty = existing ? existing.quantity + item.quantity : item.quantity;
      const finalPrice = item.price > 0 ? item.price : (existing ? existing.price : 49.90);

      const productObj: Product = {
        id: prodId,
        sku: targetSku,
        name: item.name || (existing ? existing.name : `Auto Peça ${targetSku}`),
        category: finalCat as any,
        price: finalPrice,
        quantity: Math.max(0, finalQty),
        minStockAlert: existing ? existing.minStockAlert : 5,
        supplier: item.supplier || (existing ? existing.supplier : 'Importador Oficial'),
        tenantId: activeTenant.id,
        createdAt: existing ? existing.createdAt : timestamp,
        updatedAt: timestamp
      };

      batch.set(prodDocRef, productObj);

      // Track movement logs in database
      const movementId = `mov-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
      const movDocRef = doc(db, 'movements', movementId);
      const moveRow: StockMovement = {
        id: movementId,
        productId: prodId,
        productName: productObj.name,
        productSku: productObj.sku,
        type: item.quantity >= 0 ? 'entrada' : 'saida',
        quantity: item.quantity,
        note: item.note || `Importado via Planejamento de Lançamento (Excel / CSV).`,
        timestamp: timestamp,
        operator: activeTenant.brandName + ' Staff',
        source: 'import-excel',
        tenantId: activeTenant.id
      };
      batch.set(movDocRef, moveRow);
    }

    try {
      await batch.commit();
      return { success: true, count: parsedItems.length };
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, OperationType.WRITE, 'bulk-import');
      return { success: false, count: 0 };
    }
  };

  // If Auth states is loading, render simple high-contrast loader
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="p-3 bg-industrial/10 border border-industrial/30 rounded-lg text-industrial">
            <Cpu size={28} className="animate-spin text-industrial" />
          </span>
          <p className="text-zinc-400 font-mono text-xs tracking-wider uppercase animate-pulse">
            Autenticando com Cloud ERP...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen text-zinc-900 bg-zinc-50 dark:bg-zinc-950 dark:text-zinc-100 font-sans transition-colors duration-200`}>
      
      {/* Absolute auth shield */}
      {!activeTenant ? (
        <AuthScreen onLoginSuccess={handleLoginSuccess} />
      ) : (
        <div className="flex flex-col min-h-screen">
          
          {/* Top Industrial Header Menu bar */}
          <header className="sticky top-0 z-40 bg-zinc-950 text-zinc-100 border-b border-zinc-800 py-3.5 px-4 md:px-8 shadow-md">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
              
              <div className="flex items-center gap-3">
                <span className="p-2 bg-industrial/10 border border-industrial/30 rounded-lg text-industrial">
                  <Cpu size={18} className="animate-pulse" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display font-black tracking-tight text-md">
                      AUTOSTOCK<span className="text-industrial text-[14px]">.io</span>
                    </span>
                    <span className="text-[9px] font-mono font-bold bg-industrial/20 border border-industrial/30 text-industrial px-1.5 py-0.5 rounded">
                      AUTO_PARTS
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-zinc-400 text-xs">
                    <span className="font-bold text-zinc-300">{activeTenant.name}</span>
                    <span className="text-zinc-600">•</span>
                    <span className="font-mono text-[10px] text-zinc-500">{activeTenant.cnpj}</span>
                  </div>
                </div>
              </div>

              {/* Main Navigation tabs */}
              <div className="flex bg-zinc-900 p-0.5 rounded-lg border border-zinc-800 text-xs">
                <button
                  onClick={() => setSystemActiveTab('dashboard')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-md font-medium tracking-wide cursor-pointer transition ${
                    systemActiveTab === 'dashboard' 
                      ? 'bg-industrial text-zinc-950 font-bold' 
                      : 'text-zinc-400 hover:text-zinc-150'
                  }`}
                >
                  <LayoutDashboard size={14} /> Marca Administrativo
                </button>
                <button
                  onClick={() => setSystemActiveTab('integrations')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-md font-medium tracking-wide cursor-pointer transition ${
                    systemActiveTab === 'integrations' 
                      ? 'bg-industrial text-zinc-950 font-bold' 
                      : 'text-zinc-400 hover:text-zinc-150'
                  }`}
                >
                  <Compass size={14} /> Integrações & APIs
                </button>
                <button
                  onClick={() => setSystemActiveTab('tech_doc')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-md font-medium tracking-wide cursor-pointer transition ${
                    systemActiveTab === 'tech_doc' 
                      ? 'bg-industrial text-zinc-950 font-bold' 
                      : 'text-zinc-400 hover:text-zinc-150'
                  }`}
                >
                  <Layers size={14} /> Documentação
                </button>
              </div>

              {/* Util actions */}
              <div className="flex items-center gap-2.5">
                {/* Light Dark mode toggle */}
                <button
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  title="Alternar Tema"
                  className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 cursor-pointer transition"
                >
                  {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
                </button>

                {/* Logout Button */}
                <button
                  onClick={handleLogOut}
                  title="Efetuar logout de sessão"
                  className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-red-950/25 border border-red-900/35 text-rose-400 hover:bg-rose-900/10 cursor-pointer transition"
                >
                  <LogOut size={13} /> Sair
                </button>
              </div>

            </div>
          </header>

          {/* Main workspace frame container */}
          <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 space-y-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={systemActiveTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
              >
                
                {systemActiveTab === 'dashboard' && (
                  <div className="space-y-8">
                    
                    {/* Admin Dashboard view */}
                    <AdminDashboard
                      products={products}
                      onAddProduct={handleAddProduct}
                      onUpdateProduct={handleUpdateProduct}
                      onDeleteProduct={handleDeleteProduct}
                      onAdjustStock={handleAdjustStock}
                      movements={movements}
                      sales={sales}
                      sheetsConfig={sheetsConfig}
                      onUpdateSheetsConfig={setSheetsConfig}
                      onSyncSheetsNow={handleSyncSheetsNow}
                      isSyncingSheets={isSyncingSheets}
                      onBulkImport={handleBulkImport}
                    />

                    {/* Stock Movements Ledger & Logs Section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                      
                      {/* Left Log - Operational stock audits */}
                      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-sm space-y-4">
                        <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3">
                          <h3 className="font-display font-medium text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                            <Activity size={15} /> Registro de Movimentações (Auditoria Real)
                          </h3>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            Histórico cronológico em tempo real de entradas, saídas e ajustes integrados via Firestore.
                          </p>
                        </div>

                        <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                          {movements.length === 0 ? (
                            <div className="text-center py-8 text-zinc-500 text-xs font-mono">
                              Nenhuma movimentação registrada no banco em nuvem.
                            </div>
                          ) : (
                            movements.map((log) => {
                              const isIncoming = log.quantity > 0;
                              
                              return (
                                <div key={log.id} className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded border border-zinc-100 dark:border-zinc-800/80 text-xs flex justify-between items-start gap-3">
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                                        log.source === 'manual' 
                                          ? 'bg-blue-500/10 text-blue-500 border border-blue-500/15' 
                                          : log.source === 'api-sale'
                                            ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/15'
                                            : 'bg-amber-500/10 text-industrial border border-industrial/15'
                                      }`}>
                                        {log.source === 'manual' ? 'MANUAL' : log.source === 'api-sale' ? 'E-COMMERCE API' : 'SHEETS SYNC'}
                                      </span>
                                      <span className="text-zinc-400 font-mono text-[10px]">
                                        {new Date(log.timestamp).toLocaleTimeString('pt-BR')}
                                      </span>
                                    </div>
                                    <p className="font-medium text-zinc-800 dark:text-zinc-200">
                                      {log.productName} ({log.productSku})
                                    </p>
                                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
                                      {log.note}
                                    </p>
                                    <span className="text-[10px] text-zinc-400 block font-mono">
                                      Operador: {log.operator}
                                    </span>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <span className={`font-mono font-black text-xs px-2 py-0.5 rounded ${
                                      isIncoming ? 'bg-emerald-550/10 text-emerald-600' : 'bg-rose-550/10 text-rose-600'
                                    }`}>
                                      {isIncoming ? `+${log.quantity}` : log.quantity} un
                                    </span>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>

                      {/* Right Log - Sales ledger & statuses */}
                      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-sm space-y-4">
                        <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3">
                          <h3 className="font-display font-medium text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                            <ShieldCheck size={15} /> Ledger Comercial de Transações (Ativo)
                          </h3>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            Acompanhe em tempo real do banco de dados o processamento de canais externos no sandbox.
                          </p>
                        </div>

                        <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                          {sales.length === 0 ? (
                            <div className="text-center py-8 text-zinc-500 text-xs font-mono">
                              Nenhuma transação e-commerce realizada no momento.
                            </div>
                          ) : (
                            sales.map((order) => {
                              const isSuccess = order.status === 'concluido';
                              return (
                                <div key={order.id} className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded border border-zinc-100 dark:border-zinc-800/80 text-xs space-y-2">
                                  <div className="flex justify-between items-center">
                                    <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100 bg-zinc-250 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-[10px]">
                                      {order.code}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-black ${
                                      isSuccess 
                                        ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' 
                                        : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                                    }`}>
                                      {isSuccess ? 'FATURADO COM SUCESSO' : 'REFEITADO (SEM ESTOQUE)'}
                                    </span>
                                  </div>

                                  <div className="space-y-1">
                                    {order.items.map((it, idx) => (
                                      <div key={idx} className="flex justify-between text-zinc-700 dark:text-zinc-300 text-xs">
                                        <span>{it.productName} ({it.sku}) x {it.quantity}</span>
                                        <span className="font-mono">
                                          {it.unitPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} un
                                        </span>
                                      </div>
                                    ))}
                                  </div>

                                  <div className="flex justify-between items-center border-t border-zinc-200/50 dark:border-zinc-800/40 pt-2 text-[10px] text-zinc-400">
                                    <span>Canal: {order.platform}</span>
                                    <span className="font-bold text-zinc-900 dark:text-zinc-100 text-xs">
                                      Total: {order.totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                                    </span>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>

                    </div>

                  </div>
                )}

                {systemActiveTab === 'integrations' && (
                  /* Live sandbox simulator of e-commerce transactions & webhooks */
                  <IntegrationPanel
                    products={products}
                    onRegisterSale={handleRegisterSale}
                    movements={movements}
                    sales={sales}
                  />
                )}

                {systemActiveTab === 'tech_doc' && (
                  /* Technical specifications manual & layouts */
                  <TechnicalDoc />
                )}

              </motion.div>
            </AnimatePresence>
          </main>

          {/* Clean system footer details */}
          <footer className="bg-zinc-950 text-zinc-500 border-t border-zinc-900 py-6 text-center text-xs mt-12">
            <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-4">
              <span className="font-mono">
                AutoStock Core Engine v2.4.0 — SaaS de Alta Reatividade para Marcas de Autopeças
              </span>
              <span className="text-zinc-400 flex items-center gap-1">
                Conectado em nuvem ativa por Jackson Morais <span className="text-industrial">✦</span>
              </span>
            </div>
          </footer>

        </div>
      )}

    </div>
  );
}
