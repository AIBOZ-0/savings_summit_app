import React, { useState, useMemo } from 'react';
import { AppState, Record, Account } from '../types';
import { Card, Button, Input, Modal, Select } from '../components/UI';
import { Trash2, Edit2, Plus, Calendar, TrendingUp, TrendingDown, AlertCircle, Check } from 'lucide-react';

interface RecordProps {
  state: AppState;
  t: any;
  dispatch: any;
}

const RecordPage: React.FC<RecordProps> = ({ state, t, dispatch }) => {
  // --- Global State References ---
  const currentAccountId = state.currentAccountId || state.accounts[0]?.id;
  const currentAccount = state.accounts.find(a => a.id === currentAccountId) || state.accounts[0];
  const accountRecords = state.records
    .filter(r => r.accountId === currentAccountId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // --- UI States ---
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [newAccName, setNewAccName] = useState('');
  const [newAccBalance, setNewAccBalance] = useState('0');

  const [inputMode, setInputMode] = useState<'balance' | 'profit'>('balance'); // Persist via state (could be localStorage)
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState('');
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);

  // --- Computed Stats for Current Account ---
  const stats = useMemo(() => {
    const totalDays = new Set(accountRecords.map(r => r.date)).size;
    const totalGain = accountRecords.reduce((sum, r) => sum + (r.profit || 0), 0);
    const profits = accountRecords.map(r => r.profit || 0);
    const maxWin = profits.length ? Math.max(...profits) : 0;
    const maxLoss = profits.length ? Math.min(...profits) : 0;
    const avgYield = totalDays > 0 ? (totalGain / totalDays) : 0;
    
    return { totalDays, totalGain, avgYield, maxWin, maxLoss };
  }, [accountRecords]);

  // --- Calculated Preview ---
  const preview = useMemo(() => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount)) return null;

    // To preview, we need the "Previous Balance" relative to the chosen date.
    // Logic: Find record immediately before 'date'.
    const sortedBefore = accountRecords.filter(r => r.date < date && r.id !== editingRecordId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const prevBalance = sortedBefore.length > 0 ? sortedBefore[0].amount : currentAccount.initialBalance;

    let calcBalance = 0;
    let calcProfit = 0;
    let calcYield = 0;

    if (inputMode === 'balance') {
      calcBalance = numAmount;
      calcProfit = calcBalance - prevBalance;
    } else {
      calcProfit = numAmount;
      calcBalance = prevBalance + calcProfit;
    }
    calcYield = prevBalance !== 0 ? (calcProfit / prevBalance) * 100 : 0;

    return { calcBalance, calcProfit, calcYield };
  }, [amount, date, inputMode, accountRecords, currentAccount, editingRecordId]);

  // --- Handlers ---
  
  const handleCreateAccount = () => {
    if (!newAccName) return;
    const id = Math.random().toString(36).substr(2, 9);
    const newAccount: Account = {
      id,
      name: newAccName,
      initialBalance: parseFloat(newAccBalance) || 0,
      currentBalance: parseFloat(newAccBalance) || 0,
      isLiability: false
    };
    dispatch({ type: 'ADD_ACCOUNT', payload: newAccount });
    
    // Auto add initial record
    const initialRecord: Record = {
      id: Math.random().toString(36).substr(2, 9),
      accountId: id,
      date: new Date().toISOString().split('T')[0],
      amount: newAccount.initialBalance,
      profit: 0,
      type: 'balance',
      yieldRate: 0
    };
    dispatch({ type: 'ADD_RECORD', payload: { record: initialRecord } });

    setShowAccountModal(false);
    setNewAccName('');
    setNewAccBalance('0');
  };

  const handleSubmit = () => {
    if (!preview) return;
    
    // Duplicate check
    const duplicate = accountRecords.find(r => r.date === date && r.id !== editingRecordId);
    if (duplicate && !confirm(t.record.confirmOverwrite)) return;

    const newRecord: Record = {
      id: editingRecordId || Math.random().toString(36).substr(2, 9),
      accountId: currentAccountId,
      date,
      amount: preview.calcBalance,
      profit: preview.calcProfit,
      yieldRate: preview.calcYield,
      type: inputMode
    };

    if (editingRecordId) {
      dispatch({ type: 'UPDATE_RECORD', payload: { record: newRecord } });
      setEditingRecordId(null);
    } else {
      dispatch({ type: 'ADD_RECORD', payload: { record: newRecord } });
    }
    
    // Reset form but keep date? Or reset date to today?
    setAmount('');
    // setDate(new Date().toISOString().split('T')[0]); // Keep date for rapid entry? Usually today is best.
  };

  const handleEdit = (r: Record) => {
    setEditingRecordId(r.id);
    setDate(r.date);
    setInputMode(r.type || 'balance');
    setAmount(r.type === 'profit' ? (r.profit || 0).toString() : r.amount.toString());
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = (id: string) => {
    if (confirm(t.record.confirmDelete)) {
       dispatch({ type: 'DELETE_RECORD', payload: id });
    }
  };

  const setToday = () => setDate(new Date().toISOString().split('T')[0]);

  return (
    <div className="space-y-6 pb-24">
      
      {/* Account Header / Switcher */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-slate-600 flex justify-between items-start gap-3">
         <div className="flex-1">
            <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">{t.record.switchAccount}</div>
            <Select 
              value={currentAccountId} 
              onChange={(e) => dispatch({ type: 'SET_CURRENT_ACCOUNT', payload: e.target.value })}
              containerClassName="!mb-0"
              placeholder={t.common.select}
              emptyText={t.common.noOptions}
            >
              {state.accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </Select>
            <div className="text-xs text-gray-500 dark:text-gray-400 font-bold mt-2 ml-1">
               {t.record.currentBalance}: {state.currency === 'USD' ? '$' : '¥'}{currentAccount.currentBalance.toLocaleString()}
            </div>
         </div>
         <button onClick={() => setShowAccountModal(true)} className="bg-cartoon-primary text-cartoon-dark border-2 border-cartoon-dark shadow-pop-sm p-2 rounded-xl hover:translate-y-0.5 hover:shadow-none transition-all mt-4">
            <Plus size={24} />
         </button>
      </div>

      {/* Summary Stats Strip */}
      <div className="grid grid-cols-3 gap-2">
         <div className="bg-sky-50 dark:bg-sky-900/20 rounded-xl p-2 text-center border border-sky-100 dark:border-sky-800/50">
            <div className="text-[10px] text-sky-400 font-bold uppercase">{t.record.stats.totalGain}</div>
            <div className={`font-black text-sm ${stats.totalGain >= 0 ? 'text-sky-700 dark:text-sky-400' : 'text-rose-500 dark:text-rose-400'}`}>
               {stats.totalGain > 0 ? '+' : ''}{stats.totalGain.toLocaleString()}
            </div>
         </div>
         <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-2 text-center border border-emerald-100 dark:border-emerald-800/50">
            <div className="text-[10px] text-emerald-400 font-bold uppercase">{t.record.stats.avgYield}</div>
            <div className="font-black text-sm text-emerald-700 dark:text-emerald-400">
               {stats.avgYield > 0 ? '+' : ''}{stats.avgYield.toFixed(2)}/day
            </div>
         </div>
         <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-2 text-center border border-amber-100 dark:border-amber-800/50">
            <div className="text-[10px] text-amber-400 font-bold uppercase">{t.record.stats.totalDays}</div>
            <div className="font-black text-sm text-amber-700 dark:text-amber-400">{stats.totalDays}</div>
         </div>
      </div>

      {/* Input Card */}
      <Card title={editingRecordId ? t.record.update : t.record.title}>
         {/* Toggle Mode */}
         <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-xl mb-4 border border-gray-200 dark:border-slate-600">
            <button 
              onClick={() => setInputMode('balance')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${inputMode === 'balance' ? 'bg-white dark:bg-slate-600 text-cartoon-dark dark:text-white shadow-sm' : 'text-gray-400 dark:text-gray-400'}`}
            >
              {t.record.modeBalance}
            </button>
            <button 
              onClick={() => setInputMode('profit')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${inputMode === 'profit' ? 'bg-white dark:bg-slate-600 text-cartoon-dark dark:text-white shadow-sm' : 'text-gray-400 dark:text-gray-400'}`}
            >
              {t.record.modeProfit}
            </button>
         </div>

         {/* Date Input */}
         <div className="flex gap-2 mb-3">
             <div className="flex-1 relative">
                <input 
                  type="date" 
                  value={date} 
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-700 border-2 border-cartoon-dark dark:border-slate-600 rounded-xl px-3 py-2 text-sm font-bold text-cartoon-dark dark:text-white focus:outline-none focus:ring-2 focus:ring-cartoon-primary/50"
                />
             </div>
             <button onClick={setToday} className="px-3 py-2 bg-slate-100 dark:bg-slate-700 rounded-xl text-cartoon-dark dark:text-white font-bold text-xs hover:bg-slate-200 dark:hover:bg-slate-600 border-2 border-transparent hover:border-gray-200">
                {t.common.today}
             </button>
         </div>

         {/* Amount Input */}
         <Input 
            type="number" 
            label={inputMode === 'balance' ? t.record.amount : t.record.profitAmount}
            value={amount} 
            onChange={(e) => setAmount(e.target.value)} 
            placeholder="0.00"
            className="text-lg font-black"
         />

         {/* Live Preview */}
         {preview && (
           <div className="mb-4 bg-gray-50 dark:bg-slate-700/50 p-3 rounded-xl border border-gray-100 dark:border-slate-600 flex justify-between items-center animate-in fade-in slide-in-from-top-2">
              <div className="text-xs">
                 <span className="text-gray-400 font-bold block">{t.record.profit}</span>
                 <span className={`font-bold ${preview.calcProfit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
                    {preview.calcProfit > 0 ? '+' : ''}{preview.calcProfit.toFixed(2)}
                 </span>
              </div>
              <div className="text-xs text-center">
                 <span className="text-gray-400 font-bold block">{t.record.yield}</span>
                 <span className={`font-bold ${preview.calcYield >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
                    {preview.calcYield > 0 ? '+' : ''}{preview.calcYield.toFixed(2)}%
                 </span>
              </div>
              <div className="text-xs text-right">
                 <span className="text-gray-400 font-bold block">{t.record.balance}</span>
                 <span className="font-bold text-cartoon-dark dark:text-white">
                    {preview.calcBalance.toLocaleString()}
                 </span>
              </div>
           </div>
         )}

         {/* Submit Button */}
         <div className="flex gap-2">
            {editingRecordId && (
               <Button variant="ghost" onClick={() => { setEditingRecordId(null); setAmount(''); }} className="flex-1">
                  {t.common.cancel}
               </Button>
            )}
            <Button 
               className="flex-[2]" 
               onClick={handleSubmit} 
               disabled={!amount}
            >
               {editingRecordId ? <Edit2 size={16}/> : <Check size={16}/>}
               {editingRecordId ? t.record.update : t.record.submit}
            </Button>
         </div>
      </Card>

      {/* History List */}
      <div className="space-y-3">
         <h3 className="font-bold text-lg text-cartoon-dark dark:text-white px-1 flex items-center justify-between">
            {t.record.history}
            <span className="text-xs bg-gray-100 dark:bg-slate-700 px-2 py-1 rounded-full text-gray-500 dark:text-gray-400">{accountRecords.length}</span>
         </h3>
         
         {accountRecords.length === 0 ? (
            <div className="text-center py-10 bg-white dark:bg-slate-800 rounded-3xl border-2 border-dashed border-gray-200 dark:border-slate-600">
               <p className="text-gray-400 text-sm font-bold mb-2">{t.record.tips.noRecords}</p>
               <Button variant="ghost" onClick={setToday} className="text-cartoon-primary">
                  {t.home.goRecord}
               </Button>
            </div>
         ) : (
            <div className="space-y-3">
               {accountRecords.map(r => (
                  <div key={r.id} className={`bg-white dark:bg-slate-800 border-2 rounded-xl p-3 flex justify-between items-center group relative shadow-sm transition-all ${editingRecordId === r.id ? 'border-cartoon-primary ring-2 ring-cartoon-primary/20' : 'border-gray-100 dark:border-slate-600'}`}>
                     
                     {/* Left: Date & Yield */}
                     <div>
                        <div className="flex items-center gap-2 mb-1">
                           <span className="font-black text-sm text-cartoon-dark dark:text-white">{r.date}</span>
                           <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${r.yieldRate && r.yieldRate >= 0 ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'}`}>
                              {r.yieldRate && r.yieldRate > 0 ? '+' : ''}{r.yieldRate?.toFixed(2)}%
                           </span>
                        </div>
                        <div className="text-xs text-gray-400 font-bold flex gap-1">
                           <span className={r.type === 'profit' ? 'text-cartoon-secondary' : ''}>{r.type === 'profit' ? t.record.inputType.profit : t.record.inputType.balance}</span>
                        </div>
                     </div>

                     {/* Right: Amounts */}
                     <div className="text-right">
                        <div className="font-black text-sm text-cartoon-dark dark:text-white">
                           {state.currency === 'USD' ? '$' : '¥'}{r.amount.toLocaleString()}
                        </div>
                        <div className={`text-xs font-bold ${r.profit && r.profit >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
                           {r.profit && r.profit > 0 ? '+' : ''}{r.profit?.toLocaleString()}
                        </div>
                     </div>

                     {/* Actions Overlay */}
                     <div className="absolute right-2 top-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm p-1 rounded-lg">
                        <button onClick={() => handleEdit(r)} className="p-1.5 bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-cartoon-primary hover:text-white">
                           <Edit2 size={14}/>
                        </button>
                        <button onClick={() => handleDelete(r.id)} className="p-1.5 bg-rose-50 dark:bg-rose-900/20 text-rose-500 dark:text-rose-400 rounded-lg hover:bg-rose-500 hover:text-white">
                           <Trash2 size={14}/>
                        </button>
                     </div>
                  </div>
               ))}
            </div>
         )}
      </div>

      {/* Account Creation Modal */}
      <Modal isOpen={showAccountModal} onClose={() => setShowAccountModal(false)} title={t.record.createAccount}>
         <div className="space-y-4">
            <Input 
               label={t.record.accName} 
               value={newAccName} 
               onChange={(e) => setNewAccName(e.target.value)} 
               placeholder={t.record.placeholders.accName}
            />
            <Input 
               type="number"
               label={t.record.initialBalance} 
               value={newAccBalance} 
               onChange={(e) => setNewAccBalance(e.target.value)} 
            />
            {state.accounts.length >= 5 && (
               <p className="text-xs text-amber-600 bg-amber-50 p-2 rounded-lg border border-amber-100">
                  <AlertCircle size={12} className="inline mr-1"/>
                  Free plan limit reached (mock).
               </p>
            )}
            <Button onClick={handleCreateAccount} className="w-full">{t.common.save}</Button>
         </div>
      </Modal>

    </div>
  );
};

export default RecordPage;