export type Language = 'zh' | 'en';

export type Currency = 'CNY' | 'USD' | 'EUR';

export interface Account {
  id: string;
  name: string;
  isLiability: boolean; // false for asset, true for liability
  initialBalance: number;
  currentBalance: number;
}

export interface Record {
  id: string;
  accountId: string;
  date: string; // ISO Date string YYYY-MM-DD
  amount: number; // The recorded balance or profit depending on type, usually final balance stored
  profit?: number;
  yieldRate?: number;
  type: 'balance' | 'profit'; // How it was entered
  note?: string;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number; // Derived from linked accounts or manual
  deadline?: string;
  isCompleted: boolean;
  type?: 'net_worth' | 'total_assets' | 'manual'; // Goal tracking type
}

export interface CalculationHistoryItem {
  id: string;
  date: string;
  name: string;
  params: CalculatorParams;
  result: { total: number; profit: number; yield: number };
}

export interface SimulationScenario {
  id: string;
  name: string;
  initialAmount: number;
  monthlyContribution: number;
  annualRate: number;
  years: number;
  color: string;
}

export interface SimulationHistoryItem {
  id: string;
  date: string;
  name: string;
  scenarios: SimulationScenario[];
}

export type Theme = 'light' | 'dark' | 'system';

export interface NotificationSettings {
  enabled: boolean;
  dailyReminder: string; // Time string "20:00"
  weeklyProgress: boolean;
  inactivityAlert: number; // Days threshold, 0 to disable
  negativeAlert: boolean;
  aiTips: boolean;
}

export interface AppSettings {
  theme: Theme;
  biometrics: boolean;
  dataEncryption: boolean;
  aiIntensity: 'low' | 'medium' | 'high';
  notifications: NotificationSettings;
}

export interface AppState {
  language: Language;
  currency: Currency;
  accounts: Account[];
  records: Record[];
  goals: Goal[];
  currentAccountId: string | null;
  calculationHistory: CalculationHistoryItem[];
  simulationHistory: SimulationHistoryItem[];
  settings: AppSettings;
}

export interface SimulationParams {
  initialAmount: number;
  monthlyContribution: number;
  annualRate: number;
  years: number;
}

export type CalcMode = 'daily' | 'monthly' | 'yearly' | 'custom';
export type CalcFreq = 'daily' | 'monthly' | 'yearly' | 'none';

export interface CalculatorParams {
  mode: CalcMode;
  solveFor: 'result' | 'rate' | 'duration';
  principal: number;
  rate: number; // Percentage
  duration: number; // Count of periods
  targetAmount?: number; // For reverse calc
  contribution: number;
  isContributionEnabled: boolean;
  compoundFreq: CalcFreq;
}
