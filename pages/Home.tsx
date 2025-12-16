import React, { useMemo, useState } from 'react';
import { AppState, Goal, Account } from '../types';
import { Card, Button, Select, Modal, Input } from '../components/UI';
import { TEXTS, MOCK_AI_TIPS } from '../constants';
import { TrendingUp, TrendingDown, Target, Lightbulb, Wallet, PlusCircle, Edit2, AlertCircle, CheckCircle } from 'lucide-react';

interface HomeProps {
  state: AppState;
  t: any;
  onNavigate: (page: string) => void;
  dispatch: any;
}

const Home: React.FC<HomeProps> = ({ state, t, onNavigate, dispatch }) => {
  const [scope, setScope] = useState<string>('all'); // 'all' or accountId
  
  // Modal States
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [showLiabilityModal, setShowLiabilityModal] = useState(false);
  const [editingLiability, setEditingLiability] = useState<Account | null>(null);

  // Form States (Goal)
  const [goalForm, setGoalForm] = useState<Partial<Goal>>({ type: 'manual', currentAmount: 0, targetAmount: 0, name: '' });
  
  // Form States (Liability)
  const [liabilityForm, setLiabilityForm] = useState<Partial<Account>>({ name: '', currentBalance: 0 });

  // --- Calculations based on Scope ---
  const isAll = scope === 'all';
  const selectedAccount = state.accounts.find(a => a.id === scope);

  // Basic Totals (Global)
  const allAssets = state.accounts.filter(a => !a.isLiability).reduce((acc, curr) => acc + curr.currentBalance, 0);
  const allLiabilities = state.accounts.filter(a => a.isLiability).reduce((acc, curr) => acc + curr.currentBalance, 0);
  const globalNetWorth = allAssets - allLiabilities;

  // Scoped Calculations
  let displayAmount = 0;
  let scopedRecords = state.records;
  
  if (isAll) {
    displayAmount = globalNetWorth;
  } else if (selectedAccount) {
    displayAmount = selectedAccount.currentBalance;
    scopedRecords = state.records.filter(r => r.accountId === scope);
  }

  // Statistics
  const totalCumulativeGain = scopedRecords.reduce((acc, r) => acc + (r.profit || 0), 0);
  const daysTracked = new Set(scopedRecords.map(r => r.date)).size;
  
  // Daily Stats Logic
  const dailyProfits: Record<string, number> = {};
  scopedRecords.forEach(r => {
    dailyProfits[r.date] = (dailyProfits[r.date] || 0) + (r.profit || 0);
  });
  const profitValues = Object.values(dailyProfits);
  const maxDaily = profitValues.length ? Math.max(...profitValues) : 0;
  const minDaily = profitValues.length ? Math.min(...profitValues) : 0;
  const avgDaily = profitValues.length ? (totalCumulativeGain / profitValues.length) : 0;

  // Recent Change (Latest date vs previous)
  const sortedDates = Object.keys(dailyProfits).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  const latestDate = sortedDates[0];
  const latestChange = latestDate ? dailyProfits[latestDate] : 0;
  const latestChangePercent = (displayAmount - latestChange) !== 0 ? (latestChange / (displayAmount - latestChange)) * 100 : 0;

  // Recent Records List
  const recentRecords = [...scopedRecords].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);
  const isTodayRecorded = latestDate === new Date().toISOString().split('T')[0];

  // AI Tip Generation
  const randomTip = useMemo(() => {
    const tips = state.language === 'zh' ? MOCK_AI_TIPS.zh : MOCK_AI_TIPS.en;
    // Context aware tips injection
    const extraTips = [];
    if (latestChange < 0) extraTips.push(state.language === 'zh' ? "近期资产有所回撤，建议复盘支出。" : "Assets dipped recently, review expenses.");
    if (globalNetWorth > 0 && globalNetWorth < 10000) extraTips.push(state.language === 'zh' ? "万丈高楼平地起，继续保持！" : "Great start! Keep building.");
    
    const pool = [...tips, ...extraTips];
    return pool[Math.floor(Math.random() * pool.length)];
  }, [state.language, latestChange, globalNetWorth]);

  // --- Handlers ---

  const handleOpenGoalModal = (goal?: Goal) => {
    if (goal) {
      setEditingGoal(goal);
      setGoalForm(goal);
    } else {
      setEditingGoal(null);
      setGoalForm({ type: 'manual', currentAmount: 0, targetAmount: 0, name: '', deadline: '' });
    }
    setShowGoalModal(true);
  };

  const handleSaveGoal = () => {
    if (!goalForm.name || !goalForm.targetAmount) return;
    const newGoal = {
      ...goalForm,
      id: editingGoal ? editingGoal.id : Math.random().toString(36).substr(2, 9),
      isCompleted: editingGoal ? editingGoal.isCompleted : false,
      currentAmount: goalForm.currentAmount || 0,
    } as Goal;

    if (editingGoal) {
      dispatch({ type: 'UPDATE_GOAL', payload: newGoal });
    } else {
      dispatch({ type: 'ADD_GOAL', payload: newGoal });
    }
    setShowGoalModal(false);
  };

  const handleDeleteGoal = (id: string) => {
    if (confirm(t.record.confirmDelete)) {
      dispatch({ type: 'DELETE_GOAL', payload: id });
      setShowGoalModal(false);
    }
  };

  const handleOpenLiabilityModal = (acc?: Account) => {
    if (acc) {
      setEditingLiability(acc);
      setLiabilityForm(acc);
    } else {
      setEditingLiability(null);
      setLiabilityForm({ name: '', currentBalance: 0 });
    }
    setShowLiabilityModal(true);
  };

  const handleSaveLiability = () => {
    if (!liabilityForm.name) return;
    const newAccount = {
      ...liabilityForm,
      id: editingLiability ? editingLiability.id : Math.random().toString(36).substr(2, 9),
      isLiability: true,
      initialBalance: editingLiability ? editingLiability.initialBalance : (liabilityForm.currentBalance || 0),
      currentBalance: liabilityForm.currentBalance || 0,
    } as Account;

    if (editingLiability) {
      dispatch({ type: 'UPDATE_ACCOUNT', payload: newAccount });
    } else {
      dispatch({ type: 'ADD_ACCOUNT', payload: newAccount });
    }
    setShowLiabilityModal(false);
  };

  const handleDeleteLiability = (id: string) => {
    if (confirm(t.record.confirmDelete)) {
      dispatch({ type: 'DELETE_ACCOUNT', payload: id });
      setShowLiabilityModal(false);
    }
  };

  // Helper to render Goal progress
  const renderGoal = (goal: Goal) => {
    // Dynamic calculation if needed
    let current = goal.currentAmount;
    if (goal.type === 'net_worth') current = globalNetWorth;
    if (goal.type === 'total_assets') current = allAssets;

    const progress = Math.min(100, Math.max(0, Math.round((current / goal.targetAmount) * 100)));
    
    // Estimate completion
    let expDate = "-";
    if (avgDaily > 0 && current < goal.targetAmount) {
      const daysLeft = (goal.targetAmount - current) / avgDaily;
      const d = new Date();
      d.setDate(d.getDate() + daysLeft);
      expDate = d.toLocaleDateString();
    }

    return (
      <div key={goal.id} className="bg-slate-50 dark:bg-slate-700/50 border border-gray-200 dark:border-slate-600 rounded-xl p-3 relative group">
         <div className="flex justify-between items-center mb-1">
           <div className="flex items-center gap-2">
             <Target size={16} className="text-cartoon-accent"/>
             <span className="font-bold text-sm text-cartoon-dark dark:text-white">{goal.name}</span>
           </div>
           <button onClick={() => handleOpenGoalModal(goal)} className="p-1 text-gray-400 hover:text-cartoon-primary">
             <Edit2 size={14} />
           </button>
         </div>
         <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mb-1 font-bold">
           <span>{state.currency === 'USD' ? '$' : '¥'}{current.toLocaleString()}</span>
           <span>{state.currency === 'USD' ? '$' : '¥'}{goal.targetAmount.toLocaleString()}</span>
         </div>
         <div className="w-full bg-gray-200 dark:bg-slate-600 rounded-full h-2.5 border border-cartoon-dark dark:border-slate-500 overflow-hidden">
             <div 
               className={`h-full transition-all duration-500 ${progress >= 100 ? 'bg-green-500' : 'bg-cartoon-secondary'}`} 
               style={{ width: `${progress}%` }}
             ></div>
         </div>
         <div className="flex justify-between mt-2 text-[10px] text-gray-400 font-bold">
           <span>{progress}%</span>
           {progress >= 100 ? (
             <span className="text-green-600 flex items-center gap-1"><CheckCircle size={10}/> {t.home.completed}</span>
           ) : (
             <span>{t.home.expected}: {expDate}</span>
           )}
         </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Scope Selector */}
      <div className="relative z-20">
        <Select 
          value={scope} 
          onChange={(e) => setScope(e.target.value)}
          containerClassName="!mb-0"
          className="text-center"
          placeholder={t.home.allAccounts}
          emptyText={t.common.noOptions}
        >
          <option value="all">{t.home.allAccounts}</option>
          {state.accounts.filter(a => !a.isLiability).map(a => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </Select>
      </div>

      {/* Hero Card */}
      <div className={`border-2 border-cartoon-dark dark:border-slate-600 rounded-3xl p-6 shadow-pop dark:shadow-pop-dark text-cartoon-dark dark:text-white relative overflow-hidden transition-all ${isAll ? 'bg-cartoon-primary' : 'bg-cartoon-secondary text-white'}`}>
        <div className="relative z-10">
          <p className="font-bold opacity-80 mb-1">{isAll ? t.home.netWorth : selectedAccount?.name}</p>
          <h1 className="text-4xl font-black mb-2 tracking-tight">
             {state.currency === 'USD' ? '$' : '¥'} {displayAmount.toLocaleString()}
          </h1>
          
          <div className="flex items-center gap-2 mb-4">
             <span className={`text-sm font-bold px-2 py-0.5 rounded-md ${latestChange >= 0 ? 'bg-green-500/20 text-green-800 dark:text-green-100' : 'bg-red-500/20 text-red-800 dark:text-red-100'} backdrop-blur-sm`}>
               {latestChange >= 0 ? '+' : ''}{latestChange.toLocaleString()}
             </span>
             <span className="text-xs opacity-60 font-bold">({latestChangePercent.toFixed(2)}%) {t.home.change}</span>
          </div>

          {isAll && (
            <div className="flex gap-4 text-sm font-bold">
              <div className="bg-white/30 px-3 py-1 rounded-lg backdrop-blur-sm">
                <span className="block text-xs opacity-70">{t.home.assets}</span>
                <span className="text-green-800 dark:text-green-100">+{allAssets.toLocaleString()}</span>
              </div>
              <div className="bg-white/30 px-3 py-1 rounded-lg backdrop-blur-sm">
                <span className="block text-xs opacity-70">{t.home.liabilities}</span>
                <span className="text-red-800 dark:text-red-100">-{allLiabilities.toLocaleString()}</span>
              </div>
            </div>
          )}
          {!isAll && (
            <div className="text-xs opacity-60 font-bold mt-2">
               {t.home.globalNetWorth}: {state.currency === 'USD' ? '$' : '¥'} {globalNetWorth.toLocaleString()}
            </div>
          )}
        </div>
        <div className="absolute -right-6 -bottom-6 opacity-20 transform rotate-12">
          <Wallet size={140} />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="flex flex-col items-center justify-center py-3 bg-sky-50 dark:bg-sky-900/20 border-sky-100 dark:border-sky-800/50 !mb-0">
          <span className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase">{t.home.totalGain}</span>
          <span className={`text-lg font-black ${totalCumulativeGain >= 0 ? 'text-sky-600 dark:text-sky-400' : 'text-rose-500 dark:text-rose-400'}`}>
             {totalCumulativeGain > 0 ? '+' : ''}{totalCumulativeGain.toLocaleString()}
          </span>
        </Card>
        <Card className="flex flex-col items-center justify-center py-3 bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-800/50 !mb-0">
          <span className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase">{t.home.maxDaily}</span>
          <span className="text-lg font-black text-amber-600 dark:text-amber-400">+{maxDaily.toLocaleString()}</span>
        </Card>
        <Card className="flex flex-col items-center justify-center py-3 bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800/50 !mb-0">
          <span className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase">{t.home.daysTracked}</span>
          <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">{daysTracked}</span>
        </Card>
         <Card className="flex flex-col items-center justify-center py-3 bg-cyan-50 dark:bg-cyan-900/20 border-cyan-100 dark:border-cyan-800/50 !mb-0">
          <span className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase">{t.home.avgYield}</span>
          <span className="text-lg font-black text-cyan-600 dark:text-cyan-400">
             {(totalCumulativeGain / (daysTracked || 1)).toFixed(0)}/day
          </span>
        </Card>
      </div>

      {/* Liabilities Management (Only in All mode) */}
      {isAll && (
        <Card title={t.home.liabilities}>
           <div className="space-y-2">
             {state.accounts.filter(a => a.isLiability).map(l => (
               <div key={l.id} className="flex justify-between items-center bg-red-50 dark:bg-red-900/20 p-2 rounded-lg border border-red-100 dark:border-red-800/50">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-8 bg-red-400 rounded-full"></div>
                    <div>
                      <p className="font-bold text-sm text-cartoon-dark dark:text-white">{l.name}</p>
                      <p className="text-xs text-red-500 dark:text-red-400 font-bold">-{l.currentBalance.toLocaleString()}</p>
                    </div>
                  </div>
                  <button onClick={() => handleOpenLiabilityModal(l)} className="p-2 text-gray-400 hover:text-cartoon-dark dark:hover:text-white">
                    <Edit2 size={14}/>
                  </button>
               </div>
             ))}
             {state.accounts.filter(a => a.isLiability).length === 0 && (
               <div className="text-center text-xs text-gray-400 py-2">{t.home.noLiabilities}</div>
             )}
             <Button variant="outline" className="w-full py-2 text-sm border-dashed" onClick={() => handleOpenLiabilityModal()}>
               + {t.home.addLiability}
             </Button>
           </div>
        </Card>
      )}

      {/* AI Tip */}
      <Card className="bg-gradient-to-r from-sky-100 to-blue-100 dark:from-sky-900/30 dark:to-blue-900/30 border-sky-300 dark:border-sky-800">
        <div className="flex gap-3 items-start">
          <div className="bg-white dark:bg-slate-800 p-2 rounded-full border-2 border-cartoon-dark dark:border-slate-600 shadow-sm">
            <Lightbulb className="text-yellow-500" size={20} />
          </div>
          <div>
            <h3 className="font-black text-sky-800 dark:text-sky-200 mb-1 text-sm">{t.home.aiTip}</h3>
            <p className="text-xs font-bold text-sky-700 dark:text-sky-300 leading-relaxed">
              "{randomTip}"
            </p>
          </div>
        </div>
      </Card>

      {/* Goals Section */}
      <Card>
        <div className="flex justify-between items-center mb-4 border-b-2 border-dashed border-gray-200 dark:border-slate-700 pb-2">
           <h3 className="text-lg font-bold text-cartoon-dark dark:text-white">{t.home.goals}</h3>
           <button onClick={() => handleOpenGoalModal()} className="text-cartoon-primary font-black text-xl hover:scale-110 transition-transform">
             <PlusCircle />
           </button>
        </div>
        <div className="space-y-3">
          {state.goals.length === 0 ? (
            <div className="text-center py-4 text-gray-400 font-bold text-sm">{t.home.noGoals}</div>
          ) : (
            state.goals.map(renderGoal)
          )}
        </div>
      </Card>

      {/* Recent Activity */}
      <div className="space-y-2">
        <div className="flex justify-between items-center px-1">
          <h3 className="font-bold text-lg text-cartoon-dark dark:text-white">{t.home.recent}</h3>
          {!isTodayRecorded && (
             <button onClick={() => onNavigate('record')} className="text-xs bg-cartoon-accent text-white px-3 py-1 rounded-full font-bold shadow-sm animate-pulse">
               {t.home.goRecord}
             </button>
          )}
        </div>
        {recentRecords.map(record => (
          <div key={record.id} onClick={() => onNavigate('record')} className="bg-white dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-600 rounded-xl p-3 flex justify-between items-center shadow-sm active:scale-95 transition-transform">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${record.profit && record.profit >= 0 ? 'bg-red-100 dark:bg-red-900/30 text-red-500 dark:text-red-400' : 'bg-green-100 dark:bg-green-900/30 text-green-500 dark:text-green-400'}`}>
                 {record.profit && record.profit >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
              </div>
              <div>
                <p className="font-bold text-sm text-cartoon-dark dark:text-white">{record.date}</p>
                <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wide">
                  {state.accounts.find(a => a.id === record.accountId)?.name || 'Account'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-bold text-sm text-cartoon-dark dark:text-white">{state.currency === 'USD' ? '$' : '¥'}{record.amount.toLocaleString()}</p>
              {record.profit !== undefined && (
                <p className={`text-xs font-bold ${record.profit >= 0 ? 'text-red-500 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                  {record.profit > 0 ? '+' : ''}{record.profit}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

       {/* --- MODALS --- */}

       {/* Goal Modal */}
       <Modal isOpen={showGoalModal} onClose={() => setShowGoalModal(false)} title={editingGoal ? t.home.editGoal : t.home.addGoal}>
          <div className="space-y-4">
            <Input label={t.home.goalType} value={goalForm.name} onChange={e => setGoalForm({...goalForm, name: e.target.value})} placeholder={t.home.placeholders.goalName} />
            
            <Select label={t.home.goalType} value={goalForm.type} onChange={e => setGoalForm({...goalForm, type: e.target.value as any})} placeholder={t.common.select} emptyText={t.common.noOptions}>
              <option value="manual">{t.home.goalManual}</option>
              <option value="net_worth">{t.home.goalNetWorth}</option>
              <option value="total_assets">{t.home.goalAssets}</option>
            </Select>

            <Input type="number" label={t.home.placeholders.amount} value={goalForm.targetAmount} onChange={e => setGoalForm({...goalForm, targetAmount: parseFloat(e.target.value)})} />
            
            {goalForm.type === 'manual' && (
              <Input type="number" label={t.home.placeholders.currentProgress} value={goalForm.currentAmount} onChange={e => setGoalForm({...goalForm, currentAmount: parseFloat(e.target.value)})} />
            )}
            
            <div className="flex gap-2 pt-4">
               {editingGoal && <Button variant="danger" className="flex-1" onClick={() => handleDeleteGoal(editingGoal.id)}><Edit2 size={16}/></Button>}
               <Button className="flex-[3]" onClick={handleSaveGoal}>{t.common.save}</Button>
            </div>
          </div>
       </Modal>

       {/* Liability Modal */}
       <Modal isOpen={showLiabilityModal} onClose={() => setShowLiabilityModal(false)} title={editingLiability ? t.home.editLiability : t.home.addLiability}>
          <div className="space-y-4">
             <Input label={t.record.accName} value={liabilityForm.name} onChange={e => setLiabilityForm({...liabilityForm, name: e.target.value})} placeholder={t.home.placeholders.liabilityName} />
             <Input type="number" label={t.record.currentBalance} value={liabilityForm.currentBalance} onChange={e => setLiabilityForm({...liabilityForm, currentBalance: parseFloat(e.target.value)})} />
             <div className="flex gap-2 pt-4">
               {editingLiability && <Button variant="danger" className="flex-1" onClick={() => handleDeleteLiability(editingLiability.id)}><Edit2 size={16}/></Button>}
               <Button className="flex-[3]" onClick={handleSaveLiability}>{t.common.save}</Button>
            </div>
          </div>
       </Modal>

    </div>
  );
};

export default Home;