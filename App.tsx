import React, { useReducer, useEffect, useMemo } from 'react';
import { AppState, Account, Record, Goal, CalculationHistoryItem, AppSettings, SimulationHistoryItem } from './types';
import { TEXTS } from './constants';
import { Home, ClipboardList, PieChart, Calculator, Settings as SettingsIcon, Activity } from 'lucide-react';

// Pages
import HomePage from './pages/Home';
import RecordPage from './pages/Record';
import SimulationPage from './pages/Simulation';
import CalculatorPage from './pages/Calculator';
import VizPage from './pages/Visualization';
import SettingsPage from './pages/Settings';

// Initial State
const defaultSettings: AppSettings = {
  theme: 'system',
  biometrics: false,
  dataEncryption: true,
  aiIntensity: 'medium',
  notifications: {
    enabled: true,
    dailyReminder: "20:00",
    weeklyProgress: true,
    inactivityAlert: 3,
    negativeAlert: true,
    aiTips: true
  }
};

const initialState: AppState = {
  language: 'zh',
  currency: 'CNY',
  accounts: [
    { id: '1', name: '支付宝', isLiability: false, initialBalance: 0, currentBalance: 0 },
    { id: '2', name: '银行卡', isLiability: false, initialBalance: 0, currentBalance: 0 }
  ],
  records: [],
  goals: [
    { id: '1', name: '买房首付', targetAmount: 1000000, currentAmount: 250000, isCompleted: false, type: 'manual' },
    { id: '2', name: '新款 Mac', targetAmount: 15000, currentAmount: 8000, isCompleted: false, type: 'manual' }
  ],
  currentAccountId: '1',
  calculationHistory: [],
  simulationHistory: [],
  settings: defaultSettings
};

// Helper: Recalculate profit/yield for all records of an account
// This ensures that inserting/deleting records in the past updates the future chain.
const recalculateAccountRecords = (records: Record[], accountId: string, accounts: Account[]) => {
  const account = accounts.find(a => a.id === accountId);
  if (!account) return records;

  // Separate records for this account
  const accountRecords = records.filter(r => r.accountId === accountId).sort((a, b) => new Date(a.date).getTime() - new Date(a.date).getTime());
  const otherRecords = records.filter(r => r.accountId !== accountId);

  // Re-calculate chain
  let prevBalance = account.initialBalance;
  
  const updatedAccountRecords = accountRecords.map(r => {
    // Current amount (balance) is the source of truth for continuity
    const profit = r.amount - prevBalance;
    const yieldRate = prevBalance !== 0 ? (profit / prevBalance) * 100 : 0;
    
    // Side effect: update prevBalance for next iteration
    prevBalance = r.amount;

    return {
      ...r,
      profit: parseFloat(profit.toFixed(2)),
      yieldRate: parseFloat(yieldRate.toFixed(2))
    };
  });

  return [...otherRecords, ...updatedAccountRecords];
};

// Reducer
type Action = 
  | { type: 'SET_TAB'; payload: string }
  | { type: 'ADD_RECORD'; payload: { record: Record } }
  | { type: 'UPDATE_RECORD'; payload: { record: Record } }
  | { type: 'DELETE_RECORD'; payload: string }
  | { type: 'ADD_ACCOUNT'; payload: Account }
  | { type: 'UPDATE_ACCOUNT'; payload: Account }
  | { type: 'DELETE_ACCOUNT'; payload: string }
  | { type: 'ADD_GOAL'; payload: Goal }
  | { type: 'UPDATE_GOAL'; payload: Goal }
  | { type: 'DELETE_GOAL'; payload: string }
  | { type: 'SAVE_CALCULATION'; payload: CalculationHistoryItem }
  | { type: 'SAVE_SIMULATION'; payload: SimulationHistoryItem }
  | { type: 'DELETE_SIMULATION'; payload: string }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'TOGGLE_LANG' }
  | { type: 'SET_CURRENCY'; payload: 'CNY' | 'USD' | 'EUR' }
  | { type: 'RESET' }
  | { type: 'LOAD', payload: AppState }
  | { type: 'SET_CURRENT_ACCOUNT'; payload: string };

function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'TOGGLE_LANG':
      return { ...state, language: state.language === 'zh' ? 'en' : 'zh' };
    case 'SET_CURRENCY':
      return { ...state, currency: action.payload };
    case 'SET_CURRENT_ACCOUNT':
      return { ...state, currentAccountId: action.payload };
    case 'ADD_RECORD': {
      const { record } = action.payload;
      // Remove existing record if same date/account to handle overwrite
      const filtered = state.records.filter(r => !(r.date === record.date && r.accountId === record.accountId));
      const newRecords = [...filtered, record];
      
      const recalculated = recalculateAccountRecords(newRecords, record.accountId, state.accounts);
      
      // Update account balance if it's the latest record
      const accRecs = recalculated.filter(r => r.accountId === record.accountId).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      const latestBalance = accRecs.length > 0 ? accRecs[0].amount : (state.accounts.find(a => a.id === record.accountId)?.initialBalance || 0);

      const updatedAccounts = state.accounts.map(a => a.id === record.accountId ? { ...a, currentBalance: latestBalance } : a);

      return { ...state, records: recalculated, accounts: updatedAccounts };
    }
    case 'UPDATE_RECORD': {
      const { record } = action.payload;
      const filtered = state.records.filter(r => r.id !== record.id);
      const newRecords = [...filtered, record];
      const recalculated = recalculateAccountRecords(newRecords, record.accountId, state.accounts);
      
      const accRecs = recalculated.filter(r => r.accountId === record.accountId).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      const latestBalance = accRecs.length > 0 ? accRecs[0].amount : (state.accounts.find(a => a.id === record.accountId)?.initialBalance || 0);
      const updatedAccounts = state.accounts.map(a => a.id === record.accountId ? { ...a, currentBalance: latestBalance } : a);

      return { ...state, records: recalculated, accounts: updatedAccounts };
    }
    case 'DELETE_RECORD': {
      const recordToDelete = state.records.find(r => r.id === action.payload);
      if (!recordToDelete) return state;

      const filtered = state.records.filter(r => r.id !== action.payload);
      const recalculated = recalculateAccountRecords(filtered, recordToDelete.accountId, state.accounts);

      const accRecs = recalculated.filter(r => r.accountId === recordToDelete.accountId).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      const latestBalance = accRecs.length > 0 ? accRecs[0].amount : (state.accounts.find(a => a.id === recordToDelete.accountId)?.initialBalance || 0);
      const updatedAccounts = state.accounts.map(a => a.id === recordToDelete.accountId ? { ...a, currentBalance: latestBalance } : a);

      return { ...state, records: recalculated, accounts: updatedAccounts };
    }
    case 'ADD_ACCOUNT':
      // Auto set as current
      return { ...state, accounts: [...state.accounts, action.payload], currentAccountId: action.payload.id };
    case 'UPDATE_ACCOUNT':
      return { ...state, accounts: state.accounts.map(a => a.id === action.payload.id ? action.payload : a) };
    case 'DELETE_ACCOUNT':
      // Delete associated records too
      return { 
        ...state, 
        accounts: state.accounts.filter(a => a.id !== action.payload),
        records: state.records.filter(r => r.accountId !== action.payload),
        currentAccountId: state.currentAccountId === action.payload ? (state.accounts[0]?.id || null) : state.currentAccountId
      };
    case 'ADD_GOAL':
      return { ...state, goals: [...state.goals, action.payload] };
    case 'UPDATE_GOAL':
      return { ...state, goals: state.goals.map(g => g.id === action.payload.id ? action.payload : g) };
    case 'DELETE_GOAL':
      return { ...state, goals: state.goals.filter(g => g.id !== action.payload) };
    case 'SAVE_CALCULATION':
      return { ...state, calculationHistory: [action.payload, ...(state.calculationHistory || [])].slice(0, 10) };
    case 'SAVE_SIMULATION':
      return { ...state, simulationHistory: [action.payload, ...(state.simulationHistory || [])].slice(0, 10) };
    case 'DELETE_SIMULATION':
      return { ...state, simulationHistory: state.simulationHistory.filter(s => s.id !== action.payload) };
    case 'UPDATE_SETTINGS':
       return { ...state, settings: { ...state.settings, ...action.payload, notifications: { ...state.settings.notifications, ...action.payload.notifications } } };
    case 'RESET':
      return initialState;
    case 'LOAD':
      return { ...initialState, ...action.payload, settings: { ...defaultSettings, ...action.payload.settings } };
    default:
      return state;
  }
}

const App: React.FC = () => {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [activeTab, setActiveTab] = React.useState('home');

  // Theme Switching Logic
  useEffect(() => {
    const root = window.document.documentElement;
    const theme = state.settings.theme;
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = theme === 'dark' || (theme === 'system' && systemDark);

    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  // Load from local storage
  useEffect(() => {
    const saved = localStorage.getItem('savings_summit_data');
    if (saved) {
      try {
        const loaded = JSON.parse(saved);
        dispatch({ type: 'LOAD', payload: loaded });
      } catch (e) {
        console.error("Failed to load data", e);
      }
    }
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem('savings_summit_data', JSON.stringify(state));
  }, [state]);

  const t = TEXTS[state.language];

  // Navigation config
  const navItems = [
    { id: 'home', icon: Home, label: t.nav.home },
    { id: 'record', icon: ClipboardList, label: t.nav.record },
    { id: 'simulation', icon: Activity, label: t.nav.simulation },
    { id: 'calculator', icon: Calculator, label: t.nav.calculator },
    { id: 'visualization', icon: PieChart, label: t.nav.visualization },
  ];

  return (
    <div className="min-h-screen bg-cartoon-bg dark:bg-slate-900 font-sans text-cartoon-dark dark:text-slate-100 select-none transition-colors duration-300">
      {/* Mobile-first Container */}
      <div className="max-w-md mx-auto min-h-screen relative bg-[#f8fafc] dark:bg-slate-900 shadow-2xl transition-colors duration-300">
        
        {/* Header */}
        <header className="px-6 pt-8 pb-4 flex justify-between items-center bg-white dark:bg-slate-800 sticky top-0 z-30 border-b-2 border-gray-100 dark:border-slate-700 transition-colors duration-300">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-cartoon-primary rounded-lg border-2 border-cartoon-dark dark:border-slate-600 shadow-pop-sm flex items-center justify-center">
              <span className="text-lg font-black text-cartoon-dark">$</span>
            </div>
            <h1 className="text-xl font-black tracking-tight">{state.language === 'zh' ? '储蓄巅峰' : 'Savings Summit'}</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-xs font-bold bg-gray-100 dark:bg-slate-700 px-2 py-1 rounded-md text-gray-500 dark:text-gray-400">
              {new Date().toLocaleDateString(state.language === 'zh' ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric' })}
            </div>
            <button 
              onClick={() => setActiveTab('settings')} 
              className={`p-1.5 rounded-lg transition-colors ${activeTab === 'settings' ? 'bg-cartoon-primary text-cartoon-dark' : 'hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-500 dark:text-gray-400'}`}
            >
               <SettingsIcon size={20} strokeWidth={2.5}/>
            </button>
          </div>
        </header>

        {/* Content Area */}
        <main className="p-4">
          {activeTab === 'home' && <HomePage state={state} t={t} onNavigate={setActiveTab} dispatch={dispatch} />}
          {activeTab === 'record' && <RecordPage state={state} t={t} dispatch={dispatch} />}
          {activeTab === 'simulation' && <SimulationPage state={state} t={t} dispatch={dispatch} />}
          {activeTab === 'calculator' && <CalculatorPage state={state} t={t} dispatch={dispatch} />}
          {activeTab === 'visualization' && <VizPage state={state} t={t} />}
          {activeTab === 'settings' && <SettingsPage state={state} t={t} dispatch={dispatch} />}
        </main>

        {/* Bottom Navigation */}
        <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-slate-800 border-t-2 border-cartoon-dark dark:border-slate-700 max-w-md mx-auto pb-safe transition-colors duration-300">
          <div className="flex justify-around items-center py-3">
            {navItems.map(item => {
              const isActive = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button 
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center gap-1 transition-all duration-200 ${isActive ? 'text-cartoon-dark dark:text-white scale-110' : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'}`}
                >
                  <div className={`p-2 rounded-xl transition-all ${isActive ? 'bg-cartoon-primary border-2 border-cartoon-dark dark:border-slate-600 shadow-pop-sm dark:shadow-none' : ''}`}>
                    <Icon size={20} strokeWidth={isActive ? 3 : 2} className={isActive ? 'text-cartoon-dark' : ''} />
                  </div>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};

export default App;