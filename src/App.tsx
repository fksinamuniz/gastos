import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Receipt, 
  Users, 
  Settings, 
  Plus, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  Trash2, 
  Edit2, 
  Filter, 
  X,
  TrendingUp,
  TrendingDown,
  Wallet,
  AlertCircle,
  Menu,
  CheckCircle2,
  Utensils, Car, HeartPulse, GraduationCap, Gamepad2, Home, MoreHorizontal
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, Legend
} from 'recharts';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, isWithinInterval, parseISO, startOfDay, endOfDay, subMonths as dateSubMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// --- Utils ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types & Constants ---
import { DEFAULT_CATEGORIES, DEFAULT_MEMBERS, INITIAL_TRANSACTIONS, Transaction, Category, FamilyMember } from './types';

const ICON_MAP: Record<string, any> = {
  Utensils, Car, HeartPulse, GraduationCap, Gamepad2, Home, MoreHorizontal
};

// --- App Component ---
export default function App() {
  // State
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('family_finance_transactions');
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });
  
  const [categories, setCategories] = useState<Category[]>(() => {
    const saved = localStorage.getItem('family_finance_categories');
    return saved ? JSON.parse(saved) : DEFAULT_CATEGORIES;
  });

  const [members, setMembers] = useState<FamilyMember[]>(() => {
    const saved = localStorage.getItem('family_finance_members');
    return saved ? JSON.parse(saved) : DEFAULT_MEMBERS;
  });

  const [currentDate, setCurrentDate] = useState(new Date());
  const [activeTab, setActiveTab] = useState<'dashboard' | 'transactions' | 'management'>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  // Filters state
  const [filterText, setFilterText] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [filterCategories, setFilterCategories] = useState<string[]>([]);
  const [filterMembers, setFilterMembers] = useState<string[]>([]);

  // LocalStorage Persistence
  useEffect(() => {
    localStorage.setItem('family_finance_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('family_finance_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('family_finance_members', JSON.stringify(members));
  }, [members]);

  // Toast auto-hide
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // --- Derived Data ---
  const currentMonthTransactions = useMemo(() => {
    const start = startOfMonth(currentDate);
    const end = endOfMonth(currentDate);
    return transactions.filter(t => {
      const date = parseISO(t.date);
      return isWithinInterval(date, { start, end });
    });
  }, [transactions, currentDate]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const monthStart = startOfMonth(currentDate);
      const monthEnd = endOfMonth(currentDate);
      const tDate = parseISO(t.date);
      
      const inMonth = isWithinInterval(tDate, { start: monthStart, end: monthEnd });
      const matchesText = t.description.toLowerCase().includes(filterText.toLowerCase());
      const matchesType = filterType === 'all' || t.type === filterType;
      const matchesCategory = filterCategories.length === 0 || filterCategories.includes(t.categoryId);
      const matchesMember = filterMembers.length === 0 || filterMembers.includes(t.memberId);

      return inMonth && matchesText && matchesType && matchesCategory && matchesMember;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, currentDate, filterText, filterType, filterCategories, filterMembers]);

  // Stats
  const stats = useMemo(() => {
    const income = currentMonthTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const expense = currentMonthTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    const balance = income - expense;
    const maxExpense = currentMonthTransactions
      .filter(t => t.type === 'expense')
      .reduce((max, t) => (t.amount > max.amount ? t : max), { amount: 0, description: 'Nenhuma' } as any);
    
    const totalBudget = categories.reduce((acc, c) => acc + c.budget, 0);
    const budgetUsage = totalBudget > 0 ? (expense / totalBudget) * 100 : 0;

    return { income, expense, balance, maxExpense, budgetUsage, totalBudget };
  }, [currentMonthTransactions, categories]);

  // Chart Data
  const categoryChartData = useMemo(() => {
    return categories.map(cat => {
      const total = currentMonthTransactions
        .filter(t => t.categoryId === cat.id && t.type === 'expense')
        .reduce((acc, t) => acc + t.amount, 0);
      return { name: cat.name, value: total, color: cat.color };
    }).filter(d => d.value > 0);
  }, [currentMonthTransactions, categories]);

  const memberChartData = useMemo(() => {
    return members.map(m => {
      const total = currentMonthTransactions
        .filter(t => t.memberId === m.id && t.type === 'expense')
        .reduce((acc, t) => acc + t.amount, 0);
      return { name: m.name, value: total, color: m.color };
    }).filter(d => d.value > 0);
  }, [currentMonthTransactions, members]);

  const trendChartData = useMemo(() => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = dateSubMonths(currentDate, i);
      const start = startOfMonth(d);
      const end = endOfMonth(d);
      const monthLabel = format(d, 'MMM/yy', { locale: ptBR });
      
      const monthExpenses = transactions
        .filter(t => t.type === 'expense' && isWithinInterval(parseISO(t.date), { start, end }))
        .reduce((acc, t) => acc + t.amount, 0);
      
      const monthIncome = transactions
        .filter(t => t.type === 'income' && isWithinInterval(parseISO(t.date), { start, end }))
        .reduce((acc, t) => acc + t.amount, 0);

      months.push({ name: monthLabel, despesas: monthExpenses, receitas: monthIncome });
    }
    return months;
  }, [transactions, currentDate]);

  // --- Handlers ---
  const handleSaveTransaction = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      id: editingTransaction?.id || Date.now().toString(),
      date: formData.get('date') as string,
      description: formData.get('description') as string,
      amount: parseFloat(formData.get('amount') as string),
      type: formData.get('type') as 'income' | 'expense',
      categoryId: formData.get('categoryId') as string,
      memberId: formData.get('memberId') as string,
    };

    if (editingTransaction) {
      setTransactions(prev => prev.map(t => t.id === editingTransaction.id ? data : t));
      showToast('Transação atualizada com sucesso!', 'success');
    } else {
      setTransactions(prev => [...prev, data]);
      showToast('Transação cadastrada com sucesso!', 'success');
    }
    setIsModalOpen(false);
    setEditingTransaction(null);
  };

  const handleDeleteTransaction = (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta transação?')) {
      setTransactions(prev => prev.filter(t => t.id !== id));
      showToast('Transação excluída!', 'success');
    }
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
  };

  const exportCSV = () => {
    const headers = ['Data', 'Descrição', 'Valor', 'Tipo', 'Categoria', 'Membro'];
    const rows = filteredTransactions.map(t => {
      const cat = categories.find(c => c.id === t.categoryId)?.name || '';
      const mem = members.find(m => m.id === t.memberId)?.name || '';
      return [t.date, t.description, t.amount, t.type === 'income' ? 'Receita' : 'Despesa', cat, mem];
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers, ...rows].map(e => e.join(",")).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `financas_${format(currentDate, 'yyyy-MM')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- Components ---
  const Sidebar = () => (
    <aside className={cn(
      "fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-300 ease-in-out lg:translate-x-0",
      isSidebarOpen ? "translate-x-0" : "-translate-x-full"
    )}>
      <div className="p-6">
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-emerald-500 p-2 rounded-lg">
            <Wallet className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">FinanFamília</h1>
        </div>
        <nav className="space-y-2">
          <SidebarLink 
            icon={<LayoutDashboard size={20} />} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => { setActiveTab('dashboard'); setIsSidebarOpen(false); }} 
          />
          <SidebarLink 
            icon={<Receipt size={20} />} 
            label="Transações" 
            active={activeTab === 'transactions'} 
            onClick={() => { setActiveTab('transactions'); setIsSidebarOpen(false); }} 
          />
          <SidebarLink 
            icon={<Settings size={20} />} 
            label="Gerenciamento" 
            active={activeTab === 'management'} 
            onClick={() => { setActiveTab('management'); setIsSidebarOpen(false); }} 
          />
        </nav>
      </div>
    </aside>
  );

  const SidebarLink = ({ icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 w-full px-4 py-3 rounded-lg transition-colors",
        active ? "bg-emerald-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
      )}
    >
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <Sidebar />

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 flex flex-col min-w-0">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30 px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 max-w-7xl mx-auto w-full">
            <button 
              className="lg:hidden p-2 text-slate-600"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu size={24} />
            </button>

            <div className="flex items-center gap-2 sm:gap-4">
              <button 
                onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                className="p-1 hover:bg-slate-100 rounded-full"
              >
                <ChevronLeft size={20} />
              </button>
              <h2 className="text-lg font-semibold min-w-[140px] text-center capitalize">
                {format(currentDate, 'MMMM yyyy', { locale: ptBR })}
              </h2>
              <button 
                onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                className="p-1 hover:bg-slate-100 rounded-full"
              >
                <ChevronRight size={20} />
              </button>
            </div>

            <button 
              onClick={() => { setEditingTransaction(null); setIsModalOpen(true); }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition-shadow shadow-sm"
            >
              <Plus size={20} />
              <span className="hidden sm:inline">Nova Transação</span>
            </button>
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard 
                  title="Receita Mensal" 
                  value={stats.income} 
                  icon={<TrendingUp className="text-emerald-600" />} 
                  color="text-emerald-600"
                />
                <StatCard 
                  title="Total de Gastos" 
                  value={stats.expense} 
                  icon={<TrendingDown className="text-red-600" />} 
                  color="text-red-600"
                />
                <StatCard 
                  title="Saldo Disponível" 
                  value={stats.balance} 
                  icon={<Wallet className="text-blue-600" />} 
                  color={stats.balance >= 0 ? "text-emerald-600" : "text-red-600"}
                />
                <StatCard 
                  title="Maior Gasto" 
                  value={stats.maxExpense.amount} 
                  subtitle={stats.maxExpense.description}
                  icon={<AlertCircle className="text-amber-600" />} 
                  color="text-slate-900"
                />
              </div>

              {/* Budget Progress */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-end mb-4">
                  <div>
                    <h3 className="font-semibold text-slate-900">Orçamento Mensal</h3>
                    <p className="text-sm text-slate-500">Uso do limite total definido por categoria</p>
                  </div>
                  <span className="text-lg font-bold text-slate-900">
                    {stats.budgetUsage.toFixed(1)}%
                  </span>
                </div>
                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className={cn(
                      "h-full transition-all duration-500",
                      stats.budgetUsage > 90 ? "bg-red-500" : stats.budgetUsage > 70 ? "bg-amber-500" : "bg-emerald-500"
                    )}
                    style={{ width: `${Math.min(stats.budgetUsage, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between mt-2 text-xs text-slate-500">
                  <span>Gasto: R$ {stats.expense.toLocaleString('pt-BR')}</span>
                  <span>Meta: R$ {stats.totalBudget.toLocaleString('pt-BR')}</span>
                </div>
              </div>

              {/* Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm min-h-[400px]">
                  <h3 className="font-semibold text-slate-900 mb-6">Gastos por Categoria</h3>
                  {categoryChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={categoryChartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `R$ ${val}`} />
                        <Tooltip 
                          formatter={(val) => [`R$ ${val}`, 'Gasto']}
                          contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        />
                        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                          {categoryChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <EmptyState />}
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm min-h-[400px]">
                  <h3 className="font-semibold text-slate-900 mb-6">Distribuição por Membro</h3>
                  {memberChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={memberChartData}
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {memberChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(val) => [`R$ ${val}`, 'Total']}
                          contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        />
                        <Legend verticalAlign="bottom" height={36}/>
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <EmptyState />}
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm min-h-[400px] lg:col-span-2">
                  <h3 className="font-semibold text-slate-900 mb-6">Evolução dos Últimos 6 Meses</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={trendChartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `R$ ${val}`} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      />
                      <Legend />
                      <Line type="monotone" dataKey="receitas" stroke="#10B981" strokeWidth={2} dot={{ fill: '#10B981' }} activeDot={{ r: 8 }} />
                      <Line type="monotone" dataKey="despesas" stroke="#EF4444" strokeWidth={2} dot={{ fill: '#EF4444' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="space-y-6">
              {/* Filters Panel */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                    <Filter size={18} />
                    Filtros
                  </h3>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => {
                        setFilterText('');
                        setFilterType('all');
                        setFilterCategories([]);
                        setFilterMembers([]);
                      }}
                      className="text-sm text-slate-500 hover:text-slate-800 font-medium"
                    >
                      Limpar filtros
                    </button>
                    <button 
                      onClick={exportCSV}
                      className="text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <Download size={16} />
                      Exportar CSV
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Busca</label>
                    <input 
                      type="text" 
                      placeholder="Descrição..."
                      value={filterText}
                      onChange={(e) => setFilterText(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Tipo</label>
                    <select 
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value="all">Todos</option>
                      <option value="income">Receitas</option>
                      <option value="expense">Despesas</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Categoria</label>
                    <select 
                      multiple
                      value={filterCategories}
                      onChange={(e) => setFilterCategories(Array.from(e.target.selectedOptions, option => option.value))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none h-10"
                    >
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Membro</label>
                    <select 
                      multiple
                      value={filterMembers}
                      onChange={(e) => setFilterMembers(Array.from(e.target.selectedOptions, option => option.value))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none h-10"
                    >
                      {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {/* Transactions List */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Data</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Descrição</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Categoria</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Membro</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Valor</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-center">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTransactions.length > 0 ? filteredTransactions.map((t) => {
                        const cat = categories.find(c => c.id === t.categoryId);
                        const mem = members.find(m => m.id === t.memberId);
                        const Icon = cat ? ICON_MAP[cat.icon] : MoreHorizontal;

                        return (
                          <tr key={t.id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="px-6 py-4 text-sm text-slate-600">
                              {format(parseISO(t.date), 'dd/MM/yy')}
                            </td>
                            <td className="px-6 py-4">
                              <span className="font-medium text-slate-900">{t.description}</span>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <div 
                                  className="w-8 h-8 rounded-full flex items-center justify-center" 
                                  style={{ backgroundColor: `${cat?.color}15`, color: cat?.color }}
                                >
                                  {Icon && <Icon size={16} />}
                                </div>
                                <span className="text-sm text-slate-600">{cat?.name}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: mem?.color }} />
                                <span className="text-sm text-slate-600">{mem?.name}</span>
                              </div>
                            </td>
                            <td className={cn(
                              "px-6 py-4 text-sm font-bold text-right",
                              t.type === 'income' ? "text-emerald-600" : "text-red-600"
                            )}>
                              {t.type === 'income' ? '+' : '-'} R$ {t.amount.toLocaleString('pt-BR')}
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center justify-center gap-2">
                                <button 
                                  onClick={() => { setEditingTransaction(t); setIsModalOpen(true); }}
                                  className="p-1.5 text-slate-400 hover:text-blue-600 transition-colors"
                                >
                                  <Edit2 size={16} />
                                </button>
                                <button 
                                  onClick={() => handleDeleteTransaction(t.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      }) : (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                            Nenhuma transação encontrada com os filtros aplicados.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'management' && (
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Categories Management */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">Categorias</h3>
                    <button className="text-emerald-600 font-medium text-sm hover:underline">Adicionar Nova</button>
                  </div>
                  <div className="space-y-3">
                    {categories.map(cat => (
                      <div key={cat.id} className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-10 h-10 rounded-lg flex items-center justify-center"
                            style={{ backgroundColor: `${cat.color}15`, color: cat.color }}
                          >
                            {React.createElement(ICON_MAP[cat.icon] || MoreHorizontal, { size: 20 })}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{cat.name}</p>
                            <p className="text-xs text-slate-500">Orçamento: R$ {cat.budget}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                           <button className="p-1.5 text-slate-400 hover:text-slate-600"><Edit2 size={16}/></button>
                           <button className="p-1.5 text-slate-400 hover:text-red-600"><Trash2 size={16}/></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Members Management */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">Membros da Família</h3>
                    <button className="text-emerald-600 font-medium text-sm hover:underline">Adicionar Novo</button>
                  </div>
                  <div className="space-y-3">
                    {members.map(member => (
                      <div key={member.id} className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                            style={{ backgroundColor: member.color }}
                          >
                            {member.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{member.name}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                           <button className="p-1.5 text-slate-400 hover:text-slate-600"><Edit2 size={16}/></button>
                           <button className="p-1.5 text-slate-400 hover:text-red-600"><Trash2 size={16}/></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
             </div>
          )}
        </div>
      </main>

      {/* Transaction Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-bold text-slate-900">
                {editingTransaction ? 'Editar Transação' : 'Nova Transação'}
              </h3>
              <button 
                onClick={() => { setIsModalOpen(false); setEditingTransaction(null); }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSaveTransaction} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tipo</label>
                  <div className="flex p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => {
                         const form = document.getElementById('trans-form') as HTMLFormElement;
                         const typeInput = form.elements.namedItem('type') as HTMLInputElement;
                         typeInput.value = 'expense';
                         document.getElementById('type-expense-btn')?.classList.add('bg-white', 'shadow-sm');
                         document.getElementById('type-income-btn')?.classList.remove('bg-white', 'shadow-sm');
                      }}
                      id="type-expense-btn"
                      className="flex-1 py-1.5 text-sm font-medium rounded-md transition-all bg-white shadow-sm"
                    >
                      Despesa
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const form = document.getElementById('trans-form') as HTMLFormElement;
                        const typeInput = form.elements.namedItem('type') as HTMLInputElement;
                        typeInput.value = 'income';
                        document.getElementById('type-income-btn')?.classList.add('bg-white', 'shadow-sm');
                        document.getElementById('type-expense-btn')?.classList.remove('bg-white', 'shadow-sm');
                     }}
                      id="type-income-btn"
                      className="flex-1 py-1.5 text-sm font-medium rounded-md transition-all"
                    >
                      Receita
                    </button>
                    <input type="hidden" name="type" defaultValue={editingTransaction?.type || 'expense'} />
                  </div>
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Descrição</label>
                  <input 
                    name="description" 
                    required 
                    defaultValue={editingTransaction?.description}
                    placeholder="Ex: Aluguel, Supermercado..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" 
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Valor (R$)</label>
                  <input 
                    name="amount" 
                    type="number" 
                    step="0.01" 
                    required 
                    defaultValue={editingTransaction?.amount}
                    placeholder="0,00"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" 
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Data</label>
                  <input 
                    name="date" 
                    type="date" 
                    required 
                    defaultValue={editingTransaction?.date || format(new Date(), 'yyyy-MM-dd')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none" 
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Categoria</label>
                  <select 
                    name="categoryId" 
                    required 
                    defaultValue={editingTransaction?.categoryId || '1'}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Membro</label>
                  <select 
                    name="memberId" 
                    required 
                    defaultValue={editingTransaction?.memberId || 'm1'}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => { setIsModalOpen(false); setEditingTransaction(null); }}
                  className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 font-medium rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="flex-1 px-4 py-2 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 transition-shadow shadow-sm"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={cn(
          "fixed bottom-6 left-1/2 -translate-x-1/2 z-[110] flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg border animate-in slide-in-from-bottom-5",
          toast.type === 'success' ? "bg-emerald-50 border-emerald-100 text-emerald-800" : "bg-red-50 border-red-100 text-red-800"
        )}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color, subtitle }: { title: string, value: number, icon: any, color: string, subtitle?: string }) {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
      <div className="flex justify-between items-start mb-2">
        <span className="text-sm font-medium text-slate-500">{title}</span>
        <div className="p-2 bg-slate-50 rounded-lg">{icon}</div>
      </div>
      <div className={cn("text-2xl font-bold mb-1", color)}>
        R$ {value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
      </div>
      {subtitle && <p className="text-xs text-slate-400 truncate">Mais caro: {subtitle}</p>}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full py-12 text-slate-400">
      <AlertCircle size={48} className="mb-4 opacity-20" />
      <p>Nenhum dado para exibir neste período.</p>
    </div>
  );
}
