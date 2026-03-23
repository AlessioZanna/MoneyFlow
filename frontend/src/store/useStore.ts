import { create } from 'zustand';
import { api } from '../utils/api';
import { Subscription, Wallet, Expense, Transaction, BudgetConfig } from '../types';

interface AppState {
  // Data
  budget: BudgetConfig | null;
  subscriptions: Subscription[];
  wallets: Wallet[];
  expenses: Expense[];
  transactions: Transaction[];
  isLoading: boolean;

  // Actions
  fetchBudget: () => Promise<void>;
  updateBudget: (params: { salary?: number; balance?: number; month?: string }) => Promise<void>;
  transferToBudget: (amount: number) => Promise<void>;

  fetchSubscriptions: () => Promise<void>;
  addSubscription: (data: Omit<Subscription, 'id' | 'created_at'>) => Promise<void>;
  updateSubscription: (id: string, data: Omit<Subscription, 'id' | 'created_at'>) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;

  fetchWallets: () => Promise<void>;
  addWallet: (data: Omit<Wallet, 'id' | 'created_at'>) => Promise<void>;
  updateWallet: (id: string, data: Omit<Wallet, 'id' | 'created_at'>) => Promise<void>;
  deleteWallet: (id: string) => Promise<void>;
  spendFromWallet: (walletId: string, amount: number, description: string, date: string) => Promise<void>;

  fetchExpenses: () => Promise<void>;
  addExpense: (data: Omit<Expense, 'id' | 'created_at'>) => Promise<void>;
  updateExpense: (id: string, data: Omit<Expense, 'id' | 'created_at'>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  fetchTransactions: (month?: string) => Promise<void>;
  addTransaction: (data: Omit<Transaction, 'id' | 'created_at'>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;

  initializeData: () => Promise<void>;
  resetAllData: () => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
  budget: null,
  subscriptions: [],
  wallets: [],
  expenses: [],
  transactions: [],
  isLoading: false,

  fetchBudget: async () => {
    const budget = await api.getBudget();
    set({ budget });
  },

  updateBudget: async (params) => {
    const budget = await api.updateBudget(params);
    set({ budget });
  },

  transferToBudget: async (amount) => {
    const budget = await api.transferToBudget(amount);
    set({ budget });
  },

  fetchSubscriptions: async () => {
    const subscriptions = await api.getSubscriptions();
    set({ subscriptions });
  },

  addSubscription: async (data) => {
    const newSub = await api.createSubscription(data);
    set((state) => ({ subscriptions: [...state.subscriptions, newSub] }));
  },

  updateSubscription: async (id, data) => {
    const updated = await api.updateSubscription(id, data);
    set((state) => ({
      subscriptions: state.subscriptions.map((s) => (s.id === id ? updated : s)),
    }));
  },

  deleteSubscription: async (id) => {
    await api.deleteSubscription(id);
    set((state) => ({
      subscriptions: state.subscriptions.filter((s) => s.id !== id),
    }));
  },

  fetchWallets: async () => {
    const wallets = await api.getWallets();
    set({ wallets });
  },

  addWallet: async (data) => {
    const newWallet = await api.createWallet(data);
    set((state) => ({ wallets: [...state.wallets, newWallet] }));
  },

  updateWallet: async (id, data) => {
    const updated = await api.updateWallet(id, data);
    set((state) => ({
      wallets: state.wallets.map((w) => (w.id === id ? updated : w)),
    }));
  },

  deleteWallet: async (id) => {
    await api.deleteWallet(id);
    set((state) => ({
      wallets: state.wallets.filter((w) => w.id !== id),
    }));
  },

  spendFromWallet: async (walletId, amount, description, date) => {
    await api.spendFromWallet({ wallet_id: walletId, amount, description, date });
    await get().fetchWallets();
    await get().fetchBudget();
    await get().fetchTransactions();
  },

  fetchExpenses: async () => {
    const expenses = await api.getExpenses();
    set({ expenses });
  },

  addExpense: async (data) => {
    const newExpense = await api.createExpense(data);
    set((state) => ({ expenses: [...state.expenses, newExpense] }));
  },

  updateExpense: async (id, data) => {
    const updated = await api.updateExpense(id, data);
    set((state) => ({
      expenses: state.expenses.map((e) => (e.id === id ? updated : e)),
    }));
  },

  deleteExpense: async (id) => {
    await api.deleteExpense(id);
    set((state) => ({
      expenses: state.expenses.filter((e) => e.id !== id),
    }));
  },

  fetchTransactions: async (month) => {
    const transactions = await api.getTransactions(month);
    set({ transactions });
  },

  addTransaction: async (data) => {
    const newTx = await api.createTransaction(data);
    set((state) => ({ transactions: [...state.transactions, newTx] }));
  },

  deleteTransaction: async (id) => {
    await api.deleteTransaction(id);
    set((state) => ({
      transactions: state.transactions.filter((t) => t.id !== id),
    }));
  },

  initializeData: async () => {
    set({ isLoading: true });
    try {
      await Promise.all([
        get().fetchBudget(),
        get().fetchSubscriptions(),
        get().fetchWallets(),
        get().fetchExpenses(),
        get().fetchTransactions(),
      ]);
    } catch (error) {
      console.error('Error initializing data:', error);
    }
    set({ isLoading: false });
  },

  resetAllData: async () => {
    await api.resetData();
    await get().initializeData();
  },
}));
