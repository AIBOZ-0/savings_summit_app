import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AppState, SimulationScenario, Goal } from '../types';
import { Card, Button, Input, Select, Modal } from '../components/UI';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { Plus, Trash2, Copy, Play, Save, RotateCcw, TrendingUp, AlertTriangle, Target, Lightbulb, History, Download, Share2, CheckCircle } from 'lucide-react';

interface SimProps {
  t: any;
  state: AppState;
  dispatch?: any;
}

const COLORS = ['#fbbf24', '#38bdf8', '#f43f5e', '#a78bfa'];

const Simulation: React.FC<SimProps> = ({ t, state, dispatch }) => {
  const currentNetWorth = state.accounts.reduce((sum, acc) => sum + (acc.isLiability ? -acc.currentBalance : acc.currentBalance), 0);

  // --- State ---
  const [scenarios, setScenarios] = useState<SimulationScenario[]>([
    {
      id: '1',
      name: `${t.sim.scenario} A`,
      initialAmount: currentNetWorth > 0 ? currentNetWorth : 10000,
      monthlyContribution: 2000,
      annualRate: 5,
      years: 10,
      color: COLORS[0]
    }
  ]);
  const [activeGoalId, setActiveGoalId] = useState<string>('');
  const [chartData, setChartData] = useState<any[]>([]);
  const [hasRun, setHasRun] = useState(false);
  
  // Modals
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

  // --- Derived ---
  const activeGoal = state.goals.find(g => g.id === activeGoalId);

  // --- Helper: Axis Formatter ---
  const formatAxis = (val: number) => {
    if (state.language === 'zh') {
      if (Math.abs(val) >= 10000) return `${(val / 10000).toFixed(1).replace('.0', '')}万`;
      return val.toString();
    }
    if (Math.abs(val) >= 1000) return `${(val / 1000).toFixed(0)}k`;
    return val.toString();
  };

  // --- Logic ---
  const runSimulation = useCallback(() => {
    // Determine max years to normalize chart x-axis
    const maxYears = Math.max(...scenarios.map(s => s.years));
    const dataPoints = [];

    // Initialize trackers for each scenario
    const currentValues = scenarios.map(s => ({
       id: s.id,
       val: s.initialAmount,
       invested: s.initialAmount,
       monthlyRate: s.annualRate / 100 / 12,
       monthlyContrib: s.monthlyContribution
    }));

    // Loop through years/months
    // To keep chart clean, we plot yearly points, but calculate monthly
    for (let year = 0; year <= maxYears; year++) {
       const point: any = { year };
       
       scenarios.forEach((s, idx) => {
          if (year <= s.years) {
            point[s.id] = Math.round(currentValues[idx].val);
          }
       });
       dataPoints.push(point);

       // Advance 1 year (12 months compounding)
       for (let m = 0; m < 12; m++) {
          currentValues.forEach((tracker, idx) => {
             const s = scenarios[idx];
             if (year < s.years) {
               tracker.val = (tracker.val + tracker.monthlyContrib) * (1 + tracker.monthlyRate);
               tracker.invested += tracker.monthlyContrib;
             }
          });
       }
    }
    setChartData(dataPoints);
    setHasRun(true);
  }, [scenarios]);

  const calculateFinals = (s: SimulationScenario) => {
     let val = s.initialAmount;
     let invested = s.initialAmount;
     const monthlyRate = s.annualRate / 100 / 12;
     for(let i=0; i<s.years*12; i++) {
        val = (val + s.monthlyContribution) * (1 + monthlyRate);
        invested += s.monthlyContribution;
     }
     return { final: Math.round(val), invested: Math.round(invested), interest: Math.round(val - invested) };
  };

  // Auto-run whenever scenarios change
  useEffect(() => {
     runSimulation();
  }, [runSimulation]);

  // --- Handlers ---
  const updateScenario = (id: string, field: keyof SimulationScenario, val: any) => {
    setScenarios(scenarios.map(s => s.id === id ? { ...s, [field]: val } : s));
  };

  const addScenario = () => {
    if (scenarios.length >= 3) return;
    const base = scenarios[0];
    const newId = Math.random().toString(36).substr(2, 9);
    setScenarios([...scenarios, { 
      ...base, 
      id: newId, 
      name: `${t.sim.scenario} ${String.fromCharCode(65 + scenarios.length)}`, 
      color: COLORS[scenarios.length] 
    }]);
  };

  const removeScenario = (id: string) => {
    if (scenarios.length <= 1) return;
    setScenarios(scenarios.filter(s => s.id !== id));
  };

  const importNetWorth = (id: string) => {
    updateScenario(id, 'initialAmount', currentNetWorth > 0 ? currentNetWorth : 0);
  };
  
  const handleSaveSimulation = () => {
    if (!saveName || !dispatch) return;
    dispatch({ 
      type: 'SAVE_SIMULATION', 
      payload: { 
        id: Math.random().toString(36).substr(2, 9), 
        date: new Date().toISOString().split('T')[0], 
        name: saveName, 
        scenarios 
      } 
    });
    setSaveModalOpen(false);
    setSaveName('');
  };

  const loadHistory = (item: any) => {
    setScenarios(item.scenarios);
    setHistoryModalOpen(false);
    // Auto-run will trigger via useEffect
  };

  // --- AI Insights ---
  const aiInsights = useMemo(() => {
    if (!hasRun) return [];
    const main = scenarios[0];
    const { final } = calculateFinals(main);
    const msgs = [];
    
    // Goal Analysis
    if (activeGoal) {
       if (final >= activeGoal.targetAmount) {
         msgs.push({ type: 'good', text: `${t.sim.goal.status.success} "${activeGoal.name}"!` });
       } else {
         const diff = activeGoal.targetAmount - final;
         msgs.push({ type: 'bad', text: `${t.sim.goal.status.fail} "${activeGoal.name}". ${t.sim.goal.diff}: ${state.currency==='USD'?'$':'¥'}${diff.toLocaleString()}` });
         
         // Suggestion
         msgs.push({ 
           type: 'tip', 
           text: state.language === 'zh' ? `建议将月存增加以达成目标。` : `Increase monthly save to reach goal.`,
           action: () => { updateScenario(main.id, 'monthlyContribution', main.monthlyContribution + 500); } 
         });
       }
    }

    // General Tips
    if (main.annualRate < 3) msgs.push({ type: 'tip', text: state.language==='zh' ? "收益率保守。若提升至 5%，复利效应将显著增强。" : "Conservative rate. Boosting to 5% significantly increases compound effect.", action: () => { updateScenario(main.id, 'annualRate', 5); } });
    
    return msgs;
  }, [scenarios, activeGoal, hasRun, state.language, state.currency]);


  return (
    <div className="space-y-6 pb-24">
      {/* Header Actions */}
      <div className="flex justify-between items-center">
         <div>
            <h2 className="text-xl font-black text-cartoon-dark dark:text-white">{t.sim.title}</h2>
            <p className="text-xs font-bold text-gray-400">{t.sim.subtitle}</p>
         </div>
         <div className="flex gap-2">
            <Button variant="outline" className="!p-2" onClick={() => setHistoryModalOpen(true)}>
               <History size={18}/>
            </Button>
            <Button variant="secondary" className="!p-2" onClick={() => setSaveModalOpen(true)}>
               <Save size={18}/>
            </Button>
         </div>
      </div>

      {/* Inputs Area - Tabs for Scenarios */}
      <Card className="!p-0 border-2 border-cartoon-dark dark:border-slate-600">
         <div className="flex bg-gray-100 dark:bg-slate-700 overflow-x-auto no-scrollbar rounded-t-[14px] overflow-hidden">
            {scenarios.map((s, i) => (
               <div key={s.id} className={`flex-1 min-w-[100px] p-3 border-r border-gray-200 dark:border-slate-600 cursor-pointer transition-colors relative group ${i===0 ? 'bg-white dark:bg-slate-800 font-bold' : 'bg-gray-50 dark:bg-slate-700 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-600'}`}>
                  <div className="flex justify-between items-center mb-1">
                     <span className="text-xs uppercase tracking-wide" style={{color: s.color}}>{s.name}</span>
                     {scenarios.length > 1 && (
                        <button onClick={(e) => { e.stopPropagation(); removeScenario(s.id); }} className="text-gray-300 hover:text-red-500"><Trash2 size={12}/></button>
                     )}
                  </div>
                  {/* Inputs for this scenario */}
                  <div className="space-y-2">
                     <div className="flex items-center gap-1">
                        <span className="text-[10px] text-gray-400 dark:text-gray-500">{t.sim.inputs.initial}</span>
                        <input 
                           type="number" 
                           className="w-full text-xs font-bold bg-transparent border-b border-gray-300 dark:border-slate-500 text-cartoon-dark dark:text-white focus:border-cartoon-primary outline-none"
                           value={s.initialAmount}
                           onChange={(e) => updateScenario(s.id, 'initialAmount', parseFloat(e.target.value))}
                        />
                        <button onClick={() => importNetWorth(s.id)} className="text-[10px] text-cartoon-secondary">↓</button>
                     </div>
                     <div className="flex items-center gap-1">
                        <span className="text-[10px] text-gray-400 dark:text-gray-500">{t.sim.inputs.monthly}</span>
                        <input 
                           type="number" 
                           className="w-full text-xs font-bold bg-transparent border-b border-gray-300 dark:border-slate-500 text-cartoon-dark dark:text-white focus:border-cartoon-primary outline-none"
                           value={s.monthlyContribution}
                           onChange={(e) => updateScenario(s.id, 'monthlyContribution', parseFloat(e.target.value))}
                        />
                     </div>
                     <div className="flex items-center gap-1">
                        <span className="text-[10px] text-gray-400 dark:text-gray-500">{t.sim.inputs.rate}</span>
                        <input 
                           type="number" 
                           className={`w-full text-xs font-bold bg-transparent border-b outline-none text-cartoon-dark dark:text-white ${s.annualRate > 15 ? 'text-red-500 border-red-300' : 'border-gray-300 dark:border-slate-500 focus:border-cartoon-primary'}`}
                           value={s.annualRate}
                           onChange={(e) => updateScenario(s.id, 'annualRate', parseFloat(e.target.value))}
                        />
                     </div>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-gray-400 dark:text-gray-500">{t.sim.inputs.years}</span>
                        <input 
                           type="number" 
                           className="w-full text-xs font-bold bg-transparent border-b border-gray-300 dark:border-slate-500 text-cartoon-dark dark:text-white focus:border-cartoon-primary outline-none"
                           value={s.years}
                           onChange={(e) => updateScenario(s.id, 'years', parseFloat(e.target.value))}
                        />
                     </div>
                  </div>
               </div>
            ))}
            {scenarios.length < 3 && (
               <button onClick={addScenario} className="flex-1 min-w-[40px] flex items-center justify-center bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-400 transition-colors">
                  <Plus size={20}/>
               </button>
            )}
         </div>
         
         <div className="p-3 bg-white dark:bg-slate-800 border-t border-gray-100 dark:border-slate-700 flex justify-between items-center gap-3 rounded-b-[14px]">
             <div className="flex items-center gap-2 flex-1">
                <Target size={16} className="text-cartoon-accent shrink-0"/>
                <div className="w-full">
                  <Select 
                    value={activeGoalId}
                    onChange={(e) => setActiveGoalId(e.target.value)}
                    containerClassName="!mb-0"
                    className="!py-1.5 text-xs"
                    placeholder={t.sim.goal.link}
                    emptyText={t.common.noOptions}
                  >
                     <option value="">{t.sim.goal.link}</option>
                     {state.goals.map(g => <option key={g.id} value={g.id}>{g.name} ({g.targetAmount})</option>)}
                  </Select>
                </div>
             </div>
             {/* Run button is now just for manual refresh or feel, as it auto-runs */}
             <Button variant="primary" className="!py-2 !px-4 text-xs" onClick={runSimulation}>
                <Play size={14} fill="currentColor"/> {t.sim.run}
             </Button>
         </div>
      </Card>

      {/* Main Result Card */}
      {hasRun && (
        <>
         <Card className="bg-sky-500 text-white border-sky-600 overflow-hidden relative">
             <div className="grid grid-cols-2 gap-4 relative z-10">
                <div>
                   <p className="text-white/80 text-[10px] font-bold uppercase tracking-widest mb-1">{t.sim.stats.final}</p>
                   <h2 className="text-3xl font-black text-white">
                      {state.currency === 'USD' ? '$' : '¥'}{calculateFinals(scenarios[0]).final.toLocaleString()}
                   </h2>
                </div>
                <div className="text-right">
                   <p className="text-white/80 text-[10px] font-bold uppercase tracking-widest mb-1">{t.sim.stats.interest}</p>
                   <h2 className="text-xl font-bold text-green-300">
                      +{calculateFinals(scenarios[0]).interest.toLocaleString()}
                   </h2>
                   <p className="text-[10px] text-white/70 mt-1">{t.sim.stats.invested}: {calculateFinals(scenarios[0]).invested.toLocaleString()}</p>
                </div>
             </div>
             {/* Decor */}
             <div className="absolute right-[-20px] bottom-[-20px] opacity-10">
                <TrendingUp size={100} color="white"/>
             </div>
         </Card>

         {/* Chart */}
         <Card title={t.sim.chart} className="h-72">
            <ResponsiveContainer width="100%" height="100%">
               {/* Fixed margins for chart overflow */}
               <LineChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid stroke="#eee" strokeDasharray="3 3" />
                  <XAxis dataKey="year" tick={{fontSize: 10}} />
                  <YAxis tick={{fontSize: 10}} tickFormatter={formatAxis} width={40} />
                  <Tooltip 
                     contentStyle={{ borderRadius: '8px', fontSize: '12px' }} 
                     formatter={(value: any, name: any) => [value.toLocaleString(), name]}
                     labelFormatter={(label) => state.language === 'zh' ? `第 ${label} 年` : `Year ${label}`}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }}/>
                  {scenarios.map(s => (
                     <Line 
                        key={s.id} 
                        type="monotone" 
                        dataKey={s.id} 
                        name={s.name} 
                        stroke={s.color} 
                        strokeWidth={3} 
                        dot={false} 
                     />
                  ))}
               </LineChart>
            </ResponsiveContainer>
         </Card>

         {/* Comparison Table */}
         {scenarios.length > 1 && (
            <Card title={t.sim.compare} className="!p-0 overflow-hidden">
               <table className="w-full text-xs text-right">
                  <thead className="bg-gray-100 dark:bg-slate-700 text-gray-500 dark:text-gray-400">
                     <tr>
                        <th className="p-3 text-left">{t.sim.scenario}</th>
                        <th className="p-3">Input</th>
                        <th className="p-3">{t.sim.result}</th>
                     </tr>
                  </thead>
                  <tbody>
                     {scenarios.map(s => {
                        const res = calculateFinals(s);
                        return (
                           <tr key={s.id} className="border-b border-gray-100 dark:border-slate-700 last:border-0 bg-white dark:bg-slate-800">
                              <td className="p-3 text-left font-bold" style={{color: s.color}}>{s.name}</td>
                              <td className="p-3 text-gray-500 dark:text-gray-400">
                                 <div>{s.annualRate}%</div>
                                 <div>+{s.monthlyContribution}/m</div>
                              </td>
                              <td className="p-3 font-bold text-cartoon-dark dark:text-white">
                                 {res.final.toLocaleString()}
                              </td>
                           </tr>
                        );
                     })}
                  </tbody>
               </table>
            </Card>
         )}

         {/* AI Insights */}
         {aiInsights.length > 0 && (
            <Card className="bg-gradient-to-r from-sky-50 to-blue-50 dark:from-sky-900/30 dark:to-blue-900/30 border-sky-100 dark:border-sky-800">
               <div className="flex items-center gap-2 mb-3">
                  <div className="bg-white dark:bg-slate-800 p-1.5 rounded-lg shadow-sm text-yellow-500"><Lightbulb size={18}/></div>
                  <h3 className="font-bold text-sm text-sky-900 dark:text-sky-200">{t.sim.ai.title}</h3>
               </div>
               <div className="space-y-3">
                  {aiInsights.map((insight, i) => (
                     <div key={i} className="flex gap-2 items-start text-xs text-sky-800 dark:text-sky-300 font-bold bg-white/50 dark:bg-slate-800/50 p-2 rounded-lg">
                        {insight.type === 'good' && <CheckCircle size={14} className="text-green-500 mt-0.5 shrink-0"/>}
                        {insight.type === 'bad' && <AlertTriangle size={14} className="text-red-500 mt-0.5 shrink-0"/>}
                        {insight.type === 'tip' && <div className="w-1.5 h-1.5 rounded-full bg-sky-400 mt-1.5 shrink-0"></div>}
                        <div className="flex-1">
                           <p>{insight.text}</p>
                           {insight.action && (
                              <button 
                                 onClick={insight.action}
                                 className="text-[10px] bg-sky-100 dark:bg-sky-900 hover:bg-sky-200 dark:hover:bg-sky-800 text-sky-700 dark:text-sky-300 px-2 py-0.5 rounded mt-1 transition-colors"
                              >
                                 {t.sim.ai.apply}
                              </button>
                           )}
                        </div>
                     </div>
                  ))}
               </div>
            </Card>
         )}
         
         <div className="text-center">
            <Button variant="ghost" className="text-xs text-gray-400 mx-auto" onClick={() => window.print()}>
               <Share2 size={14}/> {t.common.shareContent}
            </Button>
         </div>
         </>
      )}

      {/* Save Modal */}
      <Modal isOpen={saveModalOpen} onClose={() => setSaveModalOpen(false)} title={t.sim.modal.saveTitle}>
         <div className="space-y-4">
            <Input label={t.record.accName} value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder={t.sim.modal.namePlaceholder} />
            <Button onClick={handleSaveSimulation} className="w-full">{t.common.save}</Button>
         </div>
      </Modal>

      {/* History Modal */}
      <Modal isOpen={historyModalOpen} onClose={() => setHistoryModalOpen(false)} title={t.sim.modal.histTitle}>
         <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {state.simulationHistory?.map(item => (
               <div key={item.id} className="bg-gray-50 dark:bg-slate-700 p-3 rounded-xl border border-gray-200 dark:border-slate-600 flex justify-between items-center group">
                  <div onClick={() => loadHistory(item)} className="cursor-pointer flex-1">
                     <div className="font-bold text-sm text-cartoon-dark dark:text-white mb-1">{item.name}</div>
                     <div className="text-xs text-gray-400">{item.date} • {item.scenarios.length} {t.sim.scenario}</div>
                  </div>
                  <button 
                     onClick={() => { if(confirm(t.record.confirmDelete)) dispatch({type: 'DELETE_SIMULATION', payload: item.id}); }}
                     className="p-2 text-gray-300 hover:text-red-500"
                  >
                     <Trash2 size={16}/>
                  </button>
               </div>
            ))}
            {(!state.simulationHistory || state.simulationHistory.length === 0) && (
               <p className="text-center text-gray-400 text-sm py-4">{t.sim.modal.noHist}</p>
            )}
         </div>
      </Modal>

    </div>
  );
};

export default Simulation;