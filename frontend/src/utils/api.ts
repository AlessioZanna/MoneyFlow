const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export const api = {
  // Budget
  getBudget: async () => {
    const res = await fetch(`${API_URL}/api/budget`);
    return res.json();
  },
  updateBudget: async (params: { salary?: number; balance?: number; month?: string }) => {
    const queryParams = new URLSearchParams();
    if (params.salary !== undefined) queryParams.append('salary', String(params.salary));
    if (params.balance !== undefined) queryParams.append('balance', String(params.balance));
    if (params.month) queryParams.append('month', params.month);
    const res = await fetch(`${API_URL}/api/budget?${queryParams}`, { method: 'PUT' });
    return res.json();
  },
  transferToBudget: async (amount: number) => {
    const res = await fetch(`${API_URL}/api/budget/transfer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount }),
    });
    return res.json();
  },

  // Subscriptions
  getSubscriptions: async () => {
    const res = await fetch(`${API_URL}/api/subscriptions`);
    return res.json();
  },
  createSubscription: async (data: any) => {
    const res = await fetch(`${API_URL}/api/subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  updateSubscription: async (id: string, data: any) => {
    const res = await fetch(`${API_URL}/api/subscriptions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  deleteSubscription: async (id: string) => {
    const res = await fetch(`${API_URL}/api/subscriptions/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // Wallets
  getWallets: async () => {
    const res = await fetch(`${API_URL}/api/wallets`);
    return res.json();
  },
  createWallet: async (data: any) => {
    const res = await fetch(`${API_URL}/api/wallets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  updateWallet: async (id: string, data: any) => {
    const res = await fetch(`${API_URL}/api/wallets/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  deleteWallet: async (id: string) => {
    const res = await fetch(`${API_URL}/api/wallets/${id}`, { method: 'DELETE' });
    return res.json();
  },
  spendFromWallet: async (data: { wallet_id: string; amount: number; description: string; date: string }) => {
    const res = await fetch(`${API_URL}/api/wallets/spend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  addToSavings: async (data: { wallet_id: string; amount: number; description: string; date: string }) => {
    const res = await fetch(`${API_URL}/api/wallets/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  // Expenses
  getExpenses: async () => {
    const res = await fetch(`${API_URL}/api/expenses`);
    return res.json();
  },
  createExpense: async (data: any) => {
    const res = await fetch(`${API_URL}/api/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  updateExpense: async (id: string, data: any) => {
    const res = await fetch(`${API_URL}/api/expenses/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  deleteExpense: async (id: string) => {
    const res = await fetch(`${API_URL}/api/expenses/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // Transactions
  getTransactions: async (month?: string) => {
    const url = month ? `${API_URL}/api/transactions?month=${month}` : `${API_URL}/api/transactions`;
    const res = await fetch(url);
    return res.json();
  },
  createTransaction: async (data: any) => {
    const res = await fetch(`${API_URL}/api/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },
  deleteTransaction: async (id: string) => {
    const res = await fetch(`${API_URL}/api/transactions/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // Reset
  resetData: async () => {
    const res = await fetch(`${API_URL}/api/reset`, { method: 'POST' });
    return res.json();
  },
};
