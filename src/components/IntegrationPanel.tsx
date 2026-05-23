/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Globe, Terminal, HelpCircle, ArrowRight, Zap, Play, CheckCircle2, 
  XOctagon, RefreshCw, Layers, ShieldCheck, Mail, MessageSquare, ExternalLink
} from 'lucide-react';
import { Product, StockMovement, SalesOrder } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface IntegrationPanelProps {
  products: Product[];
  onRegisterSale: (productId: string, quantity: number, platform: string) => Promise<{ success: boolean; error?: string; updatedProduct?: Product }>;
  movements: StockMovement[];
  sales: SalesOrder[];
}

export default function IntegrationPanel({ products, onRegisterSale, movements, sales }: IntegrationPanelProps) {
  const [selectedProduct, setSelectedProduct] = useState<string>(products[0]?.id || '');
  const [saleQuantity, setSaleQuantity] = useState<number>(1);
  const [selectedPlatform, setSelectedPlatform] = useState<string>('Shopify');
  
  // Simulation feedback states
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState<{
    success: boolean;
    message: string;
    timestamp: string;
    productBefore?: { name: string; sku: string; quantity: number };
    productAfter?: { quantity: number };
    errorDetails?: string;
  } | null>(null);

  // Active integrations
  const [integrations, setIntegrations] = useState([
    { id: 'shopify', name: 'Shopify', desc: 'Integração via Webhook de criação de pedidos.', connected: true, rate: 'Instantâneo' },
    { id: 'mercadolivre', name: 'Mercado Livre', desc: 'Sincronização bidirecional de anúncios oficiais.', connected: true, rate: 'Instantâneo' },
    { id: 'woocommerce', name: 'WooCommerce', desc: 'Plugin de sincronização automatizada por REST API.', connected: false, rate: 'A cada 5 min' },
    { id: 'bling', name: 'ERP Bling', desc: 'Envio de notas fiscais e atualização de estoque balcão.', connected: false, rate: 'Manual / Batch' },
  ]);

  const [simulatedNotifyWhatsApp, setSimulatedNotifyWhatsApp] = useState(true);
  const [simulatedNotifyEmail, setSimulatedNotifySupplier] = useState(true);

  // Selected API payload tab
  const [apiTab, setApiTab] = useState<'get_stock' | 'post_webhook'>('get_stock');

  const activeProduct = products.find(p => p.id === selectedProduct) || products[0];

  const handleRunSimulation = async () => {
    if (!activeProduct) return;
    setIsSimulating(true);
    setSimulationResult(null);

    const productSnapshotBefore = { ...activeProduct };

    try {
      const res = await onRegisterSale(activeProduct.id, saleQuantity, selectedPlatform);
      const timeStr = new Date().toLocaleTimeString('pt-BR');
      
      if (res.success && res.updatedProduct) {
        setSimulationResult({
          success: true,
          message: `Evento de venda processado com sucesso! Estoque do item abatido no banco.`,
          timestamp: timeStr,
          productBefore: {
            name: productSnapshotBefore.name,
            sku: productSnapshotBefore.sku,
            quantity: productSnapshotBefore.quantity
          },
          productAfter: {
            quantity: res.updatedProduct.quantity
          }
        });
      } else {
        setSimulationResult({
          success: false,
          message: `Falha no processamento: ${res.error || 'Erro desconhecido'}`,
          timestamp: timeStr,
          productBefore: {
            name: productSnapshotBefore.name,
            sku: productSnapshotBefore.sku,
            quantity: productSnapshotBefore.quantity
          },
          errorDetails: `O sistema identificou conflito de estoque disponível (${productSnapshotBefore.quantity} unidades) versus solicitado (${saleQuantity} unidades). A transação no banco de dados sofreu ROLLBACK imediato para evitar estoque de segurança negativo.`
        });
      }
    } catch (err: any) {
      const timeStr = new Date().toLocaleTimeString('pt-BR');
      setSimulationResult({
        success: false,
        message: `Falha na conexão com banco de dados: ${err.message || err}`,
        timestamp: timeStr,
        productBefore: {
          name: productSnapshotBefore.name,
          sku: productSnapshotBefore.sku,
          quantity: productSnapshotBefore.quantity
        },
        errorDetails: `A gravação ou atualização da venda falhou devido a restrições de rede ou regras de segurança de gravação em nuvem.`
      });
    } finally {
      setIsSimulating(false);
    }
  };

  const handleToggleConnect = (id: string) => {
    setIntegrations(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, connected: !item.connected };
      }
      return item;
    }));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="integrations-panel-root">
      
      {/* Left Column - Integrations Catalog & Simulation */}
      <div className="lg:col-span-7 space-y-6">
        
        {/* Integrations Catalog */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-display font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Globe className="text-industrial" size={20} /> Painel Multicanal & APIs
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Ligue ou desligue canais integrados para sincronizar estoque em tempo real.
              </p>
            </div>
            <span className="text-[10px] font-mono text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 rounded-full uppercase tracking-wider">
              2 canais ativos
            </span>
          </div>

          <div className="divide-y divide-zinc-150 dark:divide-zinc-805 space-y-3">
            {integrations.map((item) => (
              <div key={item.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-3 first:pt-0">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-medium text-sm text-zinc-900 dark:text-white">
                      {item.name}
                    </span>
                    <span className="text-[9px] font-mono text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">
                      {item.rate}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-405">
                    {item.desc}
                  </p>
                </div>
                
                <button
                  onClick={() => handleToggleConnect(item.id)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer transition-colors ${
                    item.connected 
                      ? 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/15 border border-emerald-500/20' 
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-650 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-750'
                  }`}
                >
                  {item.connected ? 'Ativo (Desconectar)' : 'Conectar Canal'}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Live Sale Event Webhook Simulation */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm industrial-glow">
          <div className="space-y-1 mb-4">
            <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-[9px] font-mono font-bold text-industrial uppercase tracking-wider">
              Simulador Integrado
            </span>
            <h2 className="text-lg font-display font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2 mt-1">
              <Zap className="text-industrial" size={20} /> Venda Simultânea Webhook
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Force o disparo de uma transação externa para validar a atomicidade rápida e as salvaguardas de estoque.
            </p>
          </div>

          <div className="space-y-4">
            
            {/* Input elements */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                  1. Autopeça Vendida
                </label>
                <select
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded p-2 text-xs text-zinc-850 dark:text-zinc-205 cursor-pointer focus:outline-none focus:border-industrial"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} ({p.quantity} un)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                  2. Qtd Solicitada
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={saleQuantity}
                  onChange={(e) => setSaleQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded p-2 text-xs text-zinc-850 dark:text-zinc-205 focus:outline-none focus:border-industrial"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                  3. Canal de Origem
                </label>
                <select
                  value={selectedPlatform}
                  onChange={(e) => setSelectedPlatform(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded p-2 text-xs text-zinc-850 dark:text-zinc-205 cursor-pointer focus:outline-none focus:border-industrial"
                >
                  <option value="Shopify">Shopify (E-commerce)</option>
                  <option value="Mercado Livre">Mercado Livre (ML)</option>
                  <option value="WooCommerce">WooCommerce (Site)</option>
                  <option value="API Autopeças">API Autopeças (B2B)</option>
                </select>
              </div>
            </div>

            {/* Simulated Side-effects */}
            <div className="flex flex-wrap gap-4 items-center bg-zinc-50 dark:bg-zinc-800/20 p-3 rounded-lg border border-zinc-150 dark:border-zinc-800/80">
              <span className="text-[10px] font-mono font-medium text-zinc-500 dark:text-zinc-450 uppercase">
                Gatilhos Extras Simulados:
              </span>
              <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-650 dark:text-zinc-350 select-none">
                <input
                  type="checkbox"
                  checked={simulatedNotifyWhatsApp}
                  onChange={(e) => setSimulatedNotifyWhatsApp(e.target.checked)}
                  className="rounded border-zinc-300 text-yellow-600 focus:ring-yellow-500"
                />
                WhatsAuto Alerta
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-650 dark:text-zinc-350 select-none">
                <input
                  type="checkbox"
                  checked={simulatedNotifyEmail}
                  onChange={(e) => setSimulatedNotifySupplier(e.target.checked)}
                  className="rounded border-zinc-300 text-yellow-600 focus:ring-yellow-500"
                />
                E-mail Fornecedor (Alarme)
              </label>
            </div>

            {/* Run Button */}
            <button
              onClick={handleRunSimulation}
              disabled={isSimulating}
              className="w-full bg-zinc-950 dark:bg-industrial dark:text-zinc-950 hover:bg-zinc-850 dark:hover:bg-industrial-hover hover:scale-[1.01] active:scale-[0.99] transition-all text-white py-2.5 rounded-lg text-xs font-bold font-mono tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play size={13} fill="currentColor" /> {isSimulating ? 'PROCESSANDO WEBHOOK NO BANCO...' : 'DISPARAR EVENTO DE VENDA WEBHOOK'}
            </button>

            {/* Animated Output */}
            <AnimatePresence mode="wait">
              {simulationResult && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`mt-4 rounded-lg p-5 border text-xs space-y-3 ${
                    simulationResult.success 
                      ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-800 dark:text-emerald-400' 
                      : 'bg-rose-500/5 border-rose-500/20 text-rose-800 dark:text-rose-400'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-zinc-200/40 dark:border-zinc-800/50 pb-2">
                    <span className="font-bold flex items-center gap-1.5 font-display">
                      {simulationResult.success ? (
                        <>
                          <CheckCircle2 size={15} className="text-emerald-500" />
                          TRANSACTION_SUCCESS (200 OK)
                        </>
                      ) : (
                        <>
                          <XOctagon size={15} className="text-rose-500" />
                          TRANSACTION_ABORTED (409 CONFLICT)
                        </>
                      )}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-400">
                      Horário: {simulationResult.timestamp}
                    </span>
                  </div>

                  <p className="font-medium text-zinc-700 dark:text-zinc-300">
                    {simulationResult.message}
                  </p>

                  {/* Stock State change telemetry */}
                  {simulationResult.success ? (
                    <div className="bg-emerald-500/10 dark:bg-emerald-950/20 p-3 rounded border border-emerald-500/10 font-mono space-y-1">
                      <div className="text-[11px] text-zinc-900 dark:text-zinc-300 font-semibold font-sans">
                        Item: {simulationResult.productBefore?.name}
                      </div>
                      <div className="text-[10px] text-zinc-550 dark:text-zinc-405">
                        SKU: {simulationResult.productBefore?.sku}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-bold mt-1.5">
                        <span>Estoque Anterior: {simulationResult.productBefore?.quantity} un</span>
                        <ArrowRight size={12} className="text-zinc-400" />
                        <span className="text-emerald-505 dark:text-emerald-400">Estoque Novo Sincronizado: {simulationResult.productAfter?.quantity} un</span>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-rose-500/10 dark:bg-rose-950/20 p-3 rounded border border-rose-500/10 text-zinc-700 dark:text-zinc-300 space-y-2">
                      <p className="leading-relaxed text-[11px]">
                        {simulationResult.errorDetails}
                      </p>
                      <div className="font-mono text-[10px] text-rose-600 dark:text-rose-400 bg-rose-500/10 p-1.5 rounded border border-rose-500/20 inline-block font-bold">
                        ROLLBACK EXECUTADO (Garantindo integridade)
                      </div>
                    </div>
                  )}

                  {/* Extra simulated triggers visual updates */}
                  {simulationResult.success && (
                    <div className="flex flex-wrap gap-2 text-[10px] pt-1 text-zinc-500 dark:text-zinc-400">
                      {simulatedNotifyWhatsApp && (
                        <span className="flex items-center gap-1 bg-green-500/10 dark:bg-zinc-800 px-2 py-0.5 rounded border border-green-500/20">
                          <MessageSquare size={10} className="text-green-500" /> WhatsAuto: Alerta enviado ao gestor!
                        </span>
                      )}
                      {simulatedNotifyEmail && activeProduct && (activeProduct.quantity - saleQuantity <= activeProduct.minStockAlert) && (
                        <span className="flex items-center gap-1 bg-amber-500/10 dark:bg-zinc-800 px-2 py-0.5 rounded border border-amber-500/20">
                          <Mail size={10} className="text-industrial" /> Fornecedor Notificado de estoque baixo!
                        </span>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

      </div>

      {/* Right Column - REST API Sandbox */}
      <div className="lg:col-span-5 space-y-6">
        
        {/* API Payloads Preview & Sandbox */}
        <div className="bg-zinc-950 text-zinc-300 border border-zinc-800 rounded-xl p-6 shadow-sm font-mono text-xs space-y-4">
          <div className="border-b border-zinc-800 pb-3">
            <h2 className="text-sm font-display font-medium text-zinc-100 flex items-center gap-2">
              <Terminal className="text-industrial" size={16} /> API Sandbox de Consumo
            </h2>
            <p className="text-[11px] text-zinc-550 mt-1 font-sans leading-relaxed">
              Consulte e envie requisições estruturadas para o nosso motor de estoque.
            </p>
          </div>

          {/* Miniature API nav tabs */}
          <div className="flex bg-zinc-900 p-0.5 rounded border border-zinc-800">
            <button
              onClick={() => setApiTab('get_stock')}
              className={`flex-1 text-center py-1.5 rounded font-mono text-[11px] font-bold cursor-pointer transition ${
                apiTab === 'get_stock' ? 'bg-zinc-800 text-industrial' : 'text-zinc-450 hover:text-zinc-200'
              }`}
            >
              GET Stock Payload
            </button>
            <button
              onClick={() => setApiTab('post_webhook')}
              className={`flex-1 text-center py-1.5 rounded font-mono text-[11px] font-bold cursor-pointer transition ${
                apiTab === 'post_webhook' ? 'bg-zinc-800 text-industrial' : 'text-zinc-450 hover:text-zinc-200'
              }`}
            >
              POST Shopify Webhook
            </button>
          </div>

          <div className="space-y-3">
            {apiTab === 'get_stock' ? (
              <>
                <div className="flex gap-2 items-center text-zinc-400">
                  <span className="bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded font-bold text-[10px]">
                    GET
                  </span>
                  <span className="text-zinc-205 select-all">/api/v1/stock?sku={activeProduct?.sku || 'AMT-COF-019'}</span>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded p-4 overflow-x-auto text-zinc-300">
                  <pre>{`{
  "status": "success",
  "data": {
    "id": "${activeProduct?.id || 'prod-01'}",
    "sku": "${activeProduct?.sku || 'AMT-COF-Turbogas01'}",
    "name": "${activeProduct?.name || 'Amortecedor Traseiro'}",
    "category": "${activeProduct?.category || 'Suspensão'}",
    "price": ${activeProduct?.price || 349.90},
    "quantity": ${activeProduct?.quantity || 45},
    "min_stock_alert": ${activeProduct?.minStockAlert || 15},
    "supplier": "${activeProduct?.supplier || 'Cofap S/A'}",
    "tenant_id": "brand-01",
    "updated_at": "${new Date().toISOString()}"
  }
}`}</pre>
                </div>
              </>
            ) : (
              <>
                <div className="flex gap-2 items-center text-zinc-450">
                  <span className="bg-indigo-500/10 text-indigo-400 px-1.5 py-0.5 rounded font-bold text-[10px]">
                    POST
                  </span>
                  <span className="text-zinc-250 select-all">/api/v1/webhooks/shopify/orders</span>
                </div>

                <div className="bg-zinc-904 border border-zinc-800 rounded p-4 overflow-x-auto text-zinc-350">
                  <pre>{`{
  "order_id": "ORD-SHPF-99827",
  "gateway": "shopify_payments",
  "created_at": "${new Date().toISOString()}",
  "items": [
    {
      "sku": "${activeProduct?.sku || 'FRE-BRM-Carbon55A'}",
      "quantity": ${saleQuantity},
      "price": ${activeProduct?.price || 189.90}
    }
  ]
}`}</pre>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Integration guides info */}
        <div className="bg-neutral-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm text-xs space-y-3">
          <h3 className="font-display font-medium text-zinc-900 dark:text-zinc-200 flex items-center gap-1.5">
            <ShieldCheck size={16} className="text-industrial" /> Autenticação das APIs Externas
          </h3>
          <p className="text-zinc-500 dark:text-zinc-405 leading-relaxed">
            Consumidores da API (ERPs integrados, sistemas ERP de montadoras, B2B) autenticam todas as chamadas usando um token de API estático do cabeçalho Bearer ou chave secreta Webhook para assinar payloads (HMAC SHA-256).
          </p>
          <div className="p-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-650 dark:text-zinc-300 rounded font-mono text-[11px] border border-zinc-200 dark:border-zinc-750 flex items-center justify-between">
            <span>Authorization: Bearer brand_live_x29837...</span>
            <ExternalLink size={13} className="text-zinc-400 cursor-pointer hover:text-zinc-200" />
          </div>
        </div>

      </div>

    </div>
  );
}
