import React, { useState, useEffect, useMemo } from 'react';
import { 
  PieChart, Pie, Cell, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { 
  Wallet, TrendingUp, TrendingDown, Plus, Trash2, Edit2, X, ShoppingBag, Coffee, Car, Zap, Home, Menu 
} from 'lucide-react';

// --- Constants & Config ---
const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6'];

const INITIAL_DATA = [
  { id: 1, title: 'Freelance Design', amount: 2500, type: 'income', category: 'Salary', date: '2023-10-25' },
  { id: 2, title: 'Grocery Market', amount: 85, type: 'expense', category: 'Food', date: '2023-10-26' },
  { id: 3, title: 'Electric Bill', amount: 120, type: 'expense', category: 'Bills', date: '2023-10-24' },
  { id: 4, title: 'Uber Ride', amount: 45, type: 'expense', category: 'Travel', date: '2023-10-23' },
  { id: 5, title: 'New Headphones', amount: 150, type: 'expense', category: 'Shopping', date: '2023-10-22' },
];

const CATEGORY_ICONS = {
  Food: <Coffee size={18} />,
  Travel: <Car size={18} />,
  Bills: <Zap size={18} />,
  Shopping: <ShoppingBag size={18} />,
  Housing: <Home size={18} />,
  Salary: <Wallet size={18} />,
  Other: <Wallet size={18} />
};

// --- Helper Hooks ---
const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  const setValue = (value) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      window.localStorage.setItem(key, JSON.stringify(valueToStore));
    } catch (error) {
      console.error(error);
    }
  };
  return [storedValue, setValue];
};

// --- Components ---

const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-slate-900/30 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-4xl p-8 w-full max-w-md shadow-2xl scale-100 animate-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">{title}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <X size={20} className="text-slate-400" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

const StatText = ({ label, value, subtext, trend, trendUp }) => (
  <div className="flex flex-col">
    <span className="text-slate-400 text-xs font-bold tracking-widest uppercase mb-2">{label}</span>
    <span className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight">{value}</span>
    <div className="flex items-center gap-2 mt-3">
      {trend && (
        <span className={`flex items-center gap-1 text-sm font-bold ${trendUp ? 'text-emerald-500' : 'text-rose-500'}`}>
          {trendUp ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          {trend}
        </span>
      )}
      {subtext && <span className="text-slate-400 text-sm font-medium">{subtext}</span>}
    </div>
  </div>
);

const TransactionItem = ({ t, onDelete, onEdit }) => (
  <div className="group flex items-center justify-between py-4 px-4 -mx-4 rounded-2xl hover:bg-white hover:shadow-lg hover:shadow-slate-200/50 transition-all duration-300 border border-transparent hover:border-slate-100">
    <div className="flex items-center gap-4">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${t.type === 'income' ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
        {CATEGORY_ICONS[t.category] || <Wallet size={18} />}
      </div>
      <div>
        <h4 className="font-bold text-slate-800 text-base">{t.title}</h4>
        <p className="text-slate-400 text-xs font-semibold uppercase tracking-wide mt-0.5">{t.date} • {t.category}</p>
      </div>
    </div>
    <div className="text-right flex items-center gap-6">
      <span className={`font-bold text-lg tracking-tight ${t.type === 'income' ? 'text-emerald-600' : 'text-slate-800'}`}>
        {t.type === 'income' ? '+' : '-'}₹{Math.abs(t.amount).toLocaleString()}
      </span>
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0 duration-200">
        <button onClick={() => onEdit(t)} className="p-2 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl transition-colors">
          <Edit2 size={16} />
        </button>
        <button onClick={() => onDelete(t.id)} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors">
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  </div>
);

const App = () => {
  const [transactions, setTransactions] = useLocalStorage('moneychart_transactions', INITIAL_DATA);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  // Form State
  const [formData, setFormData] = useState({ title: '', amount: '', type: 'expense', category: 'Food', date: new Date().toISOString().split('T')[0] });

  // --- Derived State (Calculations) ---
  const { totalBalance, totalIncome, totalExpense, categoryData, chartData } = useMemo(() => {
    const income = transactions.filter(t => t.type === 'income').reduce((acc, t) => acc + Number(t.amount), 0);
    const expense = transactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + Number(t.amount), 0);
    
    // Category Breakdown for Pie Chart
    const catStats = transactions
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + Number(t.amount);
        return acc;
      }, {});
    
    const pieData = Object.keys(catStats).map((key, index) => ({
      name: key,
      value: catStats[key],
      color: COLORS[index % COLORS.length]
    }));

    // Mock History Data (Simulated for visualization)
    const history = [
      { name: 'Mon', balance: income * 0.4 },
      { name: 'Tue', balance: income * 0.5 },
      { name: 'Wed', balance: income * 0.45 },
      { name: 'Thu', balance: income * 0.6 },
      { name: 'Fri', balance: income * 0.7 },
      { name: 'Sat', balance: income * 0.8 },
      { name: 'Sun', balance: income - expense },
    ];

    return {
      totalBalance: income - expense,
      totalIncome: income,
      totalExpense: expense,
      categoryData: pieData,
      chartData: history
    };
  }, [transactions]);

  // --- Handlers ---
  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingId) {
      setTransactions(transactions.map(t => t.id === editingId ? { ...formData, id: editingId, amount: Number(formData.amount) } : t));
    } else {
      setTransactions([...transactions, { ...formData, id: Date.now(), amount: Number(formData.amount) }]);
    }
    handleCloseModal();
  };

  const handleDelete = (id) => {
    if (window.confirm('Delete this transaction?')) {
      setTransactions(transactions.filter(t => t.id !== id));
    }
  };

  const handleEdit = (t) => {
    setFormData(t);
    setEditingId(t.id);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData({ title: '', amount: '', type: 'expense', category: 'Food', date: new Date().toISOString().split('T')[0] });
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans selection:bg-emerald-100 pb-20">
      
      {/* --- Minimal Navbar --- */}
      <nav className="sticky top-0 z-40 bg-[#f8fafc]/80 backdrop-blur-xl border-b border-slate-200/50 px-6 py-5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-slate-900 text-white p-2.5 rounded-xl shadow-lg shadow-slate-900/20">
              <Wallet size={20} />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">MoneyChart</span>
          </div>
          
          <div className="hidden md:flex items-center gap-8">
            {['Dashboard', 'Reports', 'Budget', 'Settings'].map(item => (
              <a key={item} href="#" className="text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors">
                {item}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <button className="md:hidden p-2 text-slate-500">
              <Menu size={24} />
            </button>
            <div className="w-10 h-10 rounded-full bg-emerald-100 ring-4 ring-white shadow-sm overflow-hidden cursor-pointer hover:ring-emerald-100 transition-all">
              <img src="https://api.dicebear.com/7.x/notionists/svg?seed=Alex" alt="User" />
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 pt-12">
        
        {/* --- Top Section: Stats & Action --- */}
        <section className="flex flex-col md:flex-row items-end justify-between gap-8 mb-16 animate-in slide-in-from-bottom-4 duration-700">
          <div className="space-y-4 max-w-2xl">
            <h1 className="text-4xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
              Financial Overview
            </h1>
            <p className="text-lg md:text-xl text-slate-500 font-medium leading-relaxed">
              Welcome back, Alex. You have <span className="text-emerald-600 font-bold decoration-emerald-200 decoration-2 underline-offset-4 underline">₹{totalBalance.toLocaleString()}</span> available to spend this month.
            </p>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="group shrink-0 flex items-center gap-3 bg-slate-900 text-white px-8 py-4 rounded-full font-bold shadow-xl shadow-slate-900/10 hover:scale-105 hover:bg-slate-800 transition-all active:scale-95"
          >
            <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
            Add Transaction
          </button>
        </section>

        {/* --- Metrics Row --- */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-20 border-b border-slate-200 pb-12">
          <StatText 
            label="Total Balance" 
            value={`₹${totalBalance.toLocaleString()}`} 
            trend="+2.5%" 
            trendUp={true} 
            subtext="vs last month"
          />
          <StatText 
            label="Total Income" 
            value={`₹${totalIncome.toLocaleString()}`} 
            trend="+12%" 
            trendUp={true} 
            subtext="this month"
          />
          <StatText 
            label="Total Expenses" 
            value={`₹${totalExpense.toLocaleString()}`} 
            trend="+5%" 
            trendUp={false} 
            subtext="spending rate"
          />
        </section>

        {/* --- Main Content Grid --- */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
          
          {/* Left: Charts & Visuals (Takes up 7 cols) */}
          <div className="lg:col-span-7 space-y-16">
            
            {/* Area Chart Section */}
            <div className="group">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-bold text-slate-900">Cash Flow</h3>
                <select className="bg-transparent text-sm font-bold text-slate-400 cursor-pointer focus:outline-none hover:text-emerald-600 transition-colors uppercase tracking-wide">
                  <option>Last 7 Days</option>
                  <option>Last Month</option>
                  <option>This Year</option>
                </select>
              </div>
              <div className="h-87.5 w-full -ml-4 bg-white/50 rounded-3xl p-4 border border-slate-100 shadow-sm group-hover:shadow-md transition-shadow duration-500">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorBal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 600}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 600}} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: 'none', color: '#fff', padding: '12px' }}
                      itemStyle={{ color: '#fff', fontWeight: 600 }}
                      cursor={{ stroke: '#cbd5e1', strokeWidth: 1, strokeDasharray: '4 4' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="balance" 
                      stroke="#10b981" 
                      strokeWidth={4} 
                      fillOpacity={1} 
                      fill="url(#colorBal)" 
                      activeDot={{ r: 6, strokeWidth: 0, fill: '#065f46' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pie Chart Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center bg-white rounded-[2.5rem] p-8 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] border border-slate-100">
               <div className="h-62.5 relative">
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        innerRadius={65}
                        outerRadius={85}
                        paddingAngle={5}
                        dataKey="value"
                        cornerRadius={6}
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip 
                         contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                         itemStyle={{ color: '#1e293b', fontWeight: 'bold' }}
                      />
                    </PieChart>
                 </ResponsiveContainer>
                 {/* Center Text */}
                 <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-3xl font-bold text-slate-800">{categoryData.length}</span>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cats</span>
                 </div>
               </div>
               
               {/* Custom Legend */}
               <div className="space-y-5">
                 <h3 className="text-xl font-bold text-slate-900 mb-2">Spending Breakdown</h3>
                 <div className="space-y-3">
                   {categoryData.length > 0 ? categoryData.map((cat, i) => (
                     <div key={i} className="flex items-center justify-between group cursor-pointer hover:bg-slate-50 p-2 rounded-xl transition-colors -mx-2">
                        <div className="flex items-center gap-3">
                          <span className="w-3 h-3 rounded-full ring-2 ring-white shadow-sm" style={{ backgroundColor: cat.color }}></span>
                          <span className="text-slate-600 font-semibold text-sm group-hover:text-slate-900">{cat.name}</span>
                        </div>
                        <span className="font-bold text-slate-900 text-sm">₹{cat.value}</span>
                     </div>
                   )) : <p className="text-slate-400 italic">No expenses yet.</p>}
                 </div>
               </div>
            </div>

          </div>

          {/* Right: Transactions List (Takes up 5 cols) */}
          <div className="lg:col-span-5 relative">
            <div className="sticky top-32">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-bold text-slate-900">Transactions</h3>
                <button className="text-emerald-600 text-sm font-bold hover:text-emerald-700 transition-colors">View All</button>
              </div>

              {/* Transaction List Container */}
              <div className="space-y-2">
                {transactions.length > 0 ? (
                  transactions.slice().reverse().map((t) => (
                    <TransactionItem key={t.id} t={t} onDelete={handleDelete} onEdit={handleEdit} />
                  ))
                ) : (
                  <div className="text-center py-16 bg-white rounded-4xl border-2 border-dashed border-slate-100">
                    <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                       <Wallet size={24} />
                    </div>
                    <p className="text-slate-400 font-medium">No transactions found.</p>
                  </div>
                )}
              </div>
              
              {/* Decorative Gradient Background */}
              <div className="absolute -z-10 top-0 right-0 w-80 h-80 bg-purple-200 rounded-full blur-[100px] opacity-20 pointer-events-none mix-blend-multiply"></div>
              <div className="absolute -z-10 bottom-0 left-0 w-80 h-80 bg-emerald-200 rounded-full blur-[100px] opacity-20 pointer-events-none mix-blend-multiply"></div>
            </div>
          </div>
        </div>
      </main>

      {/* --- Footer --- */}
      <footer className="max-w-7xl mx-auto px-6 mt-24 py-12 border-t border-slate-200 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2 opacity-40 hover:opacity-100 transition-opacity">
          <Wallet size={18} />
          <span className="font-semibold tracking-tight">MoneyChart</span>
        </div>
        <p className="text-slate-400 text-sm font-medium">
          © 2026 MoneyChart Inc. Designed with human touch.
        </p>
        <div className="flex gap-8 text-sm font-semibold text-slate-400">
          <a href="#" className="hover:text-slate-900 transition-colors">Privacy</a>
          <a href="#" className="hover:text-slate-900 transition-colors">Terms</a>
          <a href="#" className="hover:text-slate-900 transition-colors">Help</a>
        </div>
      </footer>

      {/* --- Add/Edit Modal --- */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={handleCloseModal} 
        title={editingId ? "Edit Transaction" : "New Transaction"}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Description</label>
            <input 
              required
              type="text" 
              placeholder="e.g. Grocery Shopping" 
              value={formData.title}
              onChange={e => setFormData({...formData, title: e.target.value})}
              className="w-full bg-slate-50 border-none rounded-2xl p-4 text-slate-900 font-semibold placeholder:text-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all outline-none"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
             <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Amount</label>
              <div className="relative">
                <span className="absolute left-4 top-4 text-slate-400 font-bold">₹</span>
                <input 
                  required
                  type="number" 
                  placeholder="0.00" 
                  value={formData.amount}
                  onChange={e => setFormData({...formData, amount: e.target.value})}
                  className="w-full bg-slate-50 border-none rounded-2xl p-4 pl-8 text-slate-900 font-semibold placeholder:text-slate-300 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all outline-none"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Type</label>
              <select 
                value={formData.type}
                onChange={e => setFormData({...formData, type: e.target.value})}
                className="w-full bg-slate-50 border-none rounded-2xl p-4 text-slate-900 font-semibold focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all outline-none cursor-pointer appearance-none"
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Category</label>
            <div className="grid grid-cols-3 gap-2">
              {['Food', 'Travel', 'Bills', 'Shopping', 'Housing', 'Salary', 'Other'].map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFormData({...formData, category: cat})}
                  className={`p-3 rounded-xl text-sm font-bold transition-all duration-200 ${formData.category === cat ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/20 transform scale-105' : 'bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide ml-1">Date</label>
            <input 
              required
              type="date"
              value={formData.date}
              onChange={e => setFormData({...formData, date: e.target.value})}
              className="w-full bg-slate-50 border-none rounded-2xl p-4 text-slate-900 font-semibold focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all outline-none" 
            />
          </div>

          <button 
            type="submit" 
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-4 rounded-2xl font-bold text-lg transition-all active:scale-95 shadow-xl shadow-emerald-500/20 mt-4"
          >
            {editingId ? 'Save Changes' : 'Add Transaction'}
          </button>
        </form>
      </Modal>

    </div>
  );
};

export default App;