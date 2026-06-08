import React, { createContext, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { PaymentTransaction, PaymentsContextType } from '../types';
import { users } from '../data/users';

const BALANCES_KEY = 'business_nexus_payment_balances';
const TRANSACTIONS_KEY = 'business_nexus_payment_transactions';

const DEFAULT_BALANCES: Record<string, number> = users.reduce((balances, user) => {
  balances[user.id] = user.role === 'investor' ? 1250000 : 85000;
  return balances;
}, {} as Record<string, number>);

const INITIAL_TRANSACTIONS: PaymentTransaction[] = [
  {
    id: 'tx-1001',
    type: 'funding',
    amount: 250000,
    senderId: 'i1',
    receiverId: 'e1',
    senderName: 'Michael Rodriguez',
    receiverName: 'Sarah Johnson',
    status: 'completed',
    note: 'Seed funding tranche for TechWave AI',
    createdAt: '2026-05-28T14:10:00Z',
  },
  {
    id: 'tx-1002',
    type: 'deposit',
    amount: 50000,
    senderId: 'external-source',
    receiverId: 'i2',
    senderName: 'Stripe Treasury',
    receiverName: 'Jennifer Lee',
    status: 'completed',
    note: 'Wallet top up for follow-on investments',
    createdAt: '2026-05-29T09:42:00Z',
  },
  {
    id: 'tx-1003',
    type: 'withdrawal',
    amount: 18000,
    senderId: 'e3',
    receiverId: 'external-bank',
    senderName: 'Maya Patel',
    receiverName: 'Business Bank Account',
    status: 'completed',
    note: 'Operating expense transfer',
    createdAt: '2026-05-30T16:20:00Z',
  },
  {
    id: 'tx-1004',
    type: 'transfer',
    amount: 75000,
    senderId: 'i3',
    receiverId: 'e2',
    senderName: 'Robert Torres',
    receiverName: 'David Chen',
    status: 'pending',
    note: 'Follow-up investment review',
    createdAt: '2026-06-01T11:05:00Z',
  },
];

const PaymentsContext = createContext<PaymentsContextType | undefined>(undefined);

export const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);

const loadStoredBalances = () => {
  try {
    const stored = localStorage.getItem(BALANCES_KEY);
    return stored ? { ...DEFAULT_BALANCES, ...JSON.parse(stored) } : DEFAULT_BALANCES;
  } catch {
    return DEFAULT_BALANCES;
  }
};

const loadStoredTransactions = () => {
  try {
    const stored = localStorage.getItem(TRANSACTIONS_KEY);
    return stored ? (JSON.parse(stored) as PaymentTransaction[]) : INITIAL_TRANSACTIONS;
  } catch {
    return INITIAL_TRANSACTIONS;
  }
};

const buildFallbackName = (userId: string) => users.find(user => user.id === userId)?.name || userId;

export const PaymentsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [balances, setBalances] = useState<Record<string, number>>(loadStoredBalances);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>(loadStoredTransactions);

  useEffect(() => {
    localStorage.setItem(BALANCES_KEY, JSON.stringify(balances));
  }, [balances]);

  useEffect(() => {
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
  }, [transactions]);

  const recordTransaction = (
    transaction: Omit<PaymentTransaction, 'id' | 'createdAt' | 'senderName' | 'receiverName'> & {
      senderName?: string;
      receiverName?: string;
      createdAt?: string;
    },
  ) => {
    const entry: PaymentTransaction = {
      ...transaction,
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: transaction.createdAt || new Date().toISOString(),
      senderName: transaction.senderName || buildFallbackName(transaction.senderId),
      receiverName: transaction.receiverName || buildFallbackName(transaction.receiverId),
    };

    setTransactions(prev => [entry, ...prev]);
    return entry;
  };

  const balanceForUser = (userId: string) => balances[userId] ?? 0;

  const transactionsForUser = (userId: string) =>
    transactions.filter(transaction => transaction.senderId === userId || transaction.receiverId === userId);

  const deposit: PaymentsContextType['deposit'] = ({ userId, amount, source, note }) => {
    if (amount <= 0) {
      toast.error('Enter a deposit amount greater than zero.');
      return null;
    }

    setBalances(prev => ({
      ...prev,
      [userId]: (prev[userId] ?? 0) + amount,
    }));

    const entry = recordTransaction({
      type: 'deposit',
      amount,
      senderId: 'external-source',
      receiverId: userId,
      status: 'completed',
      note: note || `Deposit via ${source}`,
      senderName: source,
      receiverName: buildFallbackName(userId),
    });

    toast.success(`${formatCurrency(amount)} deposited successfully.`);
    return entry;
  };

  const withdraw: PaymentsContextType['withdraw'] = ({ userId, amount, destination, note }) => {
    if (amount <= 0) {
      toast.error('Enter a withdrawal amount greater than zero.');
      return null;
    }

    const currentBalance = balanceForUser(userId);
    if (currentBalance < amount) {
      const failed = recordTransaction({
        type: 'withdrawal',
        amount,
        senderId: userId,
        receiverId: 'external-bank',
        status: 'failed',
        note: note || 'Insufficient balance for withdrawal',
        senderName: buildFallbackName(userId),
        receiverName: destination,
      });
      toast.error('Withdrawal failed. Insufficient balance.');
      return failed;
    }

    setBalances(prev => ({
      ...prev,
      [userId]: (prev[userId] ?? 0) - amount,
    }));

    const entry = recordTransaction({
      type: 'withdrawal',
      amount,
      senderId: userId,
      receiverId: 'external-bank',
      status: 'completed',
      note: note || `Withdrawal to ${destination}`,
      senderName: buildFallbackName(userId),
      receiverName: destination,
    });

    toast.success(`${formatCurrency(amount)} withdrawn successfully.`);
    return entry;
  };

  const transfer: PaymentsContextType['transfer'] = ({ senderId, receiverId, amount, note, type = 'transfer' }) => {
    if (amount <= 0) {
      toast.error('Enter a transfer amount greater than zero.');
      return null;
    }

    const currentBalance = balanceForUser(senderId);
    if (currentBalance < amount) {
      const failed = recordTransaction({
        type,
        amount,
        senderId,
        receiverId,
        status: 'failed',
        note: note || 'Insufficient balance for transfer',
        senderName: buildFallbackName(senderId),
        receiverName: buildFallbackName(receiverId),
      });
      toast.error('Transfer failed. Insufficient balance.');
      return failed;
    }

    setBalances(prev => ({
      ...prev,
      [senderId]: (prev[senderId] ?? 0) - amount,
      [receiverId]: (prev[receiverId] ?? 0) + amount,
    }));

    const entry = recordTransaction({
      type,
      amount,
      senderId,
      receiverId,
      status: 'completed',
      note: note || (type === 'funding' ? 'Mock funding deal transfer' : 'Wallet to wallet transfer'),
      senderName: buildFallbackName(senderId),
      receiverName: buildFallbackName(receiverId),
    });

    toast.success(`${formatCurrency(amount)} transferred successfully.`);
    return entry;
  };

  const value: PaymentsContextType = {
    balanceForUser,
    transactions,
    transactionsForUser,
    deposit,
    withdraw,
    transfer,
  };

  return <PaymentsContext.Provider value={value}>{children}</PaymentsContext.Provider>;
};

export const usePayments = (): PaymentsContextType => {
  const context = useContext(PaymentsContext);
  if (!context) {
    throw new Error('usePayments must be used within a PaymentsProvider');
  }
  return context;
};