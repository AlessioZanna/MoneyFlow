export interface Subscription {
  id: string;
  name: string;
  amount: number;
  day_of_month: number;
  category: string;
  icon?: string;
  color?: string;
  created_at?: string;
}

export interface Wallet {
  id: string;
  name: string;
  budget: number;
  spent: number;
  icon: string;
  color: string;
  wallet_type: 'spending' | 'savings';
  goal?: number;
  saved: number;
  created_at?: string;
}

export interface Expense {
  id: string;
  name: string;
  amount: number;
  is_fixed: boolean;
  category?: string;
  created_at?: string;
}

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  date: string;
  wallet_id?: string;
  category?: string;
  created_at?: string;
}

export interface BudgetConfig {
  id: string;
  monthly_salary: number;
  remaining_balance: number;
  month: string;
  updated_at?: string;
}
