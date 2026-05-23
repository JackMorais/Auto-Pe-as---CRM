/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Plus, Edit2, Trash2, Search, Filter, AlertTriangle, ArrowUpRight, ArrowDownRight, 
  FileSpreadsheet, RefreshCw, Layers, Calendar, User, Package, DollarSign, Activity, 
  Check, X, FileDown, CheckCircle2, SlidersHorizontal, Settings, Upload, TrendingUp
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip 
} from 'recharts';
import { Product, StockMovement, SalesOrder, ProductCategory, SheetsIntegration } from '../types';

interface AdminDashboardProps {
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'tenantId'>) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onAdjustStock: (productId: string, type: 'entrada' | 'saida' | 'ajuste', qty: number, note: string) => void;
  movements: StockMovement[];
  sales: SalesOrder[];
  sheetsConfig: SheetsIntegration;
  onUpdateSheetsConfig: (config: SheetsIntegration) => void;
  onSyncSheetsNow: () => void;
  isSyncingSheets: boolean;
  onBulkImport?: (parsedItems: Array<{ sku: string; name: string; category: string; price: number; quantity: number; supplier: string; note?: string }>) => Promise<{ success: boolean; count: number } | undefined>;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 text-zinc-50 p-3 rounded-lg shadow-xl font-sans text-xs space-y-1">
        <p className="font-mono text-zinc-450 dark:text-zinc-400 text-[10px] uppercase font-bold">{label}</p>
        <p className="text-industrial font-bold text-sm">
          {payload[0].value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
        </p>
      </div>
    );
  }
  return null;
};

export default function AdminDashboard({
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAdjustStock,
  movements,
  sales,
  sheetsConfig,
  onUpdateSheetsConfig,
  onSyncSheetsNow,
  isSyncingSheets,
  onBulkImport
}: AdminDashboardProps) {

  // Search & Filters state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCatFilter, setSelectedCatFilter] = useState<string>('all');
  const [selectedStockFilter, setSelectedStockFilter] = useState<string>('all');

  // Manual Product Form Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Suspensão');
  const [price, setPrice] = useState(0);
  const [quantity, setQuantity] = useState(0);
  const [minStockAlert, setMinStockAlert] = useState(5);
  const [supplier, setSupplier] = useState('');

  // Quick Adjustment Modal State
  const [isAdjustOpen, setIsAdjustOpen] = useState(false);
  const [selectedAdjustProduct, setSelectedAdjustProduct] = useState<Product | null>(null);
  const [adjustType, setAdjustType] = useState<'entrada' | 'saida' | 'ajuste'>('entrada');
  const [adjustQty, setAdjustQty] = useState(1);
  const [adjustNote, setAdjustNote] = useState('');

  // Sincronizador external config states
  const [sheetsUrlInput, setSheetsUrlInput] = useState(sheetsConfig.spreadsheetUrl);
  const [syncInterval, setSyncInterval] = useState(sheetsConfig.syncIntervalMinutes);

  // Advanced Spreadsheet File Upload & Parser states
  const [sheetsSubTab, setSheetsSubTab] = useState<'url' | 'upload'>('url');
  const [parsedData, setParsedData] = useState<any[] | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [sheetMapping, setSheetMapping] = useState({
    sku: '',
    name: '',
    price: '',
    quantity: '',
    supplier: '',
    category: ''
  });
  const [parsingError, setParsingError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Helper helper to locate matching keys in dataset
  const findBestKeyMatch = (headers: string[], matches: string[]): string => {
    for (const h of headers) {
      const normalized = h.toLowerCase().trim().replace(/[\s_-]/g, '');
      if (matches.some(m => normalized.includes(m.toLowerCase()))) {
        return h;
      }
    }
    return headers[0] || '';
  };

  const processSpreadsheetFile = (file: File) => {
    setParsingError(null);
    setImportSuccess(null);
    setParsedData(null);
    setUploadedFileName(file.name);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        if (!sheetName) {
          setParsingError('A planilha / arquivo Excel está completamente vazio.');
          return;
        }
        
        const sheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(sheet) as any[];
        
        if (json.length === 0) {
          setParsingError('Nenhuma linha ou produto válido detectado nesta planilha.');
          return;
        }
        
        setParsedData(json);
        
        // Auto-negotiate header mappings based on common Portuguese / English column labels
        const firstRow = json[0];
        const headers = Object.keys(firstRow);
        
        const inferredMapping = {
          sku: findBestKeyMatch(headers, ['sku', 'codigo', 'código', 'cod', 'part', 'id', 'referencia', 'ref']),
          name: findBestKeyMatch(headers, ['nome', 'name', 'produto', 'peça', 'peca', 'descricao', 'descrição', 'titulo', 'título']),
          price: findBestKeyMatch(headers, ['preco', 'preço', 'price', 'custo', 'valor', 'unitario', 'venda']),
          quantity: findBestKeyMatch(headers, ['quantidade', 'quant', 'qty', 'estoque', 'saldo', 'unidade', 'unidades', 'qtd']),
          supplier: findBestKeyMatch(headers, ['fornecedor', 'supplier', 'fabricante', 'marca', 'distribuidor']),
          category: findBestKeyMatch(headers, ['categoria', 'category', 'grupo', 'tipo'])
        };
        
        setSheetMapping(inferredMapping);
      } catch (err: any) {
        console.error(err);
        setParsingError('Falha crítica ao ler o arquivo. Certifique-se de que é um Excel (.xlsx, .xls) ou CSV válido.');
      }
    };
    
    reader.readAsArrayBuffer(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processSpreadsheetFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSpreadsheetFile(file);
    }
  };

  const executeBulkImport = async () => {
    if (!parsedData || !onBulkImport) return;
    setIsImporting(true);
    setParsingError(null);
    setImportSuccess(null);

    try {
      const itemsToImport: any[] = [];
      
      for (const row of parsedData) {
        // Read mapped attributes safely
        const rawSku = row[sheetMapping.sku];
        const rawName = row[sheetMapping.name];
        const rawPrice = row[sheetMapping.price];
        const rawQty = row[sheetMapping.quantity];
        const rawSupplier = row[sheetMapping.supplier];
        const rawCategory = row[sheetMapping.category];

        if (!rawSku) continue; // SKU is absolutely mandatory

        const skuStr = String(rawSku).trim();
        if (!skuStr) continue;

        // Parse numbers safely
        const priceNum = rawPrice !== undefined ? Math.abs(parseFloat(String(rawPrice).replace(/[^\d.,]/g, '').replace(',', '.')) || 0) : 0;
        const qtyNum = rawQty !== undefined ? (parseInt(String(rawQty).replace(/[^\d-]/g, ''), 10) || 0) : 0;

        itemsToImport.push({
          sku: skuStr,
          name: rawName ? String(rawName).trim() : `Produto ${skuStr}`,
          category: rawCategory ? String(rawCategory).trim() : 'Outros',
          price: priceNum,
          quantity: qtyNum,
          supplier: rawSupplier ? String(rawSupplier).trim() : 'Importador Oficial',
          note: `Importação em lote de lote de inventário via planilha Excel (${uploadedFileName}).`
        });
      }

      if (itemsToImport.length === 0) {
        setParsingError('Nenhum item válido pôde ser mapeado. Verifique se a coluna SKU está corretamente mapeada.');
        setIsImporting(false);
        return;
      }

      const result = await onBulkImport(itemsToImport);
      if (result?.success) {
        setImportSuccess(`Sucesso! ${result.count} produtos e movimentações integrados em nuvem ao Firestore!`);
        setParsedData(null);
      } else {
        setParsingError('Falha durante a sincronização em lote no Firestore do Firebase.');
      }
    } catch (err: any) {
      console.error(err);
      setParsingError(`Erro ao gravar registros: ${err.message || err}`);
    } finally {
      setIsImporting(false);
    }
  };

  // Stats
  const totalProductsCount = products.length;
  const totalStockItemsRaw = products.reduce((acc, p) => acc + p.quantity, 0);
  const lowStockCount = products.filter(p => p.quantity <= p.minStockAlert).length;
  const totalStockValue = products.reduce((acc, p) => acc + (p.price * p.quantity), 0);

  // Billing History and Summary Stats (last 30 days)
  const billingData = useMemo(() => {
    const days: { [key: string]: number } = {};
    
    // Find the end date: either the actual date or the latest sale timestamp (whichever is later)
    let endDate = new Date();
    if (sales && sales.length > 0) {
      const latestSaleTS = sales.reduce((latest, s) => {
        return s.timestamp > latest ? s.timestamp : latest;
      }, '');
      if (latestSaleTS) {
        const latestSaleDate = new Date(latestSaleTS);
        if (latestSaleDate > endDate) {
          endDate = latestSaleDate;
        }
      }
    }

    // Initialize the last 30 days with 0 faturamento
    for (let i = 29; i >= 0; i--) {
      const d = new Date(endDate);
      d.setDate(endDate.getDate() - i);
      const key = d.toISOString().split('T')[0]; // Format: YYYY-MM-DD
      days[key] = 0;
    }

    // Accumulate total completed sales orders
    sales.forEach(sale => {
      if (sale.status === 'concluido' && sale.timestamp) {
        const dateKey = sale.timestamp.split('T')[0];
        if (days[dateKey] !== undefined) {
          days[dateKey] += sale.totalPrice;
        }
      }
    });

    // Format for Recharts
    return Object.entries(days).map(([date, total]) => {
      const [, month, day] = date.split('-');
      return {
        date,
        formattedDate: `${day}/${month}`,
        total: parseFloat(total.toFixed(2))
      };
    }).sort((a, b) => a.date.localeCompare(b.date));
  }, [sales]);

  const billingStats = useMemo(() => {
    const total = billingData.reduce((acc, curr) => acc + curr.total, 0);
    const average = total / 30;
    const peak = billingData.reduce((max, curr) => curr.total > max ? curr.total : max, 0);
    return {
      total,
      average,
      peak
    };
  }, [billingData]);

  // Open Add Form
  const handleOpenAdd = () => {
    setFormMode('create');
    setEditingProduct(null);
    setName('');
    setSku('');
    setCategory('Suspensão');
    setPrice(0);
    setQuantity(0);
    setMinStockAlert(5);
    setSupplier('');
    setIsFormOpen(true);
  };

  // Open Edit Form
  const handleOpenEdit = (p: Product) => {
    setFormMode('edit');
    setEditingProduct(p);
    setName(p.name);
    setSku(p.sku);
    setCategory(p.category);
    setPrice(p.price);
    setQuantity(p.quantity);
    setMinStockAlert(p.minStockAlert);
    setSupplier(p.supplier);
    setIsFormOpen(true);
  };

  // Submit Product Form
  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !sku || price <= 0 || quantity < 0) {
      alert('Por favor, preencha todos os campos obrigatórios corretamente.');
      return;
    }

    if (formMode === 'create') {
      onAddProduct({
        name,
        sku,
        category,
        price,
        quantity,
        minStockAlert,
        supplier
      });
    } else if (formMode === 'edit' && editingProduct) {
      onUpdateProduct({
        ...editingProduct,
        name,
        sku,
        category,
        price,
        quantity,
        minStockAlert,
        supplier,
        updatedAt: new Date().toISOString()
      });
    }

    setIsFormOpen(false);
  };

  // Open Quick Adjust form
  const handleOpenAdjust = (p: Product) => {
    setSelectedAdjustProduct(p);
    setAdjustType('entrada');
    setAdjustQty(1);
    setAdjustNote('');
    setIsAdjustOpen(true);
  };

  // Submit Quick stock adjustment to track entries, exits, adjustments
  const handleSubmitAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdjustProduct || adjustQty <= 0) return;
    
    // Safety check against negative stock manually
    if (adjustType === 'saida' && selectedAdjustProduct.quantity < adjustQty) {
      alert('Não há saldo de estoque suficiente para esta saída.');
      return;
    }

    onAdjustStock(
      selectedAdjustProduct.id,
      adjustType,
      adjustQty,
      adjustNote || `${adjustType === 'entrada' ? 'Entrada' : adjustType === 'saida' ? 'Saída' : 'Ajuste'} manual de estoque.`
    );
    setIsAdjustOpen(false);
  };

  // Save Sheets credentials/sync setup
  const handleSaveSheetsConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSheetsConfig({
      ...sheetsConfig,
      spreadsheetUrl: sheetsUrlInput,
      syncIntervalMinutes: syncInterval,
      isActive: true
    });
    alert('Configurações de sincronização Google Sheets salvas com sucesso!');
  };

  // Filter products based on search term, category and availability
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          p.supplier.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCat = selectedCatFilter === 'all' || p.category === selectedCatFilter;
    
    let matchesStock = true;
    if (selectedStockFilter === 'low') {
      matchesStock = p.quantity <= p.minStockAlert;
    } else if (selectedStockFilter === 'out') {
      matchesStock = p.quantity === 0;
    } else if (selectedStockFilter === 'ok') {
      matchesStock = p.quantity > p.minStockAlert;
    }

    return matchesSearch && matchesCat && matchesStock;
  });

  return (
    <div className="space-y-6" id="admin-dashboard-root">
      
      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total registered items */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Produtos Ativos</span>
            <div className="text-2xl font-display font-bold text-zinc-900 dark:text-zinc-50">{totalProductsCount}</div>
            <span className="text-[10px] text-zinc-400">Total SKUs cadastrados</span>
          </div>
          <span className="p-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 rounded-lg">
            <Package size={20} />
          </span>
        </div>

        {/* Real-time total physical pieces in inventory */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Estoque Total</span>
            <div className="text-2xl font-display font-bold text-zinc-900 dark:text-zinc-50">{totalStockItemsRaw} un</div>
            <span className="text-[10px] text-zinc-400">Unidades físicas em estoque</span>
          </div>
          <span className="p-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-650 dark:text-zinc-300 rounded-lg">
            <Activity size={20} />
          </span>
        </div>

        {/* Low Stock Warning Counter with industrial amber warnings */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex items-center justify-between relative overflow-hidden">
          {lowStockCount > 0 && (
            <div className="absolute top-0 right-0 h-1.5 w-full bg-industrial" />
          )}
          <div className="space-y-1">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-405 uppercase tracking-wider">Baixo Estoque</span>
            <div className="text-2xl font-display font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-1.5">
              <span>{lowStockCount}</span>
              {lowStockCount > 0 && <AlertTriangle size={18} className="text-industrial" />}
            </div>
            <span className="text-[10px] text-zinc-400">Abaixo do limite definido</span>
          </div>
          <span className={`p-3 rounded-lg ${lowStockCount > 0 ? 'bg-industrial/10 text-industrial' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-450'}`}>
            <AlertTriangle size={20} />
          </span>
        </div>

        {/* Financial raw capital locked in warehouse */}
        <div className="bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Valor de Estoque</span>
            <div className="text-2xl font-display font-bold text-zinc-900 dark:text-zinc-50">
              {totalStockValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </div>
            <span className="text-[10px] text-zinc-400">Capital investido em autopeças</span>
          </div>
          <span className="p-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-650 dark:text-zinc-300 rounded-lg">
            <DollarSign size={20} />
          </span>
        </div>

      </div>

      {/* Recharts Daily Billing (Revenue) Evolution Card */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm space-y-6" id="dashboard-billing-chart">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-zinc-150 dark:border-zinc-800/60">
          <div className="space-y-1">
            <h3 className="text-base font-display font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
              <TrendingUp className="text-industrial shrink-0" size={19} />
              Evolução do Faturamento das Vendas
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Desempenho diário de receita das vendas concluídas (SalesOrder) no período dos últimos 30 dias.
            </p>
          </div>

          {/* Core billing high-level stats */}
          <div className="grid grid-cols-3 gap-4 md:gap-6">
            <div className="space-y-0.5">
              <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider block font-bold leading-normal">Acumulado (30d)</span>
              <span className="font-sans font-bold text-sm text-zinc-850 dark:text-zinc-100 block">
                {billingStats.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </span>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider block font-bold leading-normal">Média Diária</span>
              <span className="font-sans font-bold text-sm text-zinc-850 dark:text-zinc-100 block">
                {billingStats.average.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </span>
            </div>
            <div className="space-y-0.5">
              <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-wider block font-bold leading-normal">Pico Diário</span>
              <span className="font-sans font-bold text-sm text-industrial block">
                {billingStats.peak.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </span>
            </div>
          </div>
        </div>

        {/* The interactive Recharts component wrapper */}
        <div className="w-full h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={billingData} margin={{ top: 10, right: 5, left: 10, bottom: 5 }}>
              <defs>
                <linearGradient id="billingChartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#eab308" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#eab308" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128, 128, 128, 0.15)" />
              <XAxis 
                dataKey="formattedDate" 
                stroke="#71717a" 
                fontSize={10}
                tickLine={false}
                axisLine={false}
                dy={6}
              />
              <YAxis 
                stroke="#71717a" 
                fontSize={10} 
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => `R$ ${val}`}
                dx={-6}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                dataKey="total" 
                stroke="#eab308" 
                strokeWidth={2}
                fillOpacity={1} 
                fill="url(#billingChartGradient)" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grid: 2 Columns - Main Catalog & Side Sheets Integration */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Products Catalogue (Col-span 2) */}
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-sm space-y-4">
          
          {/* Header of product section */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-100 dark:border-zinc-800/50">
            <div>
              <h2 className="text-lg font-display font-semibold text-zinc-900 dark:text-zinc-100">
                Catálogo de Autopeças
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-405">
                Pesquise, filtre, edite e acompanhe sua linha de distribuição.
              </p>
            </div>
            <button
              onClick={handleOpenAdd}
              className="bg-zinc-950 dark:bg-industrial hover:bg-zinc-850 dark:hover:bg-industrial-hover hover:scale-[1.01] active:scale-[0.99] cursor-pointer text-white dark:text-zinc-950 px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <Plus size={15} /> Cadastrar Nova Peça
            </button>
          </div>

          {/* Filters controls panel */}
          <div className="flex flex-col sm:flex-row gap-2">
            
            {/* Search Input bar */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 text-zinc-400" size={15} />
              <input
                type="text"
                placeholder="Buscar por Nome, SKU ou Fornecedor..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded-lg pl-9 pr-3 py-1.5 text-xs text-zinc-850 dark:text-zinc-205 focus:outline-none focus:border-industrial transition-all"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {/* Category selector */}
              <select
                value={selectedCatFilter}
                onChange={(e) => setSelectedCatFilter(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 text-xs rounded-lg p-2 text-zinc-700 dark:text-zinc-300 focus:outline-none focus:border-industrial cursor-pointer"
              >
                <option value="all">Categorias (Todas)</option>
                <option value="Suspensão">Suspensão</option>
                <option value="Freios">Freios</option>
                <option value="Motor">Motor</option>
                <option value="Elétrica">Elétrica</option>
                <option value="Filtros">Filtros</option>
                <option value="Transmissão">Transmissão</option>
              </select>

              {/* Stock status filter */}
              <select
                value={selectedStockFilter}
                onChange={(e) => setSelectedStockFilter(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 text-xs rounded-lg p-2 text-zinc-700 dark:text-zinc-300 focus:outline-none focus:border-industrial cursor-pointer"
              >
                <option value="all">Saldos (Todos)</option>
                <option value="ok">Estoque Saudável</option>
                <option value="low">Alerta Baixo</option>
                <option value="out">Esgotado</option>
              </select>
            </div>

          </div>

          {/* Real-time stock list table */}
          <div className="overflow-x-auto border border-zinc-150 dark:border-zinc-800 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-zinc-55 dark:bg-zinc-800/40 text-zinc-500 uppercase font-mono tracking-wider text-[10px] border-b border-zinc-150 dark:border-zinc-800">
                  <th className="p-3">Código/SKU & Nome</th>
                  <th className="p-3">Categoria</th>
                  <th className="p-3 text-right">Preço</th>
                  <th className="p-3 text-center">Quantidade</th>
                  <th className="p-3">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-150 dark:divide-zinc-800">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-zinc-400 font-medium">
                      Nenhuma autopeça cadastrada corresponde aos filtros ativos.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => {
                    const isLowStock = p.quantity <= p.minStockAlert;
                    const isOut = p.quantity === 0;

                    return (
                      <tr 
                        key={p.id} 
                        className={`hover:bg-zinc-50 dark:hover:bg-zinc-800/20 transition-all ${
                          isLowStock ? 'bg-orange-550/5' : ''
                        }`}
                      >
                        <td className="p-3 space-y-1 max-w-[200px]">
                          <div className="font-mono font-bold text-zinc-900 dark:text-zinc-100 uppercase bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded inline-block text-[10px]">
                            {p.sku}
                          </div>
                          <h4 className="font-medium text-zinc-800 dark:text-zinc-200 truncate" title={p.name}>
                            {p.name}
                          </h4>
                          <span className="text-[10px] text-zinc-400 block truncate">
                            Fornecedor: {p.supplier}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className="bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded text-[10px] font-sans">
                            {p.category}
                          </span>
                        </td>
                        <td className="p-3 text-right font-semibold text-zinc-850 dark:text-zinc-200">
                          {p.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <span className={`font-mono font-semibold text-sm px-2.5 py-0.5 rounded ${
                              isOut 
                                ? 'bg-rose-500/10 text-rose-600' 
                                : isLowStock 
                                  ? 'bg-industrial/10 text-industrial border border-industrial/20' 
                                  : 'text-zinc-800 dark:text-zinc-200'
                            }`}>
                              {p.quantity} un
                            </span>
                            {isOut ? (
                              <span className="text-[9px] font-bold text-rose-500 uppercase tracking-widest leading-none">Esgotado</span>
                            ) : isLowStock ? (
                              <span className="text-[9px] font-bold text-industrial uppercase tracking-widest leading-none">Baixo Estoque</span>
                            ) : (
                              <span className="text-[9px] text-zinc-400 leading-none">Min: {p.minStockAlert} un</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex gap-2">
                            {/* Adjust stock button */}
                            <button
                              onClick={() => handleOpenAdjust(p)}
                              title="Ajustar saldo de estoque"
                              className="p-1 px-2 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-650 dark:text-zinc-350 text-[10px] font-bold font-mono tracking-wider border border-zinc-200 dark:border-zinc-700 hover:border-industrial cursor-pointer"
                            >
                              SALDO ±
                            </button>
                            {/* Edit button */}
                            <button
                              onClick={() => handleOpenEdit(p)}
                              title="Editar atributos"
                              className="p-1 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                            >
                              <Edit2 size={13} />
                            </button>
                            {/* Delete button */}
                            <button
                              onClick={() => onDeleteProduct(p.id)}
                              title="Remover produto"
                              className="p-1 text-rose-450 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

        </div>

        {/* Brand Continuous Integration & Sheet Sincronizador (Right Column) */}
        <div className="space-y-6">
          
          {/* Sheets Integration Configuration Box */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 shadow-sm space-y-4">
            
            <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-display font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <FileSpreadsheet className="text-industrial" size={17} /> Integração & Planilhas
                </h3>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-405 mt-0.5 leading-relaxed">
                  Conecte planilhas remotas ou faça o carregamento direto de arquivos de inventário.
                </p>
              </div>
            </div>

            {/* Sub-tab selection menu */}
            <div className="grid grid-cols-2 gap-1 bg-zinc-100 dark:bg-zinc-850 p-1 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs">
              <button
                type="button"
                onClick={() => {
                  setSheetsSubTab('url');
                  setParsingError(null);
                  setImportSuccess(null);
                  setParsedData(null);
                }}
                className={`py-1.5 px-3 rounded-md font-medium tracking-wide cursor-pointer transition flex items-center justify-center gap-1.5 ${
                  sheetsSubTab === 'url'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 shadow-sm font-bold'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                Planilha Online / URL
              </button>
              <button
                type="button"
                onClick={() => {
                  setSheetsSubTab('upload');
                  setParsingError(null);
                  setImportSuccess(null);
                  setParsedData(null);
                }}
                className={`py-1.5 px-3 rounded-md font-medium tracking-wide cursor-pointer transition flex items-center justify-center gap-1.5 ${
                  sheetsSubTab === 'upload'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 shadow-sm font-bold'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                Carregar Excel / CSV
              </button>
            </div>

            {/* ERROR AND SUCCESS ALERT MESSAGES */}
            {parsingError && (
              <div className="p-3 bg-red-950/40 border border-red-900/50 rounded-lg flex items-start gap-2.5 text-rose-200 text-[11px] animate-fadeIn">
                <AlertTriangle size={15} className="text-rose-500 shrink-0 mt-0.5" />
                <p className="leading-relaxed font-semibold">{parsingError}</p>
              </div>
            )}

            {importSuccess && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-900/50 rounded-lg flex items-start gap-2.5 text-emerald-200 text-[11px] animate-fadeIn">
                <CheckCircle2 size={15} className="text-emerald-500 shrink-0 mt-0.5" />
                <p className="leading-relaxed font-semibold">{importSuccess}</p>
              </div>
            )}

            {sheetsSubTab === 'url' ? (
              // SUB-TAB 1: ONLINE URL SHEET CONFIGURATION
              <div className="space-y-4">
                <form onSubmit={handleSaveSheetsConfig} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1 font-mono">
                      URL da Planilha Compartilhada
                    </label>
                    <input
                      type="url"
                      required
                      placeholder="https://docs.google.com/spreadsheets/d/..."
                      value={sheetsUrlInput}
                      onChange={(e) => setSheetsUrlInput(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded p-2 text-xs text-zinc-850 dark:text-zinc-205 focus:outline-none focus:border-industrial font-sans"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1 font-mono">
                        Frequência de Sync
                      </label>
                      <select
                        value={syncInterval}
                        onChange={(e) => setSyncInterval(parseInt(e.target.value))}
                        className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 text-xs rounded p-2 text-zinc-750 dark:text-zinc-300 focus:outline-none focus:border-industrial cursor-pointer"
                      >
                        <option value="15">A cada 15 min</option>
                        <option value="30">A cada 30 min</option>
                        <option value="60">A cada 1 hora</option>
                        <option value="0">Manual</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1 font-mono">
                        Status Atual
                      </label>
                      <span className="p-2 w-full inline-flex items-center gap-1.5 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] font-mono text-industrial font-semibold">
                        <span className="h-1.5 w-1.5 rounded-full bg-industrial animate-pulse" />
                        CONEXÃO OK
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-750 text-zinc-850 dark:text-zinc-100 py-1.5 rounded text-xs font-bold transition cursor-pointer"
                  >
                    Salvar Definições de Integração
                  </button>
                </form>

                <div className="border-t border-zinc-150 dark:border-zinc-800/60 pt-4 space-y-2">
                  <span className="text-[10px] text-zinc-450 block uppercase tracking-wider font-mono">Última Sincronização automática:</span>
                  <div className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-300 font-mono">
                    <span>{sheetsConfig.lastSync ? new Date(sheetsConfig.lastSync).toLocaleString('pt-BR') : 'Sem logs de sincronização'}</span>
                    
                    <button
                      type="button"
                      onClick={onSyncSheetsNow}
                      disabled={isSyncingSheets}
                      className="flex items-center gap-1.5 bg-zinc-950 dark:bg-industrial dark:text-zinc-950 px-2.5 py-1 rounded text-[10px] font-bold font-sans hover:bg-zinc-850 dark:hover:bg-industrial-hover disabled:opacity-50 cursor-pointer transition-all"
                    >
                      <RefreshCw size={11} className={isSyncingSheets ? 'animate-spin text-zinc-950' : ''} /> {isSyncingSheets ? 'Sincronizando...' : 'Sincronizar AGORA'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              // SUB-TAB 2: EXCEL / CSV DIRECT FILE PARSING IMPORT ADAPTER
              <div className="space-y-4">
                {!parsedData ? (
                  // Zone 1: File Uploader dropzone
                  <div
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={() => document.getElementById('sheets-file-uploader')?.click()}
                    className="border-2 border-dashed border-zinc-200 dark:border-zinc-850/80 hover:border-industrial dark:hover:border-industrial p-6 rounded-lg text-center cursor-pointer transition bg-zinc-55/30 dark:bg-zinc-900/50 space-y-3 group"
                  >
                    <input
                      type="file"
                      id="sheets-file-uploader"
                      className="hidden"
                      accept=".xlsx, .xls, .csv"
                      onChange={handleFileChange}
                    />
                    <div className="mx-auto w-12 h-12 rounded-full bg-industrial/10 text-industrial flex items-center justify-center group-hover:scale-110 transition duration-150">
                      <Upload size={22} className="text-industrial" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                        Clique para buscar ou solte aqui
                      </p>
                      <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono leading-normal">
                        Formatos suportados: Excel (.xlsx, .xls) ou CSV
                      </p>
                    </div>
                  </div>
                ) : (
                  // Zone 2: File reading success, mapping, and item preview panel
                  <div className="space-y-4 animate-fadeIn">
                    
                    {/* Header info of parsed file */}
                    <div className="flex justify-between items-center bg-zinc-100 dark:bg-zinc-850 p-2.5 rounded border border-zinc-200/50 dark:border-zinc-800/50 text-xs">
                      <div className="truncate max-w-[170px]">
                        <span className="text-[10px] text-zinc-400 block uppercase font-mono font-bold leading-none">Arquivo Ativo</span>
                        <span className="font-bold text-zinc-800 dark:text-zinc-100 truncate" title={uploadedFileName}>{uploadedFileName}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-zinc-400 block uppercase font-mono font-bold leading-none">Registros</span>
                        <span className="font-mono font-bold text-industrial bg-industrial/10 px-1.5 py-0.5 rounded border border-industrial/15">{parsedData.length} linhas</span>
                      </div>
                    </div>

                    {/* Mapping inputs */}
                    <div className="space-y-2 bg-zinc-55/30 dark:bg-zinc-900/40 p-3 rounded-lg border border-zinc-100 dark:border-zinc-800/80">
                      <span className="text-[10px] font-mono font-black text-zinc-450 dark:text-zinc-400 uppercase tracking-widest block mb-2 border-b border-zinc-200/50 dark:border-zinc-800/40 pb-1">
                        CONFIRMAR MAPEAMENTO DE COLUNAS
                      </span>

                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <div>
                          <label className="text-[10px] text-zinc-450 block font-bold mb-0.5">SKU / CÓDIGO *</label>
                          <select
                            value={sheetMapping.sku}
                            onChange={(e) => setSheetMapping(prev => ({ ...prev, sku: e.target.value }))}
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded p-1 text-[11px] text-indigo-300 focus:outline-none"
                          >
                            {Object.keys(parsedData[0]).map(k => (
                              <option key={k} value={k}>{k}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] text-zinc-450 block font-bold mb-0.5">NOME DO PRODUTO *</label>
                          <select
                            value={sheetMapping.name}
                            onChange={(e) => setSheetMapping(prev => ({ ...prev, name: e.target.value }))}
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded p-1 text-[11px] text-zinc-700 dark:text-zinc-300 focus:outline-none"
                          >
                            {Object.keys(parsedData[0]).map(k => (
                              <option key={k} value={k}>{k}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] text-zinc-450 block font-bold mb-0.5">PREÇO UNITÁRIO</label>
                          <select
                            value={sheetMapping.price}
                            onChange={(e) => setSheetMapping(prev => ({ ...prev, price: e.target.value }))}
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded p-1 text-[11px] text-zinc-700 dark:text-zinc-300 focus:outline-none"
                          >
                            <option value="">-- Ignorar Preço --</option>
                            {Object.keys(parsedData[0]).map(k => (
                              <option key={k} value={k}>{k}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] text-zinc-450 block font-bold mb-0.5">QUANTIDADE / SALDO</label>
                          <select
                            value={sheetMapping.quantity}
                            onChange={(e) => setSheetMapping(prev => ({ ...prev, quantity: e.target.value }))}
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded p-1 text-[11px] text-zinc-700 dark:text-zinc-300 focus:outline-none"
                          >
                            {Object.keys(parsedData[0]).map(k => (
                              <option key={k} value={k}>{k}</option>
                            ))}
                          </select>
                        </div>
                        
                        <div>
                          <label className="text-[10px] text-zinc-450 block font-bold mb-0.5">FABRICANTE / FORNECEDOR</label>
                          <select
                            value={sheetMapping.supplier}
                            onChange={(e) => setSheetMapping(prev => ({ ...prev, supplier: e.target.value }))}
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded p-1 text-[11px] text-zinc-700 dark:text-zinc-300 focus:outline-none"
                          >
                            <option value="">-- Ignorar Fornecedor --</option>
                            {Object.keys(parsedData[0]).map(k => (
                              <option key={k} value={k}>{k}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] text-zinc-450 block font-bold mb-0.5">CATEGORIA TÉCNICA</label>
                          <select
                            value={sheetMapping.category}
                            onChange={(e) => setSheetMapping(prev => ({ ...prev, category: e.target.value }))}
                            className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded p-1 text-[11px] text-zinc-700 dark:text-zinc-300 focus:outline-none"
                          >
                            <option value="">-- Ignorar Categoria --</option>
                            {Object.keys(parsedData[0]).map(k => (
                              <option key={k} value={k}>{k}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Previews of extracted items (Top 3 rows) */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-mono text-zinc-400 block uppercase font-bold leading-none">PRÉVIA DOS DADOS EXTRAÍDOS (Top 3 linhas)</span>
                      <div className="space-y-1 border border-zinc-150 dark:border-zinc-800 rounded bg-zinc-950/20 max-h-[140px] overflow-y-auto">
                        {parsedData.slice(0, 3).map((row, idx) => {
                          const previewSku = row[sheetMapping.sku] || '---';
                          const previewName = row[sheetMapping.name] || '---';
                          const previewQty = row[sheetMapping.quantity] || '0';
                          const isAlreadyInDb = products.some(p => p.sku.trim().toUpperCase() === String(previewSku).trim().toUpperCase());

                          return (
                            <div key={idx} className="p-2 border-b border-zinc-100 dark:border-zinc-850/60 text-[11px] flex justify-between items-center gap-2">
                              <div className="truncate">
                                <div className="flex items-center gap-1.5 h-4">
                                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-300 bg-zinc-105 dark:bg-zinc-800 px-1 py-0.5 rounded text-[9px]">{previewSku}</span>
                                  {isAlreadyInDb && <span className="text-[8px] bg-blue-500/15 text-blue-400 px-1 py-px rounded font-mono font-medium block leading-none">Atualizar</span>}
                                </div>
                                <p className="truncate text-zinc-500 dark:text-zinc-400 mt-0.5">{previewName}</p>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="font-mono font-bold text-zinc-850 dark:text-zinc-200">+{previewQty} un</span>
                              </div>
                            </div>
                          );
                        })}
                        {parsedData.length > 3 && (
                          <div className="text-center p-1.5 text-[9px] text-zinc-500 dark:text-zinc-450 font-mono">
                            ... e mais {parsedData.length - 3} itens detectados na planilha.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Submit and Cancel Actions */}
                    <div className="flex gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={() => {
                          setParsedData(null);
                          setParsingError(null);
                          setImportSuccess(null);
                        }}
                        className="flex-1 py-2 px-3 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-850 text-zinc-750 dark:text-zinc-300 text-xs rounded font-bold cursor-pointer transition text-center"
                      >
                        Trocar Arquivo
                      </button>
                      
                      <button
                        type="button"
                        onClick={executeBulkImport}
                        disabled={isImporting}
                        className="flex-1 py-2 px-3 bg-zinc-950 dark:bg-industrial hover:bg-zinc-850 dark:hover:bg-industrial-hover text-white dark:text-zinc-950 text-xs rounded font-bold cursor-pointer disabled:opacity-50 transition text-center flex items-center justify-center gap-1.5"
                      >
                        {isImporting ? 'Sincronizando...' : 'Adicionar ao Inventário'}
                      </button>
                    </div>

                  </div>
                )}
              </div>
            )}

          </div>

          {/* Low Stock Alerts Action Box */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-205 dark:border-zinc-800 rounded-xl p-5 shadow-sm space-y-3">
            <h3 className="text-sm font-display font-medium text-zinc-900 dark:text-zinc-200 flex items-center gap-1">
              <SlidersHorizontal size={15} /> Alertas de Abastecimento
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Abaixo estão listadas as autopeças essenciais que ultrapassaram a linha crítica de estoque de segurança. Providencie compras com fornecedores associados.
            </p>

            <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-1">
              {products.filter(p => p.quantity <= p.minStockAlert).map(p => (
                <div key={p.id} className="flex justify-between items-center bg-yellow-500/5 border border-yellow-500/10 p-2.5 rounded-lg text-xs leading-tight">
                  <div className="space-y-0.5">
                    <span className="font-mono text-[9px] font-bold text-industrial uppercase tracking-wider">{p.sku}</span>
                    <h5 className="font-semibold text-zinc-800 dark:text-zinc-200 truncate max-w-[130px]">{p.name}</h5>
                  </div>
                  <div className="text-right">
                    <span className="text-rose-500 font-semibold font-mono block">{p.quantity} un un</span>
                    <span className="text-[9px] text-zinc-400 font-mono">Alarme: {p.minStockAlert}</span>
                  </div>
                </div>
              ))}
              {products.filter(p => p.quantity <= p.minStockAlert).length === 0 && (
                <p className="text-xs text-emerald-600 font-semibold flex items-center gap-1 py-1">
                  <Check size={14} /> Todas as peças estão abastecidas e saudáveis.
                </p>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Manual Product Create / Edit Modal (Dialog wrapper) */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 max-w-md w-full rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            <div className="flex justify-between items-center bg-zinc-950 p-4 border-b border-zinc-800 text-zinc-300">
              <h3 className="font-display font-medium text-sm text-zinc-100">
                {formMode === 'create' ? 'NOVO REGISTRO DE AUTOPEÇA' : `EDITAR ATRIBUTOS: ${editingProduct?.sku}`}
              </h3>
              <button 
                onClick={() => setIsFormOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-zinc-500 dark:text-zinc-400 font-medium mb-1">
                    Nome Completo do Produto/Peça *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Jogo Amortecedor Monroe Dianteiro"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 p-2 rounded focus:outline-none focus:border-industrial"
                  />
                </div>

                <div>
                  <label className="block text-zinc-500 dark:text-zinc-400 font-medium mb-1">
                    Código SKU Único *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: AMT-MNR-09923"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    disabled={formMode === 'edit'}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 p-2 rounded disabled:opacity-50 focus:outline-none focus:border-industrial uppercase"
                  />
                </div>

                <div>
                  <label className="block text-zinc-500 dark:text-zinc-400 font-medium mb-1">
                    Categoria Técnica *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 p-2 rounded focus:outline-none focus:border-industrial cursor-pointer"
                  >
                    <option value="Suspensão">Suspensão</option>
                    <option value="Freios">Freios</option>
                    <option value="Motor">Motor</option>
                    <option value="Elétrica">Elétrica</option>
                    <option value="Filtros">Filtros</option>
                    <option value="Transmissão">Transmissão</option>
                    <option value="Outros">Outras Categorias</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-500 dark:text-zinc-400 font-medium mb-1">
                    Preço Unitário (R$)*
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={price}
                    onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 p-2 rounded focus:outline-none focus:border-industrial"
                  />
                </div>

                <div>
                  <label className="block text-zinc-500 dark:text-zinc-400 font-medium mb-1">
                    Quantidade Atual Em Estoque *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 p-2 rounded focus:outline-none focus:border-industrial"
                  />
                </div>

                <div>
                  <label className="block text-zinc-500 dark:text-zinc-400 font-medium mb-1">
                    Gatillo de Segurança (Min Alerta)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={minStockAlert}
                    onChange={(e) => setMinStockAlert(parseInt(e.target.value) || 5)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 p-2 rounded focus:outline-none focus:border-industrial"
                  />
                </div>

                <div>
                  <label className="block text-zinc-500 dark:text-zinc-400 font-medium mb-1">
                    Fabricante / Fornecedor *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Monroe Autopeças Inc."
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 p-2 rounded focus:outline-none focus:border-industrial"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 bg-zinc-150 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded font-bold cursor-pointer hover:bg-zinc-200 dark:hover:bg-zinc-750"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-zinc-950 dark:bg-industrial dark:text-zinc-950 text-white rounded font-bold cursor-pointer hover:bg-zinc-850 dark:hover:bg-industrial-hover"
                >
                  Confirmações e Gravar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Quick Stock Adjustment Modal (Dialog wrapper) */}
      {isAdjustOpen && selectedAdjustProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-205 dark:border-zinc-800 max-w-sm w-full rounded-xl shadow-xl overflow-hidden animate-in fade-in duration-200">
            
            <div className="flex justify-between items-center bg-zinc-950 p-4 text-zinc-300">
              <h3 className="font-display font-medium text-xs text-zinc-100">
                Lançar Registro de Estoque manual: {selectedAdjustProduct.sku}
              </h3>
              <button 
                onClick={() => setIsAdjustOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitAdjust} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-zinc-500 dark:text-zinc-400 font-medium mb-1.5">
                  Tipo de Operação
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'entrada', label: 'Entrada 📈' },
                    { id: 'saida', label: 'Saída 📉' },
                    { id: 'ajuste', label: 'Ajuste ⚙' },
                  ].map((op) => (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => setAdjustType(op.id as any)}
                      className={`py-2 px-1 text-center font-bold tracking-tight rounded border transition duration-150 cursor-pointer ${
                        adjustType === op.id 
                          ? 'bg-industrial text-zinc-950 border-industrial' 
                          : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-650 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700'
                      }`}
                    >
                      {op.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-zinc-500 dark:text-zinc-400 font-medium mb-1">
                  Quantidade física de Peças
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 p-2 rounded focus:outline-none focus:border-industrial"
                />
              </div>

              <div>
                <label className="block text-zinc-500 dark:text-zinc-400 font-medium mb-1">
                  Observação / Justificativa *
                </label>
                <textarea
                  required
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder="Ex: Nota fiscal Nº 441029 de entrada de fornecedor / inventário rotativo."
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 p-2 rounded h-20 focus:outline-none focus:border-industrial"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-150 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsAdjustOpen(false)}
                  className="px-4 py-2 bg-zinc-150 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-zinc-950 dark:bg-industrial dark:text-zinc-950 text-white rounded font-bold cursor-pointer hover:bg-zinc-850 dark:hover:bg-industrial-hover"
                >
                  Lançar Ajuste de Estoque
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
