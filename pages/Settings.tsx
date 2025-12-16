import React, { useState, useRef } from 'react';
import { AppState, Account } from '../types';
import { Card, Button, Input, Select, Switch, Modal } from '../components/UI';
import { 
  Globe, Trash2, Database, ShieldCheck, CreditCard, HelpCircle, 
  ChevronRight, Smartphone, Moon, Upload, Download, Edit2, LogOut
} from 'lucide-react';

interface SettingsProps {
  t: any;
  state: AppState;
  dispatch: any;
}

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1">{children}</h3>
);

const Settings: React.FC<SettingsProps> = ({ t, state, dispatch }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Account Management States
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [accountName, setAccountName] = useState('');

  // --- Handlers ---
  
  const handleAddAccount = () => {
    setEditingAccount(null);
    setAccountName('');
    setShowAccountModal(true);
  };

  const handleEditAccount = (acc: Account) => {
    setEditingAccount(acc);
    setAccountName(acc.name);
    setShowAccountModal(true);
  };

  const saveAccount = () => {
    if (!accountName) return;
    if (editingAccount) {
      dispatch({ type: 'UPDATE_ACCOUNT', payload: { ...editingAccount, name: accountName } });
    } else {
      const newAcc: Account = {
        id: Math.random().toString(36).substr(2, 9),
        name: accountName,
        isLiability: false,
        initialBalance: 0,
        currentBalance: 0
      };
      dispatch({ type: 'ADD_ACCOUNT', payload: newAcc });
    }
    setShowAccountModal(false);
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Account', 'Amount', 'Profit', 'Yield %', 'Note'];
    const rows = state.records.map(r => {
      const acc = state.accounts.find(a => a.id === r.accountId)?.name || 'Unknown';
      return [r.date, acc, r.amount, r.profit, r.yieldRate?.toFixed(2), r.note || ''].join(',');
    });
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `savings_summit_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBackupJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `savings_summit_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleRestoreJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files.length > 0) {
       fileReader.readAsText(e.target.files[0], "UTF-8");
       fileReader.onload = (e) => {
         try {
           if (e.target?.result) {
             const parsedData = JSON.parse(e.target.result as string);
             if (confirm(t.settings.data.clearConfirm)) { // Reusing confirmation message for overwrite
               dispatch({ type: 'LOAD', payload: parsedData });
               alert(t.settings.data.restoreSuccess);
             }
           }
         } catch (err) {
           alert(t.settings.data.invalidFile);
         }
       };
    }
  };

  // Helper to update nested notification settings
  const toggleNotify = (key: keyof typeof state.settings.notifications) => {
    dispatch({ 
      type: 'UPDATE_SETTINGS', 
      payload: { 
        notifications: { 
          ...state.settings.notifications, 
          [key]: !state.settings.notifications[key] 
        } 
      } 
    });
  };

  return (
    <div className="space-y-8 pb-24">
      
      {/* Account Management */}
      <div>
        <SectionTitle>{t.settings.sections.account}</SectionTitle>
        <Card className="!p-0 overflow-hidden">
          <div className="divide-y divide-gray-100 dark:divide-slate-700">
            {state.accounts.map(acc => (
              <div key={acc.id} className="flex justify-between items-center p-4 bg-white dark:bg-slate-800">
                <div>
                   <div className="flex items-center gap-2">
                     <p className="font-bold text-cartoon-dark dark:text-white">{acc.name}</p>
                     {acc.isLiability && <span className="text-[10px] bg-red-100 dark:bg-red-900/30 text-red-500 dark:text-red-400 px-1.5 rounded border border-red-200 dark:border-red-800/50">{t.settings.account.liability}</span>}
                   </div>
                   <p className="text-xs text-gray-400">
                      {state.currency === 'USD' ? '$' : '¥'}{acc.currentBalance.toLocaleString()}
                   </p>
                </div>
                <div className="flex gap-2">
                   <button onClick={() => handleEditAccount(acc)} className="p-2 bg-gray-100 dark:bg-slate-700 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600">
                     <Edit2 size={16}/>
                   </button>
                   <button 
                      onClick={() => { if(confirm(t.record.confirmDelete)) dispatch({type: 'DELETE_ACCOUNT', payload: acc.id}) }}
                      className="p-2 bg-rose-50 dark:bg-rose-900/20 rounded-lg text-rose-500 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40"
                   >
                     <Trash2 size={16}/>
                   </button>
                </div>
              </div>
            ))}
            <button onClick={handleAddAccount} className="w-full py-3 text-center text-sm font-bold text-cartoon-primary hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors">
              + {t.settings.account.add}
            </button>
          </div>
        </Card>
      </div>

      {/* Data Management */}
      <div>
        <SectionTitle>{t.settings.sections.data}</SectionTitle>
        <div className="grid grid-cols-2 gap-3 mb-3">
           <Button variant="outline" className="text-xs" onClick={handleExportCSV}>
             <Download size={14} className="mr-1"/> {t.settings.data.exportCSV}
           </Button>
           <Button variant="outline" className="text-xs" onClick={() => alert(t.viz.actions.comingSoon)}>
             <Download size={14} className="mr-1"/> {t.settings.data.exportPDF}
           </Button>
        </div>
        <Card className="space-y-4">
           <div onClick={handleBackupJSON} className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-3">
                 <div className="p-2 bg-sky-100 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400 rounded-lg"><Database size={18}/></div>
                 <span className="font-bold text-sm text-cartoon-dark dark:text-white">{t.settings.data.backup}</span>
              </div>
              <ChevronRight size={18} className="text-gray-300 group-hover:text-cartoon-primary"/>
           </div>
           <div className="h-px bg-gray-100 dark:bg-slate-700"></div>
           <div onClick={() => fileInputRef.current?.click()} className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-3">
                 <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-lg"><Upload size={18}/></div>
                 <span className="font-bold text-sm text-cartoon-dark dark:text-white">{t.settings.data.restore}</span>
                 <input type="file" ref={fileInputRef} className="hidden" accept=".json" onChange={handleRestoreJSON}/>
              </div>
              <ChevronRight size={18} className="text-gray-300 group-hover:text-cartoon-primary"/>
           </div>
           <div className="h-px bg-gray-100 dark:bg-slate-700"></div>
           <div onClick={() => { if(confirm(t.settings.data.clearConfirm)) dispatch({ type: 'RESET' }) }} className="flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-3">
                 <div className="p-2 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-lg"><LogOut size={18}/></div>
                 <span className="font-bold text-sm text-red-600 dark:text-red-400">{t.settings.data.clear}</span>
              </div>
           </div>
        </Card>
      </div>

      {/* Personalization */}
      <div>
        <SectionTitle>{t.settings.sections.personal}</SectionTitle>
        <Card className="space-y-4">
           <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                 <Moon size={18} className="text-purple-500 dark:text-purple-400"/>
                 <span className="font-bold text-sm text-cartoon-dark dark:text-white">{t.settings.personal.theme}</span>
              </div>
              <div className="w-24">
                <Select 
                  value={state.settings?.theme} 
                  onChange={(e) => dispatch({type:'UPDATE_SETTINGS', payload: {theme: e.target.value}})}
                  containerClassName="!mb-0"
                  className="!py-1.5 !pl-2 !pr-6 text-xs"
                  placeholder="System"
                  emptyText=""
                >
                   <option value="light">Light</option>
                   <option value="dark">Dark</option>
                   <option value="system">System</option>
                </Select>
              </div>
           </div>
           <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                 <span className="text-lg font-black text-green-600 dark:text-green-400">$</span>
                 <span className="font-bold text-sm text-cartoon-dark dark:text-white">{t.settings.personal.currency}</span>
              </div>
              <div className="flex bg-gray-100 dark:bg-slate-700 rounded-lg p-0.5">
                 {['CNY','USD','EUR'].map(c => (
                    <button 
                      key={c}
                      onClick={() => dispatch({type:'SET_CURRENCY', payload: c})}
                      className={`text-[10px] px-2 py-1 rounded-md font-bold transition-all ${state.currency === c ? 'bg-white dark:bg-slate-500 shadow-sm text-cartoon-dark dark:text-white' : 'text-gray-400'}`}
                    >
                      {c}
                    </button>
                 ))}
              </div>
           </div>
           <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                 <Globe size={18} className="text-blue-500 dark:text-blue-400"/>
                 <span className="font-bold text-sm text-cartoon-dark dark:text-white">{t.settings.personal.lang}</span>
              </div>
              <Button variant="ghost" className="text-xs" onClick={() => dispatch({type:'TOGGLE_LANG'})}>
                 {state.language === 'zh' ? '中文' : 'English'}
              </Button>
           </div>
           
           <div className="border-t border-dashed border-gray-200 dark:border-slate-700 pt-3 space-y-3">
             <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-gray-500 dark:text-gray-400">{t.settings.personal.notif}</span>
                <Switch checked={state.settings?.notifications.enabled} onChange={(v) => toggleNotify('enabled')} />
             </div>
             {state.settings?.notifications.enabled && (
                <div className="pl-2 space-y-3 border-l-2 border-gray-100 dark:border-slate-700">
                   <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-600 dark:text-gray-400">{t.settings.personal.notifDaily}</span>
                      <input 
                        type="time" 
                        value={state.settings.notifications.dailyReminder}
                        onChange={(e) => dispatch({type:'UPDATE_SETTINGS', payload: {notifications: {dailyReminder: e.target.value}}})}
                        className="bg-gray-50 dark:bg-slate-700 text-xs rounded border border-gray-200 dark:border-slate-600 p-1 text-cartoon-dark dark:text-white" 
                      />
                   </div>
                   <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-600 dark:text-gray-400">{t.settings.personal.notifWeekly}</span>
                      <Switch checked={state.settings.notifications.weeklyProgress} onChange={() => toggleNotify('weeklyProgress')} />
                   </div>
                   <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-600 dark:text-gray-400">{t.settings.personal.notifNegative}</span>
                      <Switch checked={state.settings.notifications.negativeAlert} onChange={() => toggleNotify('negativeAlert')} />
                   </div>
                </div>
             )}
           </div>
        </Card>
      </div>

      {/* Privacy */}
      <div>
        <SectionTitle>{t.settings.sections.privacy}</SectionTitle>
        <Card className="space-y-4">
           <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                 <Smartphone size={18} className="text-cartoon-dark dark:text-white"/>
                 <span className="font-bold text-sm text-cartoon-dark dark:text-white">{t.settings.privacy.biometrics}</span>
              </div>
              <Switch checked={state.settings?.biometrics} onChange={(v) => dispatch({type:'UPDATE_SETTINGS', payload:{biometrics:v}})} />
           </div>
           <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                 <ShieldCheck size={18} className="text-green-500 dark:text-green-400"/>
                 <span className="font-bold text-sm text-cartoon-dark dark:text-white">{t.settings.privacy.encryption}</span>
              </div>
              <Switch checked={state.settings?.dataEncryption} onChange={(v) => dispatch({type:'UPDATE_SETTINGS', payload:{dataEncryption:v}})} />
           </div>
           <div className="text-center">
              <a href="#" className="text-xs text-gray-400 underline">{t.settings.privacy.policy}</a>
           </div>
        </Card>
      </div>

      {/* Subscription */}
      <div>
        <SectionTitle>{t.settings.sections.sub}</SectionTitle>
        <div className="bg-gradient-to-r from-cartoon-primary to-orange-400 rounded-2xl p-4 text-white shadow-pop">
           <div className="flex justify-between items-start mb-4">
              <div>
                 <p className="text-xs font-bold opacity-80 uppercase tracking-widest">{t.settings.sub.free}</p>
                 <h3 className="text-2xl font-black mt-1">PRO</h3>
              </div>
              <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm">
                 <CreditCard size={24} className="text-white"/>
              </div>
           </div>
           <Button className="w-full bg-white text-orange-500 border-none shadow-sm hover:bg-gray-50">
              {t.settings.sub.upgrade}
           </Button>
           <button className="w-full text-center text-xs font-bold mt-3 opacity-80 hover:opacity-100">
              {t.settings.sub.restore}
           </button>
        </div>
      </div>

      {/* Help & Footer */}
      <div>
         <SectionTitle>{t.settings.sections.help}</SectionTitle>
         <Card className="space-y-2 !bg-transparent !border-0 !shadow-none !p-0">
             <div className="bg-white dark:bg-slate-800 border-2 border-cartoon-dark dark:border-slate-600 rounded-xl p-3 flex justify-between items-center cursor-pointer">
                <div className="flex items-center gap-2">
                   <HelpCircle size={18} className="text-gray-400"/>
                   <span className="font-bold text-sm text-cartoon-dark dark:text-white">{t.settings.help.about}</span>
                </div>
                <span className="text-xs text-gray-400">v1.0.2</span>
             </div>
             <div className="bg-white dark:bg-slate-800 border-2 border-cartoon-dark dark:border-slate-600 rounded-xl p-3 flex justify-between items-center cursor-pointer">
                <div className="flex items-center gap-2">
                   <span className="font-bold text-sm ml-6 text-cartoon-dark dark:text-white">{t.settings.help.feedback}</span>
                </div>
             </div>
         </Card>
         <p className="text-center text-[10px] text-gray-400 mt-6 font-bold">
            Made with ❤️ for Financial Freedom
         </p>
      </div>

      {/* Modals */}
      <Modal isOpen={showAccountModal} onClose={() => setShowAccountModal(false)} title={editingAccount ? t.settings.account.rename : t.settings.account.add}>
         <div className="space-y-4">
            <Input 
               label={t.record.accName} 
               value={accountName} 
               onChange={(e) => setAccountName(e.target.value)} 
               placeholder={t.settings.placeholders.accName}
            />
            <Button onClick={saveAccount} className="w-full">{t.common.save}</Button>
         </div>
      </Modal>

    </div>
  );
};

export default Settings;