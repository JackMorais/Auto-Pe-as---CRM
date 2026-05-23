/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Lock, Mail, Building, ShieldAlert, KeyRound, ArrowRight, Check,
  Sparkles, ShieldCheck, Cpu, AlertCircle
} from 'lucide-react';
import { Tenant, Product, StockMovement, SalesOrder } from '../types';
import { INITIAL_TENANTS, INITIAL_PRODUCTS, INITIAL_MOVEMENTS, INITIAL_SALES } from '../data';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc, 
  writeBatch 
} from 'firebase/firestore';

interface AuthScreenProps {
  onLoginSuccess: (tenant: Tenant) => void;
}

export default function AuthScreen({ onLoginSuccess }: AuthScreenProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  
  // Login Form
  const [selectedTenantId, setSelectedTenantId] = useState(INITIAL_TENANTS[0].id);
  const [emailInput, setEmailInput] = useState(INITIAL_TENANTS[0].email);
  const [passwordInput, setPasswordInput] = useState('password123');

  // Registration Form
  const [regBrandName, setRegBrandName] = useState('');
  const [regCorporateName, setRegCorporateName] = useState('');
  const [regCnpj, setRegCnpj] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSelectTenant = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectedTenantId(val);
    const tenantObj = INITIAL_TENANTS.find(t => t.id === val);
    if (tenantObj) {
      setEmailInput(tenantObj.email);
      setErrorMessage(null);
    }
  };

  // Helper method to bootstrap initial products, movements, and sales in Firestore
  const bootstrapTenantDb = async (userId: string, brandName: string, corporateName: string, cnpj: string, email: string) => {
    const batch = writeBatch(db);

    // 1. Create Tenant document
    const tenantDocRef = doc(db, 'tenants', userId);
    const tenantObj: Tenant = {
      id: userId,
      name: corporateName,
      brandName: brandName,
      cnpj: cnpj || '00.000.000/0001-00',
      email: email
    };
    batch.set(tenantDocRef, tenantObj);

    // 2. Clone and write default products for visual richness
    INITIAL_PRODUCTS.forEach((p, idx) => {
      const prodId = `prod-${idx + 1}-${userId}`;
      const prodDocRef = doc(db, 'products', prodId);
      const newProduct: Product = {
        ...p,
        id: prodId,
        tenantId: userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      batch.set(prodDocRef, newProduct);
    });

    // 3. Clone and write default movements logs for analytics completeness
    INITIAL_MOVEMENTS.forEach((m, idx) => {
      const movId = `mov-${idx + 1}-${userId}`;
      const movDocRef = doc(db, 'movements', movId);
      const newMovement: StockMovement = {
        ...m,
        id: movId,
        productId: `prod-${m.productId.split('-')[1] || '01'}-${userId}`,
        tenantId: userId,
        timestamp: new Date().toISOString(),
        operator: brandName + ' Staff'
      };
      batch.set(movDocRef, newMovement);
    });

    // 4. Clone and write default sales order ledgers
    INITIAL_SALES.forEach((s, idx) => {
      const saleId = `sale-${idx + 1}-${userId}`;
      const saleDocRef = doc(db, 'sales', saleId);
      
      const newItems = s.items.map(item => ({
        ...item,
        productId: `prod-${item.productId.split('-')[1] || '02'}-${userId}`
      }));

      const newSalesOrder: SalesOrder & { tenantId: string } = {
        ...s,
        id: saleId,
        tenantId: userId,
        items: newItems,
        timestamp: new Date().toISOString()
      };
      batch.set(saleDocRef, newSalesOrder);
    });

    try {
      await batch.commit();
      return tenantObj;
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `bootstrap-${userId}`);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      // 1. Authenticate using Firebase Authentication
      let userCredential;
      try {
        userCredential = await signInWithEmailAndPassword(auth, emailInput, passwordInput);
      } catch (authErr: any) {
        // High-fidelity fallback registration for Sandbox template users
        const isSandboxUser = INITIAL_TENANTS.some(t => t.email === emailInput);
        if (isSandboxUser && authErr.code === 'auth/user-not-found' && passwordInput === 'password123') {
          // Auto-register sandbox account to make exploration 100% painless!
          const sandboxTenant = INITIAL_TENANTS.find(t => t.email === emailInput)!;
          userCredential = await createUserWithEmailAndPassword(auth, emailInput, passwordInput);
          const tenantObj = await bootstrapTenantDb(
            userCredential.user.uid,
            sandboxTenant.brandName,
            sandboxTenant.name,
            sandboxTenant.cnpj,
            sandboxTenant.email
          );
          onLoginSuccess(tenantObj);
          setIsLoading(false);
          return;
        } else if (isSandboxUser && authErr.code === 'auth/invalid-credential') {
          // If password was wrong for sandbox user
          throw new Error('Chave de Token Privado incorreta para esta marca sandbox.');
        } else {
          throw authErr;
        }
      }

      const uid = userCredential.user.uid;

      // 2. Fetch the actual tenant document from Firestore
      const tenantDocRef = doc(db, 'tenants', uid);
      const tenantSnap = await getDoc(tenantDocRef);

      if (tenantSnap.exists()) {
        onLoginSuccess(tenantSnap.data() as Tenant);
      } else {
        // Fallback or dynamically construct tenant document under firestore
        // in case auth user exists but Firestore is empty.
        const sandboxMatch = INITIAL_TENANTS.find(t => t.email === emailInput);
        const resolvedTenant = await bootstrapTenantDb(
          uid,
          sandboxMatch?.brandName || 'Autopeças Sob Medida',
          sandboxMatch?.name || 'Distribuidora Premium de Autopeças',
          sandboxMatch?.cnpj || '24.992.110/0001-33',
          emailInput
        );
        onLoginSuccess(resolvedTenant);
      }
    } catch (err: any) {
      console.error(err);
      let friendlyError = 'Ocorreu um erro no login. Por favor, revise suas credenciais.';
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        friendlyError = 'Token ou Senha incorreta. Por favor verifique e tente novamente.';
      } else if (err.code === 'auth/user-not-found') {
        friendlyError = 'E-mail não cadastrado. Marcas novas devem ser criadas na aba "Credenciar Marca".';
      } else if (err.code === 'auth/invalid-email') {
        friendlyError = 'O formato do e-mail digitado é inválido.';
      } else if (err.message) {
        friendlyError = err.message;
      }
      setErrorMessage(friendlyError);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regBrandName || !regCorporateName || !regEmail || !regPassword) {
      setErrorMessage('Por favor, preencha todas as credenciais obrigatórias.');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMessage('A senha de diretor precisa ter pelo menos 6 caracteres.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      // 1. Create client-side user account in Firebase
      const userCredential = await createUserWithEmailAndPassword(auth, regEmail, regPassword);
      const uid = userCredential.user.uid;

      // 2. Populate and save Tenant database and initial dashboard stock in Firestore
      const customTenant = await bootstrapTenantDb(
        uid,
        regBrandName,
        regCorporateName,
        regCnpj,
        regEmail
      );

      // 3. Complete authentication workflow
      onLoginSuccess(customTenant);
    } catch (err: any) {
      console.error(err);
      let friendlyError = 'Houve um problema ao credenciar sua marca.';
      if (err.code === 'auth/email-already-in-use') {
        friendlyError = 'Este e-mail corporativo já está associado a outra marca.';
      } else if (err.code === 'auth/weak-password') {
        friendlyError = 'Sua senha é muito fraca. Digite pelo menos 6 caracteres rústicos.';
      } else if (err.code === 'auth/invalid-email') {
        friendlyError = 'Formato de e-mail corporativo inválido.';
      } else if (err.message) {
        friendlyError = err.message;
      }
      setErrorMessage(friendlyError);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4 relative overflow-hidden" id="auth-screen-root">
      
      {/* Background radial highlight representing carbon automotive style */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-industrial/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-6 relative z-10 space-y-6">
        
        {/* Brand logo & presentation */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-industrial/10 border border-industrial/20 text-industrial rounded-full text-xs font-mono font-bold uppercase tracking-wider">
            <Cpu size={12} className="animate-spin text-industrial" /> Multi-Tenant Real Backend
          </div>
          <h1 className="text-3xl font-display font-extrabold text-zinc-50 tracking-tight mt-2 uppercase">
            AutoStock<span className="text-industrial text-2xl">.</span>IO
          </h1>
          <p className="text-xs text-zinc-400">
            Gestão Unificada de Estoque para Autopeças Conectado ao Firebase Cloud
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b border-zinc-800 pb-px">
          <button
            onClick={() => {
              setAuthMode('login');
              setErrorMessage(null);
            }}
            className={`flex-1 text-center py-2.5 text-xs font-mono font-bold tracking-wider cursor-pointer transition ${
              authMode === 'login' 
                ? 'text-industrial border-b-2 border-industrial bg-industrial/5' 
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            ENTRAR NA MARCA
          </button>
          <button
            onClick={() => {
              setAuthMode('register');
              setErrorMessage(null);
            }}
            className={`flex-1 text-center py-2.5 text-xs font-mono font-bold tracking-wider cursor-pointer transition ${
              authMode === 'register' 
                ? 'text-industrial border-b-2 border-industrial bg-industrial/5' 
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            CREDENCIAR MARCA
          </button>
        </div>

        {/* Error Message Alert */}
        {errorMessage && (
          <div className="p-3 bg-red-950/40 border border-red-900/50 rounded-lg flex items-start gap-2.5 text-rose-200 text-xs animate-fadeIn">
            <AlertCircle size={16} className="text-rose-500 shrink-0 mt-0.5" />
            <p className="leading-relaxed font-medium">{errorMessage}</p>
          </div>
        )}

        {/* Auth Forms */}
        {authMode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
            
            {/* Quick Select Tenant */}
            <div className="bg-zinc-800/40 p-3 rounded border border-zinc-800 space-y-1">
              <span className="text-[10px] text-zinc-450 uppercase block font-mono font-bold">Autopreencher com Marca Sandbox</span>
              <select
                onChange={handleSelectTenant}
                value={selectedTenantId}
                className="w-full bg-zinc-900 border border-zinc-700 text-indigo-300 rounded p-1.5 focus:outline-none focus:border-industrial cursor-pointer text-[11px]"
              >
                {INITIAL_TENANTS.map(t => (
                  <option key={t.id} value={t.id}>{t.name} ({t.brandName})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-zinc-400 font-medium mb-1.5 font-mono">
                E-mail Administrativo
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 text-zinc-500" size={14} />
                <input
                  type="email"
                  required
                  placeholder="admin@metalleve.com.br"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="w-full bg-zinc-950 border border-zinc-805 rounded pl-9 pr-3 py-2 text-zinc-200 placeholder-zinc-700 focus:outline-none focus:border-industrial text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-zinc-400 font-medium mb-1.5 font-mono">
                Senha de Token Privado *
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 text-zinc-500" size={14} />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="w-full bg-zinc-950 border border-zinc-805 rounded pl-9 pr-3 py-2 text-zinc-200 focus:outline-none focus:border-industrial text-sm font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-industrial hover:bg-zinc-100/90 text-zinc-950 font-bold font-mono tracking-wider py-2.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 mt-2 disabled:opacity-55 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>CONECTANDO AO CLOUD DATABASE...</>
              ) : (
                <>
                  EFETUAR LOGIN DA MARCA <ArrowRight size={13} />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
            
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-zinc-400 font-medium mb-1.5 font-mono">
                  Nome Curto Fantasia (Marca) *
                </label>
                <div className="relative">
                  <Building className="absolute left-3 top-2.5 text-zinc-500" size={14} />
                  <input
                    type="text"
                    required
                    placeholder="Ex: Cofap, Bosch, Fras-le"
                    value={regBrandName}
                    onChange={(e) => {
                      setRegBrandName(e.target.value);
                      setErrorMessage(null);
                    }}
                    className="w-full bg-zinc-950 border border-zinc-805 rounded pl-9 pr-3 py-2 text-zinc-200 placeholder-zinc-700 focus:outline-none focus:border-industrial font-sans text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 font-medium mb-1.5 font-mono">
                  Razão Social Corporativa *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Cofap Suspensões Ltda."
                  value={regCorporateName}
                  onChange={(e) => {
                    setRegCorporateName(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="w-full bg-zinc-950 border border-zinc-805 rounded p-2 text-zinc-200 placeholder-zinc-700 focus:outline-none focus:border-industrial font-sans text-xs"
                />
              </div>

              <div>
                <label className="block text-zinc-400 font-medium mb-1.5 font-mono">
                  CNPJ Registrado *
                </label>
                <input
                  type="text"
                  placeholder="98.765.432/0001-10"
                  value={regCnpj}
                  onChange={(e) => {
                    setRegCnpj(e.target.value);
                    setErrorMessage(null);
                  }}
                  className="w-full bg-zinc-950 border border-zinc-805 rounded p-2 text-zinc-200 placeholder-zinc-700 focus:outline-none focus:border-industrial text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-zinc-400 font-medium mb-1.5 font-mono">
                E-mail Corporativo Admin *
              </label>
              <input
                type="email"
                required
                placeholder="nome@marca.com.br"
                value={regEmail}
                onChange={(e) => {
                  setRegEmail(e.target.value);
                  setErrorMessage(null);
                }}
                className="w-full bg-zinc-950 border border-zinc-805 rounded p-2 text-zinc-200 placeholder-zinc-700 focus:outline-none focus:border-industrial text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-zinc-400 font-medium mb-1.5 font-mono">
                Senha Segura de Diretor *
              </label>
              <input
                type="password"
                required
                placeholder="Mínimo de 6 caracteres"
                value={regPassword}
                onChange={(e) => {
                  setRegPassword(e.target.value);
                  setErrorMessage(null);
                }}
                className="w-full bg-zinc-950 border border-zinc-805 rounded p-2 text-zinc-220 focus:outline-none focus:border-industrial text-sm font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-industrial hover:bg-zinc-100 text-zinc-950 font-bold font-mono tracking-wider py-2.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2 mt-2 disabled:opacity-55 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>ATIVANDO COMPACTAÇÃO ERP...</>
              ) : (
                <>
                  CREDENCIAR MARCA E ENTRAR <ArrowRight size={13} />
                </>
              )}
            </button>
          </form>
        )}

        {/* Informative RLS Banner */}
        <div className="bg-zinc-950/80 p-3 rounded border border-zinc-850 flex gap-2 items-start text-[10px] text-zinc-500 leading-normal">
          <ShieldAlert size={16} className="text-industrial shrink-0 mt-0.5" />
          <p>
            Toda sua atividade de estoque e transações ERP estão 105% asseguradas e isoladas sob a chave <strong>Tenant ID Privado</strong> do seu Firebase Auth, inacessível por outros Tenants.
          </p>
        </div>

      </div>

    </div>
  );
}
