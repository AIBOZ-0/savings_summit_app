import React, { useState, useEffect, useMemo } from 'react';
import { AppState, CalculatorParams, CalcMode } from '../types';
import { Card, Input, Select, Button, Switch, Modal } from '../components/UI';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Area, AreaChart } from 'recharts';
import { Download, Save, TrendingUp, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';

interface CalcProps {
  t: any;
  state: AppState;
  dispatch: any;
}

const Calculator: React.FC<CalcProps> = ({ t, state, dispatch }) => {
  // --- State ---
  const [params, setParams] = useState<CalculatorParams>({
    mode: 'custom',
    solveFor: 'result',
    principal: 10000,
    rate: 1,
    duration: 30,
    targetAmount: 20000,
    contribution: 0,
    isContributionEnabled: false,
    compoundFreq: 'daily'
  });

  const [tableExpanded, setTableExpanded] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

  // --- Derived Constants ---
  const netWorth = state.accounts.reduce((acc, a) => acc + (a.isLiability ? -a.currentBalance : a.currentBalance), 0);
  const unitLabel = useMemo(() => {
    if (params.mode === 'daily') return t.calc.period + ` (${t.calc.mode.daily.replace('收益','')})`; // Day
    if (params.mode === 'monthly') return t.calc.period + ` (${t.calc.mode.monthly.replace('收益','')})`; // Month
    if (params.mode === 'yearly') return t.calc.period + ` (${t.calc.mode.yearly.replace('收益','')})`; // Year
    return t.calc.period;
  }, [params.mode, t]);

  // --- Helper: Axis Formatter ---
  const formatAxis = (val: number) => {
    if (state.language === 'zh') {
      if (Math.abs(val) >= 10000) return `${(val / 10000).toFixed(1).replace('.0', '')}万`;
      return val.toString();
    }
    if (Math.abs(val) >= 1000) return `${(val / 1000).toFixed(0)}k`;
    return val.toString();
  };

  // --- AI Advice ---
  const aiAdvice = useMemo(() => {
    const tips = [];
    if (params.rate > 30 && params.mode === 'monthly') tips.push(state.language === 'zh' ? "⚠️ 月收益超过30%风险极高，请谨慎！" : "⚠️ >30% Monthly rate is very high risk!");
    if (params.rate > 1 && params.mode === 'daily' && params.duration > 100) tips.push(state.language === 'zh' ? "💡 每日1%复利威力巨大，100天后本金将翻2.7倍。" : "💡 1% daily compound doubles principal in 70 days.");
    if (params.solveFor === 'rate' && params.rate > 20) tips.push(state.language === 'zh' ? "💡 达成此目标需要极高的收益率，建议延长周期。" : "💡 High rate required. Consider extending duration.");
    if (params.isContributionEnabled && params.contribution > 0) tips.push(state.language === 'zh' ? "💡 定期追加投资能显著平滑风险并加速积累。" : "💡 Regular contributions accelerate growth.");
    return tips.slice(0, 2);
  }, [params, state.language]);

  // --- Core Logic ---
  
  // Helper to get total days
  const getPeriodInDays = () => {
    if (params.mode === 'daily') return 1;
    if (params.mode === 'monthly') return 30;
    if (params.mode === 'yearly') return 365;
    return 1; // Custom
  };

  // 1. Forward Calculation (Result)
  const calculateResult = () => {
    let balance = params.principal;
    let totalInvested = params.principal;
    const dataPoints = [];
    const rateDecimal = params.rate / 100;
    
    // Simplification: Rate is per Period. Compound is applied per Period if 'none' is not selected.
    // If Compound is 'none', simple interest on principal.
    
    for (let i = 0; i <= params.duration; i++) {
      if (i === 0) {
        dataPoints.push({ period: 0, balance, invested: totalInvested, profit: 0 });
        continue;
      }

      let interest = 0;
      if (params.compoundFreq === 'none') {
        interest = params.principal * rateDecimal;
      } else {
        interest = balance * rateDecimal;
      }

      balance += interest;
      
      if (params.isContributionEnabled) {
        balance += params.contribution;
        totalInvested += params.contribution;
      }

      dataPoints.push({
        period: i,
        balance: Math.round(balance * 100) / 100,
        invested: Math.round(totalInvested * 100) / 100,
        profit: Math.round((balance - totalInvested) * 100) / 100
      });
    }

    return { 
      data: dataPoints, 
      final: balance, 
      invested: totalInvested, 
      profit: balance - totalInvested,
      yield: totalInvested > 0 ? ((balance - totalInvested) / totalInvested) * 100 : 0
    };
  };

  // 2. Reverse Calculation (Iterative Solver)
  const solveReverse = () => {
    // We want Final Balance >= Target Amount
    // Variables: Rate OR Duration
    // Binary Search Approach for simplicity
    
    if (params.solveFor === 'rate') {
      let low = 0;
      let high = 500; // Max 500% per period
      let foundRate = 0;
      for (let k = 0; k < 50; k++) { // 50 iterations
         const mid = (low + high) / 2;
         // Simulate with rate = mid
         let b = params.principal;
         for (let i = 0; i < params.duration; i++) {
           b += (params.compoundFreq === 'none' ? params.principal : b) * (mid / 100);
           if (params.isContributionEnabled) b += params.contribution;
         }
         if (b >= (params.targetAmount || 0)) {
           foundRate = mid;
           high = mid;
         } else {
           low = mid;
         }
      }
      return { solvedVal: foundRate, ...calculateResultWithRate(foundRate) };
    } 
    
    if (params.solveFor === 'duration') {
       // Simple incremental check
       let b = params.principal;
       let tInv = params.principal;
       let period = 0;
       const rateD = params.rate / 100;
       const maxPeriod = 10000; // Safety break
       const data = [{ period: 0, balance: b, invested: tInv, profit: 0 }];

       while (b < (params.targetAmount || 0) && period < maxPeriod) {
         period++;
         b += (params.compoundFreq === 'none' ? params.principal : b) * rateD;
         if (params.isContributionEnabled) {
           b += params.contribution;
           tInv += params.contribution;
         }
         data.push({ period, balance: Math.round(b), invested: Math.round(tInv), profit: Math.round(b - tInv) });
       }
       return { solvedVal: period, data, final: b, invested: tInv, profit: b - tInv, yield: (b-tInv)/tInv*100 };
    }

    return calculateResult();
  };

  const calculateResultWithRate = (r: number) => {
    // Helper for reverse calc display
    // Only used to generate chart data for the solved rate
    const tempParams = { ...params, rate: r };
    return { data: [], final: params.targetAmount || 0, invested: params.principal, profit: 0, yield: 0 }; 
  };

  // Execute Calculation
  const result = useMemo(() => {
    if (params.solveFor === 'result') return calculateResult();
    return solveReverse();
  }, [params]);

  // --- Handlers ---
  const handlePreset = (type: string) => {
    const base = { isContributionEnabled: false, contribution: 0, compoundFreq: 'daily' as any };
    if (type === 'day1') setParams({ ...params, ...base, mode: 'daily', rate: 1, duration: 30, solveFor: 'result' });
    if (type === 'mon5') setParams({ ...params, ...base, mode: 'monthly', rate: 5, duration: 12, compoundFreq: 'monthly', solveFor: 'result' });
    if (type === 'year10') setParams({ ...params, ...base, mode: 'yearly', rate: 10, duration: 10, compoundFreq: 'yearly', solveFor: 'result' });
    if (type === 'fire') setParams({ ...params, ...base, mode: 'yearly', rate: 8, duration: 20, isContributionEnabled: true, contribution: 50000, compoundFreq: 'yearly', solveFor: 'result' });
  };

  const importAvgYield = () => {
    if (state.records.length === 0) return alert(t.home.noGoals); // "No data"
    // Simple avg calculation of records with profit
    const records = state.records.filter(r => r.yieldRate !== undefined);
    const sum = records.reduce((acc, r) => acc + (r.yieldRate || 0), 0);
    const avg = records.length ? sum / records.length : 0;
    setParams({ ...params, rate: parseFloat(avg.toFixed(2)) });
  };

  const saveToHistory = () => {
    if (!saveName) return;
    const newItem = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString().split('T')[0],
      name: saveName,
      params: { ...params },
      result: { total: result.final, profit: result.profit, yield: result.yield }
    };
    dispatch({ type: 'SAVE_CALCULATION', payload: newItem });
    setSaveModalOpen(false);
    setSaveName('');
  };

  const loadHistory = (item: any) => {
    setParams(item.params);
    setHistoryModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Mode Tabs */}
      <div className="flex bg-white dark:bg-slate-800 p-1 rounded-2xl border-2 border-cartoon-dark dark:border-slate-600 shadow-sm overflow-x-auto no-scrollbar">
        {['custom', 'daily', 'monthly', 'yearly'].map(m => (
          <button
            key={m}
            onClick={() => setParams({ ...params, mode: m as CalcMode, compoundFreq: m === 'daily' ? 'daily' : m === 'monthly' ? 'monthly' : m === 'yearly' ? 'yearly' : 'daily' })}
            className={`flex-1 py-2 px-3 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${params.mode === m ? 'bg-cartoon-primary text-cartoon-dark shadow-sm border border-cartoon-dark dark:border-transparent' : 'text-gray-400 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'}`}
          >
            {t.calc.mode[m]}
          </button>
        ))}
      </div>

      {/* Inputs Card */}
      <Card title={t.calc.title}>
        {/* Solve For Toggle */}
        <div className="flex gap-2 mb-4 bg-slate-100 dark:bg-slate-700 p-1 rounded-lg">
           {['result', 'rate', 'duration'].map(sf => (
             <button
               key={sf}
               onClick={() => setParams({...params, solveFor: sf as any})}
               className={`flex-1 text-xs font-bold py-1.5 rounded-md transition-all ${params.solveFor === sf ? 'bg-white dark:bg-slate-600 shadow-sm text-cartoon-dark dark:text-white' : 'text-gray-400 dark:text-gray-400'}`}
             >
               {t.calc.solveFor[sf]}
             </button>
           ))}
        </div>

        <div className="space-y-4">
          <Input 
            type="number" 
            label={t.calc.labels.principal} 
            value={params.principal} 
            onChange={(e) => setParams({ ...params, principal: parseFloat(e.target.value) || 0 })}
            rightElement={<button onClick={() => setParams({...params, principal: netWorth})} className="text-[10px] bg-gray-200 dark:bg-slate-600 px-2 py-1 rounded hover:bg-gray-300 dark:hover:bg-slate-500 font-bold text-gray-600 dark:text-gray-300">{t.calc.actions.importNetWorth}</button>}
          />
          
          <div className="grid grid-cols-2 gap-4">
            {params.solveFor !== 'rate' && (
              <Input 
                type="number" 
                label={t.calc.labels.rate} 
                value={params.rate} 
                onChange={(e) => setParams({ ...params, rate: parseFloat(e.target.value) || 0 })}
                rightElement={<button onClick={importAvgYield} className="text-gray-400 hover:text-cartoon-primary"><RefreshCw size={14}/></button>}
              />
            )}
            {params.solveFor !== 'duration' && (
              <Input 
                type="number" 
                label={t.calc.labels.duration} 
                value={params.duration} 
                onChange={(e) => setParams({ ...params, duration: parseFloat(e.target.value) || 0 })}
                placeholder={unitLabel}
              />
            )}
            {params.solveFor !== 'result' && (
              <Input 
                type="number" 
                label={t.calc.labels.target} 
                value={params.targetAmount} 
                onChange={(e) => setParams({ ...params, targetAmount: parseFloat(e.target.value) || 0 })}
                className="border-cartoon-accent"
              />
            )}
          </div>

          <div className="border-t border-dashed border-gray-200 dark:border-slate-700 pt-3">
             <div className="flex justify-between items-center mb-3">
                <Switch checked={params.isContributionEnabled} onChange={(c) => setParams({...params, isContributionEnabled: c})} label={t.calc.labels.contributionQuestion} />
             </div>
             {params.isContributionEnabled && (
                <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2">
                   <Input 
                      type="number" 
                      value={params.contribution} 
                      onChange={(e) => setParams({ ...params, contribution: parseFloat(e.target.value) || 0 })}
                      placeholder="0.00"
                   />
                   <Select value={params.compoundFreq} onChange={(e) => setParams({...params, compoundFreq: e.target.value as any})} placeholder={t.common.select} emptyText={t.common.noOptions}>
                      <option value="daily">Daily</option>
                      <option value="monthly">Monthly</option>
                      <option value="yearly">Yearly</option>
                      <option value="none">None</option>
                   </Select>
                </div>
             )}
          </div>
        </div>

        {/* Presets */}
        <div className="flex gap-2 mt-4 overflow-x-auto no-scrollbar pb-1">
           {['day1', 'mon5', 'year10', 'fire'].map(k => (
             <button 
               key={k} 
               onClick={() => handlePreset(k)}
               className="text-[10px] bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-cartoon-dark dark:text-white px-3 py-1.5 rounded-full font-bold whitespace-nowrap border border-slate-200 dark:border-slate-600"
             >
               {t.calc.presets[k]}
             </button>
           ))}
        </div>
      </Card>

      {/* Results Card */}
      <Card className={`bg-sky-500 text-white border-sky-600 overflow-hidden transform transition-all`}>
        {params.solveFor === 'result' ? (
           <>
              <div className="text-center mb-4">
                 <p className="text-white/80 text-xs font-bold uppercase tracking-widest">{t.calc.results.total}</p>
                 <h2 className="text-4xl font-black text-white mt-1">
                    {state.currency === 'USD' ? '$' : '¥'}{result.final.toLocaleString()}
                 </h2>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-sm border-t border-white/20 pt-4">
                 <div>
                    <p className="text-white/70 text-[10px] uppercase">{t.calc.results.profit}</p>
                    <p className="font-bold text-green-300">+{result.profit.toLocaleString()}</p>
                 </div>
                 <div>
                    <p className="text-white/70 text-[10px] uppercase">{t.calc.results.yield}</p>
                    <p className="font-bold text-yellow-300">{result.yield.toFixed(2)}%</p>
                 </div>
                 <div>
                    <p className="text-white/70 text-[10px] uppercase">{t.calc.results.invested}</p>
                    <p className="font-bold">{result.invested.toLocaleString()}</p>
                 </div>
              </div>
           </>
        ) : (
           <div className="text-center py-4">
              <p className="text-white/80 text-xs font-bold uppercase tracking-widest">
                 {params.solveFor === 'rate' ? t.calc.results.reqRate : t.calc.results.reqTime}
              </p>
              <h2 className="text-4xl font-black text-cartoon-accent mt-2">
                 {params.solveFor === 'rate' 
                    ? (result as any).solvedVal?.toFixed(2) + "%" 
                    : (result as any).solvedVal + " " + t.calc.period}
              </h2>
           </div>
        )}
      </Card>

      {/* AI Advice */}
      {aiAdvice.length > 0 && (
         <div className="bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800/50 rounded-xl p-3 mb-4">
            {aiAdvice.map((tip, i) => (
               <p key={i} className="text-xs text-sky-800 dark:text-sky-300 font-bold mb-1 last:mb-0">{tip}</p>
            ))}
         </div>
      )}

      {/* Chart */}
      {params.solveFor === 'result' && (
        <Card title={t.sim.chart} className="h-64">
           <ResponsiveContainer width="100%" height="100%">
             {/* Adjusted margin to prevent overflow */}
             <AreaChart data={result.data} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
               <defs>
                 <linearGradient id="colorBal" x1="0" y1="0" x2="0" y2="1">
                   <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.8}/>
                   <stop offset="95%" stopColor="#fbbf24" stopOpacity={0}/>
                 </linearGradient>
               </defs>
               <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
               <XAxis dataKey="period" hide />
               <YAxis tick={{fontSize: 10}} tickFormatter={formatAxis} width={40} />
               <Tooltip 
                  contentStyle={{ borderRadius: '12px' }} 
                  formatter={(value: any, name: any) => {
                     const label = name === 'balance' ? t.calc.results.total : t.calc.results.invested;
                     return [value.toLocaleString(), label];
                  }}
                  labelFormatter={(label) => `${t.calc.table.period} ${label}`}
               />
               <Area type="monotone" dataKey="balance" stroke="#fbbf24" fill="url(#colorBal)" strokeWidth={2} />
               <Line type="monotone" dataKey="invested" stroke="#94a3b8" strokeDasharray="4 4" dot={false} strokeWidth={2} />
             </AreaChart>
           </ResponsiveContainer>
        </Card>
      )}

      {/* Table */}
      {params.solveFor === 'result' && (
         <Card className="!p-0 overflow-hidden">
            <button 
              onClick={() => setTableExpanded(!tableExpanded)}
              className="w-full flex justify-between items-center p-4 bg-gray-50 dark:bg-slate-700 hover:bg-gray-100 dark:hover:bg-slate-600 font-bold text-sm text-cartoon-dark dark:text-white"
            >
               <span>{t.calc.table.details}</span>
               {tableExpanded ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
            </button>
            {tableExpanded && (
               <div className="max-h-60 overflow-y-auto">
                  <table className="w-full text-xs text-right">
                     <thead className="bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400 sticky top-0">
                        <tr>
                           <th className="p-2 text-left">{t.calc.table.period}</th>
                           <th className="p-2">{t.calc.table.gain}</th>
                           <th className="p-2">{t.calc.table.end}</th>
                        </tr>
                     </thead>
                     <tbody>
                        {result.data.map((row: any) => (
                           <tr key={row.period} className="border-b border-gray-100 dark:border-slate-700 last:border-0 bg-white dark:bg-slate-800">
                              <td className="p-2 text-left font-bold text-gray-400 dark:text-gray-500">{row.period}</td>
                              <td className="p-2 text-green-600 dark:text-green-400">+{row.profit > 0 ? (row.profit / (row.period || 1)).toFixed(0) : 0}</td> {/* Rough calc for visual */}
                              <td className="p-2 font-bold text-cartoon-dark dark:text-white">{row.balance.toLocaleString()}</td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            )}
         </Card>
      )}

      {/* Bottom Actions */}
      <div className="grid grid-cols-2 gap-4">
         <Button variant="secondary" onClick={() => setSaveModalOpen(true)}>
            <Save size={18}/> {t.calc.actions.saveHist}
         </Button>
         <Button variant="outline" onClick={() => setHistoryModalOpen(true)}>
            <Download size={18}/> {t.calc.actions.history}
         </Button>
      </div>

      {/* Save Modal */}
      <Modal isOpen={saveModalOpen} onClose={() => setSaveModalOpen(false)} title={t.calc.modal.saveTitle}>
         <div className="space-y-4">
            <Input label={t.record.accName} value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder={t.calc.modal.namePlaceholder} />
            <Button onClick={saveToHistory} className="w-full">{t.common.save}</Button>
         </div>
      </Modal>

      {/* History Modal */}
      <Modal isOpen={historyModalOpen} onClose={() => setHistoryModalOpen(false)} title={t.calc.modal.histTitle}>
         <div className="space-y-2">
            {state.calculationHistory?.map(item => (
               <div key={item.id} onClick={() => loadHistory(item)} className="bg-gray-50 dark:bg-slate-700 p-3 rounded-xl border border-gray-200 dark:border-slate-600 cursor-pointer hover:bg-white dark:hover:bg-slate-600 hover:shadow-md transition-all">
                  <div className="flex justify-between font-bold text-sm mb-1 text-cartoon-dark dark:text-white">
                     <span>{item.name}</span>
                     <span className="text-gray-400 text-xs">{item.date}</span>
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                     {t.calc.results.total}: {item.result.total.toLocaleString()}
                  </div>
               </div>
            ))}
            {(!state.calculationHistory || state.calculationHistory.length === 0) && (
               <p className="text-center text-gray-400 text-sm py-4">{t.calc.modal.noHist}</p>
            )}
         </div>
      </Modal>

    </div>
  );
};

export default Calculator;