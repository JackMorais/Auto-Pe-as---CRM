/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Database, ShieldCheck, Zap, RefreshCw, Layers, Server, 
  Terminal, AppWindow, ArrowRight, CheckCircle2, Lock, AlertTriangle, Play, HelpCircle
} from 'lucide-react';
import { motion } from 'motion/react';

export default function TechnicalDoc() {
  const [activeTab, setActiveTab] = useState<'architecture' | 'erd' | 'concurrency' | 'sheets' | 'deploy'>('architecture');

  const containerVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.3 } }
  };

  return (
    <div className="space-y-8" id="tech-doc-container">
      {/* Doc Header */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 pb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono text-industrial font-semibold uppercase tracking-widest bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded">
              DOCUMENTAÇÃO ARQUITETURAL & ESTRATÉGICA
            </span>
            <h1 className="text-3xl font-display font-bold text-zinc-900 dark:text-zinc-100 mt-2">
              GearStock Engine <span className="text-industrial">SaaS</span>
            </h1>
            <p className="text-zinc-500 dark:text-zinc-400 mt-1 max-w-3xl">
              Especificações táticas, diagramas de relacionamento e estratégias de controle de concorrência projetados por especialistas em alta performance automotiva.
            </p>
          </div>
          <div className="flex gap-2">
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 size={12} /> Pronta para Produção
            </span>
          </div>
        </div>
      </div>

      {/* Doc Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-100 dark:border-zinc-800/60 pb-px">
        {[
          { id: 'architecture', label: 'Arquitetura Geral', icon: Server },
          { id: 'erd', label: 'Modelo de Dados (ERD)', icon: Database },
          { id: 'concurrency', label: 'Controle de Concorrência & API', icon: ShieldCheck },
          { id: 'sheets', label: 'Sincronização de Planilhas', icon: RefreshCw },
          { id: 'deploy', label: 'Deploy & Multi-tenancy', icon: Layers },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all cursor-pointer ${
                isActive 
                  ? 'border-industrial text-zinc-900 dark:text-white font-semibold' 
                  : 'border-transparent text-zinc-500 dark:text-zinc-450 hover:text-zinc-900 dark:hover:text-zinc-350'
              }`}
            >
              <Icon size={16} className={isActive ? 'text-industrial' : 'text-zinc-400'} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content Area */}
      <motion.div
        key={activeTab}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 md:p-8 shadow-sm"
      >
        {activeTab === 'architecture' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-display font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Server className="text-industrial" size={20} /> Visão Geral do Sistema
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                A infraestrutura do <strong>GearStock SaaS</strong> é construída sobre um pipeline orientado a eventos. Atende marcas de autopeças que distribuem produtos por múltiplos marketplaces (Mercado Livre, Shopee) e plataformas de e-commerce (Shopify, WooCommerce, Nuvemshop), unificando os inventários físicos e de canais digitais com latência ultrabaixa.
              </p>
            </div>

            {/* Architecture Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800">
                <span className="p-2 inline-block rounded bg-industrial/15 text-industrial mb-3">
                  <AppWindow size={18} />
                </span>
                <h3 className="font-display font-medium text-zinc-900 dark:text-zinc-200 text-sm">Frontend SPA Premium</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                  React 19 de alta reatividade com Tailwind v4. Filtragens instantâneas do catálogo executadas de forma otimizada com índices de busca client-side.
                </p>
              </div>

              <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800">
                <span className="p-2 inline-block rounded bg-industrial/15 text-industrial mb-3">
                  <Database size={18} />
                </span>
                <h3 className="font-display font-medium text-zinc-900 dark:text-zinc-200 text-sm">Supabase / PostgREST</h3>
                <p className="text-xs text-zinc-550 dark:text-zinc-400 mt-1.5 leading-relaxed">
                  Autenticação JWT, Row-Level Security (RLS) estrito para isolamento multi-tenant das marcas, e triggers de banco de dados para automação de logs de movimentações.
                </p>
              </div>

              <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800">
                <span className="p-2 inline-block rounded bg-industrial/15 text-industrial mb-3">
                  <Zap size={18} />
                </span>
                <h3 className="font-display font-medium text-zinc-900 dark:text-zinc-200 text-sm">Webhooks & Event Queue</h3>
                <p className="text-xs text-zinc-550 dark:text-zinc-400 mt-1.5 leading-relaxed">
                  Processamento de alteração por eventos (FIFO) para resiliência de vendas massivas simultâneas, impedindo a indesejada venda sem estoque (ruptura de estoque).
                </p>
              </div>
            </div>

            {/* Technical Highlights */}
            <div className="mt-6 border-t border-zinc-150 dark:border-zinc-800/50 pt-6">
              <h3 className="font-display font-semibold text-zinc-900 dark:text-zinc-200 text-sm">Decisões de Design para o Mercado de Autopeças:</h3>
              <ul className="mt-3 space-y-2.5 text-xs text-zinc-500 dark:text-zinc-405">
                <li className="flex items-start gap-2">
                  <span className="text-industrial mt-0.5">■</span>
                  <span><strong>Indexação Inteligente por SKU:</strong> Auto-complete técnico de códigos complexos (ex: <code>AMT-COF-Turbogas01</code>) com suporte a busca parcial de montadoras associadas.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-industrial mt-0.5">■</span>
                  <span><strong>Resiliência à Conexão Interrompida:</strong> O gerenciador de planilhas opera num padrão assíncrono para garantir que falhas locais do operador ou problemas temporários de API da Google não corrompam os dados do estoque principal.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-industrial mt-0.5">■</span>
                  <span><strong>Logs de Auditoria Imutáveis:</strong> Todo e qualquer decremento ou acréscimo alimenta a tabela de <code>stock_movements</code>. Uma entrada de log nunca é editada ou excluída; apenas contrabalançada com um novo lançamento.</span>
                </li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'erd' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-display font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Database className="text-industrial" size={20} /> Diagrama Entidade-Relacionamento (DER)
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                O banco de dados relacional utiliza como chave central o conceito de <strong>Multi-Tenancy por Coluna Isolada (Tenant ID Shared Database)</strong> com politicas de segurança Supabase RLS. Isto garante isolamento absoluto e máxima economia de recursos.
              </p>
            </div>

            {/* Relational Database Modeler Widget (Visual representation) */}
            <div className="p-6 bg-zinc-950 rounded-xl text-zinc-300 font-mono text-xs overflow-x-auto space-y-6 border border-zinc-800">
              
              <div className="flex flex-col xl:flex-row gap-6 justify-between items-start">
                
                {/* TABLE 1: Tenants */}
                <div className="border border-zinc-800 rounded bg-zinc-900 p-3.5 w-full xl:w-72">
                  <div className="text-industrial font-semibold border-b border-zinc-800 pb-1.5 mb-2 flex items-center justify-between">
                    <span>🏢 tenants (Marcas)</span>
                    <span className="text-[10px] text-zinc-500">PK: id</span>
                  </div>
                  <div className="space-y-1.5 text-zinc-400">
                    <div className="flex justify-between"><span>🔑 id</span> <span className="text-zinc-650">uuid [PK]</span></div>
                    <div className="flex justify-between"><span>name</span> <span className="text-zinc-650">varchar(100)</span></div>
                    <div className="flex justify-between"><span>cnpj</span> <span className="text-zinc-650">varchar(18) UNIQUE</span></div>
                    <div className="flex justify-between"><span>email</span> <span className="text-zinc-650">varchar(150)</span></div>
                    <div className="flex justify-between"><span>created_at</span> <span className="text-zinc-650">timestamp</span></div>
                  </div>
                </div>

                <div className="hidden xl:flex items-center text-zinc-600 self-center">
                  <ArrowRight size={24} />
                </div>

                {/* TABLE 2: Products */}
                <div className="border border-zinc-700/60 rounded bg-zinc-900 p-3.5 w-full xl:w-80">
                  <div className="text-zinc-200 font-semibold border-b border-zinc-800 pb-1.5 mb-2 flex items-center justify-between">
                    <span>📦 products (Autopeças)</span>
                    <span className="text-[10px] text-zinc-500">PK: id</span>
                  </div>
                  <div className="space-y-1.5 text-zinc-400">
                    <div className="flex justify-between text-zinc-200"><span>🔑 id</span> <span className="text-zinc-650">uuid [PK]</span></div>
                    <div className="flex justify-between text-yellow-500/90"><span>🔗 tenant_id</span> <span className="text-zinc-600">uuid [FK -&gt; tenants.id]</span></div>
                    <div className="flex justify-between"><span>name</span> <span className="text-zinc-650">varchar(255)</span></div>
                    <div className="flex justify-between font-bold"><span>sku</span> <span className="text-zinc-650 text-indigo-400">varchar(50) [IDX]</span></div>
                    <div className="flex justify-between"><span>category</span> <span className="text-zinc-650">varchar(50)</span></div>
                    <div className="flex justify-between"><span>price</span> <span className="text-zinc-650">numeric(10,2)</span></div>
                    <div className="flex justify-between text-emerald-400"><span>quantity</span> <span className="text-zinc-650">integer</span></div>
                    <div className="flex justify-between"><span>min_stock_alert</span> <span className="text-zinc-650">integer</span></div>
                    <div className="flex justify-between"><span>supplier</span> <span className="text-zinc-650">varchar(255)</span></div>
                  </div>
                </div>

                <div className="hidden xl:flex items-center text-zinc-600 self-center">
                  <ArrowRight size={24} />
                </div>

                {/* TABLE 3: Stock Movements */}
                <div className="border border-zinc-800 rounded bg-zinc-900 p-3.5 w-full xl:w-80">
                  <div className="text-zinc-200 font-semibold border-b border-zinc-800 pb-1.5 mb-2 flex items-center justify-between font-mono">
                    <span>📊 stock_movements</span>
                    <span className="text-[10px] text-zinc-500">PK: id</span>
                  </div>
                  <div className="space-y-1.5 text-zinc-400">
                    <div className="flex justify-between"><span>🔑 id</span> <span className="text-zinc-650">uuid [PK]</span></div>
                    <div className="flex justify-between text-indigo-450"><span>🔗 product_id</span> <span className="text-zinc-600">uuid [FK-&gt;products.id]</span></div>
                    <div className="flex justify-between text-yellow-500/90"><span>🔗 tenant_id</span> <span className="text-zinc-600">uuid [FK-&gt;tenants.id]</span></div>
                    <div className="flex justify-between"><span>type</span> <span className="text-zinc-650">enum(entrada,saida,ajuste)</span></div>
                    <div className="flex justify-between"><span>quantity</span> <span className="text-zinc-650">integer</span></div>
                    <div className="flex justify-between"><span>note</span> <span className="text-zinc-650">text</span></div>
                    <div className="flex justify-between"><span>operator</span> <span className="text-zinc-650">varchar(100)</span></div>
                    <div className="flex justify-between"><span>source</span> <span className="text-zinc-650">varchar(50)</span></div>
                    <div className="flex justify-between text-zinc-500"><span>timestamp</span> <span className="text-zinc-650">timestamp</span></div>
                  </div>
                </div>

              </div>

              {/* RLS Diagram Label */}
              <div className="mt-4 p-3 bg-zinc-900 border border-zinc-800 rounded text-[11px] text-zinc-400 flex items-start gap-2 leading-relaxed">
                <ShieldCheck className="text-industrial shrink-0" size={16} />
                <div>
                  <span className="font-bold text-zinc-250">Regra RLS Centralizada (Row-Level Security):</span><br />
                  <code>CREATE POLICY tenant_isolation_policy ON products FOR ALL TO authenticated USING (tenant_id = auth.jwt_claim_tenant_id());</code><br />
                  Este mecanismo de RLS impede vazamento de dados de estoque lateral entre marcas concorrentes no mesmo banco físico.
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'concurrency' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-display font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <ShieldCheck className="text-industrial" size={20} /> Controle Dinâmico de Concorrência & API
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                Em transações de e-commerce e venda física de autopeças de giro rápido, múltiplas requisições simultâneas podem tentar adquirir a última unidade disponível. O GearStock utiliza <strong>Bloqueios Pessimistas Atômicos</strong> no banco de dados para eliminar as inconsistências e o estoque negativo.
              </p>
            </div>

            {/* Code and flow representation */}
            <div className="space-y-4">
              <div className="bg-zinc-950 rounded-lg p-5 border border-zinc-800 font-mono text-xs text-zinc-200">
                <div className="flex justify-between items-center text-zinc-500 border-b border-zinc-850 pb-2 mb-3">
                  <span>EXEMPLO DE QUERY ATÔMICA POSTGRESQL</span>
                  <span className="text-emerald-400">Segurança de Estoque Máxima ✅</span>
                </div>
                <pre className="text-zinc-300 leading-relaxed overflow-x-auto">
{`-- A transação de venda precisa reduzir o estoque garantindo que haja saldo
-- sem correr risco de concorrência com atualizações simultâneas.

BEGIN TRANSAÇÃO;

UPDATE products
SET 
  quantity = quantity - $requested_qty,
  updated_at = NOW()
WHERE 
  id = $product_id 
  AND tenant_id = $tenant_id 
  AND quantity >= $requested_qty -- Garante estoque de segurança!
RETURNING id, name, sku, quantity;

-- Se o retorno vier com 0 linhas alteradas,
-- dispara rollback imediato e lança erro "OUT_OF_STOCK" para a API do e-commerce.
`}
                </pre>
              </div>

              <div className="p-4 rounded-lg bg-yellow-500/5 border border-yellow-500/20 text-xs text-zinc-600 dark:text-zinc-400 space-y-2">
                <div className="flex items-center gap-2 font-display text-zinc-800 dark:text-zinc-200 font-semibold">
                  <AlertTriangle size={15} className="text-industrial" />
                  Mecanismos contra Ruptura de Estoque
                </div>
                <p className="leading-relaxed">
                  Caso o banco de dados receba requisições simultâneas para um SKU limitado, a cláusula atômica acima garante que apenas os primeiros pedidos reduzam fisicamente a coluna <code>quantity</code>. O pedido concorrente que estourar o estoque falhará por restrição sem precisar de locks genéricos lentos de tabela, mitigando gargalos e mantendo o throughput elevado (acima de 2.5k transações/segundo por nó).
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'sheets' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-display font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <RefreshCw className="text-industrial" size={20} /> Mecanismo Resiliente de Sincronização de Planilhas
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                Muitos distribuidores e canais de balcão físico de autopeças usam planilhas secundárias para atualizar o estoque principal. O GearStock se integra diretamente via API do Google Sheets ou importações estáticas tolerantes a falhas.
              </p>
            </div>

            {/* Visual Process Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs mt-4">
              <div className="bg-zinc-50 dark:bg-zinc-800/20 border border-zinc-100 dark:border-zinc-800 p-4 rounded-lg">
                <div className="font-mono font-bold text-industrial mb-1.5 flex items-center justify-between">
                  <span>01. TRIGGER</span>
                  <span className="p-1 rounded bg-zinc-200 dark:bg-zinc-800 text-[9px] text-zinc-500">Auto / manual</span>
                </div>
                <p className="text-zinc-500 dark:text-zinc-400 mt-1">
                  O operador clica em Sincronizar ou o sistema ativa o Cron de intervalo (ex: a cada 15 min).
                </p>
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-800/20 border border-zinc-100 dark:border-zinc-800 p-4 rounded-lg">
                <div className="font-mono font-bold text-zinc-800 dark:text-zinc-200 mb-1.5 flex items-center justify-between">
                  <span>02. FETCH</span>
                  <span className="p-1 rounded bg-zinc-250 dark:bg-zinc-800 text-[9px] text-zinc-500">OAuth / API Key</span>
                </div>
                <p className="text-zinc-550 dark:text-zinc-400 mt-1">
                  O microserviço consome os Ranges mapeados da planilha pelo ID público ou token de acesso seguro.
                </p>
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-800/20 border border-zinc-100 dark:border-zinc-800 p-4 rounded-lg">
                <div className="font-mono font-bold text-zinc-800 dark:text-zinc-200 mb-1.5 flex items-center justify-between">
                  <span>03. PARSE / MAP</span>
                  <span className="p-1 rounded bg-zinc-250 dark:bg-zinc-800 text-[9px] text-zinc-500">Validação SKU</span>
                </div>
                <p className="text-zinc-550 dark:text-zinc-400 mt-1">
                  O parser cruza as colunas lógicas de preenchimento (SKU, Qtd, Preço) com o catálogo cadastrado no banco.
                </p>
              </div>

              <div className="bg-zinc-50 dark:bg-zinc-800/20 border border-zinc-100 dark:border-zinc-800 p-4 rounded-lg">
                <div className="font-mono font-bold text-zinc-800 dark:text-zinc-200 mb-1.5 flex items-center justify-between">
                  <span>04. UPSERT BULK</span>
                  <span className="p-1 rounded bg-zinc-250 dark:bg-zinc-800 text-[9px] text-zinc-500">Atomic Sync</span>
                </div>
                <p className="text-zinc-550 dark:text-zinc-400 mt-1">
                  Aplica atualizações em lote via Query de Upsert no banco, gerando logs automáticos de auditoria de entrada/ajuste.
                </p>
              </div>
            </div>

            {/* Resilience Spec */}
            <div className="mt-4 p-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800 text-xs">
              <span className="font-bold text-zinc-800 dark:text-zinc-200 block mb-1">Estratégias de Tolerância de Falhas & Resiliência:</span>
              <ul className="space-y-1.5 text-zinc-500 dark:text-zinc-400 list-disc pl-4 mt-2">
                <li><strong>Tratamento de SKUs Órfãos:</strong> Se a planilha contiver um SKU que não existe no cadastro GearStock, ele é marcado em uma lista de contingência mas não interrompe a sincronização dos SKUs válidos.</li>
                <li><strong>Retry Exponencial:</strong> Limite de requisições do Google Sheets (Rate Limit de API de 100 requisições por 100s). Implementado fila com Delay Exponencial para retentativas de sincronização falhas.</li>
                <li><strong>Diff de Alteração:</strong> Apenas produtos que apresentem quantidade distinta do saldo atual no banco são atualizados, minimizando operações de write desnecessárias no banco de dados.</li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'deploy' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-display font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <Layers className="text-industrial" size={20} /> Estratégia de Deploy & Escalabilidade Cloud
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2 leading-relaxed">
                Nossa arquitetura proposta é projetada para rodar em ambientes serverless modernos, garantindo escalabilidade de recursos sob demanda rápida e custos de infraestrutura eficientes baseados em consumo real.
              </p>
            </div>

            <div className="prose dark:prose-invert prose-sm max-w-none text-xs space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-display font-bold text-zinc-800 dark:text-zinc-200 text-sm mb-2 flex items-center gap-1">
                    <Server size={14} className="text-industrial" /> O Stack Recomendado de Deploy
                  </h4>
                  <ul className="space-y-2 text-zinc-500 dark:text-zinc-450 list-none pl-0">
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-500 font-bold">✓</span>
                      <span><strong>Frontend:</strong> Vercel (Edge Network) garantindo menos de 50ms para entrega do bundle e otimização inicial SSR.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-500 font-bold">✓</span>
                      <span><strong>Servidor Serverless / Edge:</strong> Cloud Run (Google Cloud Platform) ou Supabase Edge Functions executando Node.js / Deno para os Webhooks recebidos.</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-500 font-bold">✓</span>
                      <span><strong>Banco de Dados:</strong> Postgres gerenciado da Supabase com Pooler de Conexão Supavisor habilitado (gerencia até 15.000 conexões ativas simultâneas).</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <span className="text-emerald-500 font-bold">✓</span>
                      <span><strong>Cache de Estoque Expresso:</strong> Redis hospedado Upstash para roteamento acelerado (TTL de 3 mintuos para leitura rápida das APIs públicas).</span>
                    </li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-display font-bold text-zinc-800 dark:text-zinc-200 text-sm mb-2 flex items-center gap-1">
                    <CheckCircle2 size={14} className="text-industrial" /> Checklist de Deploy de Produção
                  </h4>
                  <ul className="space-y-2 text-zinc-500 dark:text-zinc-450 list-none pl-0">
                    <li className="flex items-center gap-1.5">
                      <span className="p-0.5 rounded bg-amber-500/10 text-industrial text-[9px] font-mono border border-amber-500/20">PASSO 1</span>
                      <span>Configurar tokens de comunicação das marcas (JWT secrets)</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="p-0.5 rounded bg-amber-500/10 text-industrial text-[9px] font-mono border border-amber-500/20">PASSO 2</span>
                      <span>Rodar Scripts de migração SQL (criação de triggers RLS, tabelas e enums)</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="p-0.5 rounded bg-amber-500/10 text-industrial text-[9px] font-mono border border-amber-500/20">PASSO 3</span>
                      <span>Registrar Webhooks nas plataformas clientes (Shopify Partner Portal / ML App Panel)</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <span className="p-0.5 rounded bg-amber-500/10 text-industrial text-[9px] font-mono border border-amber-500/20">PASSO 4</span>
                      <span>Ativar log de métricas e monitoramento Sentry de rastreio de erros</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
