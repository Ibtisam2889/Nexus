import React, { useState } from 'react';
import { ArrowDownLeft, ArrowRightLeft, ArrowUpRight, BadgeDollarSign, CreditCard, Landmark, ShieldCheck, Wallet } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { entrepreneurs, investors } from '../../data/users';
import { formatCurrency, usePayments } from '../../context/PaymentsContext';

type ActionMode = 'deposit' | 'withdraw' | 'transfer' | 'funding';

export const PaymentsPage: React.FC = () => {
  const { user } = useAuth();
  const { balanceForUser, transactionsForUser, deposit, withdraw, transfer } = usePayments();
  const [mode, setMode] = useState<ActionMode>('deposit');
  const [amount, setAmount] = useState('25000');
  const [source, setSource] = useState('Stripe Treasury');
  const [depositRail, setDepositRail] = useState<'stripe' | 'paypal'>('stripe');
  const [destination, setDestination] = useState('Business Bank Account');
  const [senderId, setSenderId] = useState(user?.role === 'investor' ? user.id : investors[0]?.id || '');
  const [receiverId, setReceiverId] = useState(user?.role === 'entrepreneur' ? user.id : entrepreneurs[0]?.id || '');
  const [dealName, setDealName] = useState('Seed round commitment');
  const [fundingRound, setFundingRound] = useState<'Pre-seed' | 'Seed' | 'Series A'>('Seed');
  const [dealStage, setDealStage] = useState<'term-sheet' | 'escrow' | 'released'>('term-sheet');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!user) return null;

  const currentBalance = balanceForUser(user.id);
  const allParticipants = [user, ...investors, ...entrepreneurs].filter(
    (participant, index, list) => list.findIndex(entry => entry.id === participant.id) === index,
  );
  const transferOptions = allParticipants;
  const investorOptions = allParticipants.filter(participant => participant.role === 'investor');
  const entrepreneurOptions = allParticipants.filter(participant => participant.role === 'entrepreneur');
  const actionCopy: Record<ActionMode, { title: string; description: string; icon: React.ReactNode }> = {
    deposit: {
      title: 'Deposit Funds',
      description: 'Top up a wallet using a mock Stripe-style checkout rail.',
      icon: <ArrowDownLeft size={18} />,
    },
    withdraw: {
      title: 'Withdraw Funds',
      description: 'Simulate a payout to a connected bank account.',
      icon: <ArrowUpRight size={18} />,
    },
    transfer: {
      title: 'Transfer Wallet',
      description: 'Move money between any two mock users.',
      icon: <ArrowRightLeft size={18} />,
    },
    funding: {
      title: 'Fund a Deal',
      description: 'Simulate an investor-to-entrepreneur funding release.',
      icon: <BadgeDollarSign size={18} />,
    },
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const parsedAmount = Number(amount);

    setSubmitting(true);

    try {
      if (mode === 'deposit') {
        deposit({
          userId: user.id,
          amount: parsedAmount,
          source: depositRail === 'stripe' ? `Stripe • ${source}` : `PayPal • ${source}`,
          note,
        });
      }

      if (mode === 'withdraw') {
        withdraw({ userId: user.id, amount: parsedAmount, destination, note });
      }

      if (mode === 'transfer') {
        transfer({ senderId, receiverId, amount: parsedAmount, note });
      }

      if (mode === 'funding') {
        const fundingNote =
          note || `${fundingRound} • ${dealName} • stage: ${dealStage.replace('-', ' ')}`;
        transfer({ senderId, receiverId, amount: parsedAmount, note: fundingNote, type: 'funding' });

        if (dealStage === 'term-sheet') {
          setDealStage('escrow');
        } else if (dealStage === 'escrow') {
          setDealStage('released');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const getParticipantLabel = (participant: any): string =>
    participant.role === 'entrepreneur' && 'startupName' in participant ? (participant.startupName as string) : (participant.name as string);

  const userTransactions = transactionsForUser(user.id);
  const visibleTransactions = userTransactions.slice(0, 8);
  const userActivityCount = userTransactions.length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white p-6 shadow-2xl overflow-hidden relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(59,130,246,0.35),_transparent_35%),radial-gradient(circle_at_bottom_left,_rgba(96,165,250,0.28),_transparent_32%)]" />
        <div className="relative grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm text-blue-100">
              <ShieldCheck size={16} />
              Mock payment rails only
            </div>
            <div>
              <h1 className="text-3xl font-bold">Payment Center</h1>
              <p className="mt-2 max-w-2xl text-slate-200">
                Manage wallet actions, move funds, and simulate investor-to-entrepreneur deal funding in a Stripe/PayPal-inspired interface.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {(['deposit', 'withdraw', 'transfer', 'funding'] as ActionMode[]).map(action => (
                <button
                  key={action}
                  type="button"
                  onClick={() => setMode(action)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors ${mode === action ? 'bg-white text-slate-900' : 'bg-white/10 text-white hover:bg-white/20'}`}
                >
                  {actionCopy[action].icon}
                  {actionCopy[action].title}
                </button>
              ))}
            </div>
          </div>

          <Card className="!bg-white/10 !border !border-white/15 backdrop-blur-sm !text-white !shadow-none">
            <CardBody className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Wallet balance</p>
                  <h2 data-tour="payments-wallet-balance" className="mt-1 text-3xl font-semibold">{formatCurrency(currentBalance)}</h2>
                </div>
                <div className="rounded-2xl bg-white/15 p-3">
                  <Wallet size={24} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-white/10 p-3">
                  <p className="text-slate-300">Active user</p>
                  <p className="font-medium">{user.name}</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-3">
                  <p className="text-slate-300">Activity</p>
                  <p className="font-medium">{userActivityCount} transactions</p>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-medium text-gray-900">{actionCopy[mode].title}</h2>
                <p className="text-sm text-gray-500">{actionCopy[mode].description}</p>
              </div>
              <Badge variant="primary">Simulation only</Badge>
            </CardHeader>
            <CardBody>
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Amount"
                    type="number"
                    min="1"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    placeholder="25000"
                    className="text-gray-800"
                    fullWidth
                  />

                  {mode === 'deposit' && (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="block text-sm font-medium text-gray-700">Checkout rail</label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setDepositRail('stripe')}
                            className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                              depositRail === 'stripe'
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                                : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            Stripe
                          </button>
                          <button
                            type="button"
                            onClick={() => setDepositRail('paypal')}
                            className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                              depositRail === 'paypal'
                                ? 'border-sky-500 bg-sky-50 text-sky-700'
                                : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            PayPal
                          </button>
                        </div>
                      </div>

                      <Input
                        label="Funding source"
                        value={source}
                        onChange={(event) => setSource(event.target.value)}
                        placeholder={depositRail === 'stripe' ? 'Stripe Treasury' : 'PayPal Balance'}
                        fullWidth
                        className="text-gray-800"
                      />
                    </div>
                  )}

                  {mode === 'withdraw' && (
                    <Input
                      label="Destination"
                      value={destination}
                      onChange={(event) => setDestination(event.target.value)}
                      placeholder="Business Bank Account"
                      fullWidth
                      className="text-gray-400"
                    />
                  )}

                  {mode === 'transfer' && (
                    <div className="space-y-1">
                      <label className="block text-sm font-medium text-gray-700">Sender</label>
                      <select
                        value={senderId}
                        onChange={(event) => setSenderId(event.target.value)}
                        className="block w-full rounded-md text-gray-500 border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                      >
                        {transferOptions.map(participant => (
                          <option key={participant.id} value={participant.id}>
                            {participant.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {mode === 'transfer' && (
                    <div className="space-y-1">
                      <label className="block text-sm font-medium text-gray-700">Receiver</label>
                      <select
                        value={receiverId}
                        onChange={(event) => setReceiverId(event.target.value)}
                        className="block w-full rounded-md text-gray-500 border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                      >
                        {transferOptions.map(participant => (
                          <option key={participant.id} value={participant.id}>
                            {participant.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {mode === 'funding' && (
                    <>
                      <div className="space-y-1">
                        <label className="block text-sm font-medium text-gray-700">Investor</label>
                        <select
                          value={senderId}
                          onChange={(event) => setSenderId(event.target.value)}
                          className="block w-full rounded-md text-gray-500 border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                        >
                          {investorOptions.map(participant => (
                            <option key={participant.id} value={participant.id}>
                              {participant.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-sm font-medium text-gray-700">Entrepreneur</label>
                        <select
                          value={receiverId}
                          onChange={(event) => setReceiverId(event.target.value)}
                          className="block w-full rounded-md text-gray-500 border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                        >
                          {entrepreneurOptions.map(participant => (
                            <option key={participant.id} value={participant.id}>
                              {getParticipantLabel(participant)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <Input
                        label="Deal name"
                        value={dealName}
                        onChange={(event) => setDealName(event.target.value)}
                        placeholder="Seed round commitment"
                        fullWidth
                        className="text-gray-500"
                      />

                      <div className="space-y-1">
                        <label className="block text-sm font-medium text-gray-700">Funding round</label>
                        <select
                          value={fundingRound}
                          onChange={(event) => setFundingRound(event.target.value as 'Pre-seed' | 'Seed' | 'Series A')}
                          className="block w-full rounded-md text-gray-500 border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm"
                        >
                          <option value="Pre-seed">Pre-seed</option>
                          <option value="Seed">Seed</option>
                          <option value="Series A">Series A</option>
                        </select>
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700">Funding stage</label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {[
                            { value: 'term-sheet', label: '1. Term Sheet' },
                            { value: 'escrow', label: '2. Escrow' },
                            { value: 'released', label: '3. Released' },
                          ].map(stage => (
                            <button
                              key={stage.value}
                              type="button"
                              onClick={() => setDealStage(stage.value as 'term-sheet' | 'escrow' | 'released')}
                              className={`rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                                dealStage === stage.value
                                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                                  : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                              }`}
                            >
                              {stage.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {mode === 'funding' && (
                  <div className="rounded-2xl border border-sky-100 bg-sky-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">Funding flow preview</p>
                    <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="rounded-xl bg-white p-3 shadow-sm">
                        <p className="text-xs text-gray-500">Investor</p>
                        <p className="font-medium text-gray-900">
                          {allParticipants.find(participant => participant.id === senderId)?.name || 'Select investor'}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white p-3 shadow-sm">
                        <p className="text-xs text-gray-500">Deal</p>
                        <p className="font-medium text-gray-900">{dealName || 'Funding deal'}</p>
                        <p className="text-xs text-gray-500 mt-1">{fundingRound} • {dealStage.replace('-', ' ')}</p>
                      </div>
                      <div className="rounded-xl bg-white p-3 shadow-sm">
                        <p className="text-xs text-gray-500">Entrepreneur</p>
                        <p className="font-medium text-gray-900">
                          {allParticipants.find(participant => participant.id === receiverId)?.name || 'Select entrepreneur'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <Input
                  label="Reference note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={mode === 'funding' ? 'Invested in pre-seed round' : 'Optional transaction memo'}
                  fullWidth
                  className="text-gray-600"
                />

                <div className="flex flex-wrap gap-3">
                  <Button type="submit" isLoading={submitting} leftIcon={<CreditCard size={18} />}>
                    Execute mock {mode}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setNote('')}>
                    Clear note
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-medium text-gray-900">Transaction history</h2>
                <p className="text-sm text-gray-500">Amount, sender, receiver, and transaction status for your wallet activity.</p>
              </div>
              <Badge variant="secondary">{userTransactions.length} entries</Badge>
            </CardHeader>
            <CardBody>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Sender</th>
                      <th className="px-4 py-3">Receiver</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {visibleTransactions.map(transaction => (
                      <tr key={transaction.id} className="hover:bg-gray-50/80">
                        <td className="px-4 py-4 font-medium text-gray-900">{formatCurrency(transaction.amount)}</td>
                        <td className="px-4 py-4 text-gray-700">{transaction.senderName}</td>
                        <td className="px-4 py-4 text-gray-700">{transaction.receiverName}</td>
                        <td className="px-4 py-4">
                          <Badge
                            variant={transaction.status === 'completed' ? 'success' : transaction.status === 'failed' ? 'error' : 'warning'}
                          >
                            {transaction.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-gray-700 capitalize">{transaction.type}</td>
                        <td className="px-4 py-4 text-sm text-gray-500">{format(parseISO(transaction.createdAt), 'MMM d, p')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="!border !border-blue-100 !bg-blue-50/70">
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">Stripe-style checkout</h2>
            </CardHeader>
            <CardBody className="space-y-3">
              <div className="rounded-2xl bg-gradient-to-br from-slate-950 to-blue-900 p-4 text-white shadow-lg">
                <p className="text-xs uppercase tracking-[0.24em] text-blue-200">Secure deposit rail</p>
                <p className="mt-6 text-2xl font-semibold">{formatCurrency(currentBalance)}</p>
                <p className="mt-1 text-sm text-blue-100">Available across simulated wallets and deal funding flows.</p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-white p-3 shadow-sm">
                  <p className="text-gray-500">Deposits</p>
                  <p className="font-semibold text-gray-900">Instant</p>
                </div>
                <div className="rounded-2xl bg-white p-3 shadow-sm">
                  <p className="text-gray-500">Withdrawals</p>
                  <p className="font-semibold text-gray-900">Mock payout</p>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card className="!border !border-sky-100 !bg-sky-50/70">
            <CardHeader>
              <h2 className="text-lg font-medium text-gray-900">PayPal-style transfer</h2>
            </CardHeader>
            <CardBody className="space-y-3">
              <div className="rounded-2xl bg-white p-4 shadow-sm">
                <p className="text-sm text-gray-500">Funding flow</p>
                <p className="mt-1 text-lg font-semibold text-gray-900">Investor → Entrepreneur</p>
                <p className="mt-2 text-sm text-gray-600">
                  Use the funding mode to simulate investment release, deal by deal.
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-2xl bg-white p-3 shadow-sm">
                <Landmark size={18} className="text-sky-600" />
                <p className="text-sm text-gray-700">All transfers are recorded locally and persisted in browser storage.</p>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};