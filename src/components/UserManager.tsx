'use client';

import { useState, useEffect } from 'react';
import { StargateClient } from '@cosmjs/stargate';
import { createWalletFromMnemonic, generateMnemonic, getStargateClient, cosmosConfig } from '@/lib/cosmos';
import { Account } from '@/types/cosmos';
import { User, Plus, Copy, RefreshCw } from 'lucide-react';

export default function UserManager() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(false);
  const [newAccountMnemonic, setNewAccountMnemonic] = useState('');
  const [client, setClient] = useState<StargateClient | null>(null);

  useEffect(() => {
    initClient();
    loadStoredAccounts();
  }, []);

  const initClient = async () => {
    try {
      const stargateClient = await getStargateClient();
      setClient(stargateClient);
    } catch (error) {
      console.error('Failed to connect to blockchain:', error);
    }
  };

  const loadStoredAccounts = () => {
    const stored = localStorage.getItem('cosmos-accounts');
    if (stored) {
      setAccounts(JSON.parse(stored));
    }
  };

  const saveAccountsToStorage = (updatedAccounts: Account[]) => {
    localStorage.setItem('cosmos-accounts', JSON.stringify(updatedAccounts));
    setAccounts(updatedAccounts);
  };

  const createNewAccount = async () => {
    setLoading(true);
    try {
      const mnemonic = generateMnemonic();
      const wallet = await createWalletFromMnemonic(mnemonic);
      const [account] = await wallet.getAccounts();
      
      let balance = '0';
      if (client) {
        try {
          const balanceResult = await client.getBalance(account.address, cosmosConfig.denom);
          balance = balanceResult.amount;
        } catch {
          console.log('Account not found on chain, balance is 0');
        }
      }

      const newAccount: Account = {
        address: account.address,
        mnemonic,
        balance,
      };

      const updatedAccounts = [...accounts, newAccount];
      saveAccountsToStorage(updatedAccounts);
      setNewAccountMnemonic(mnemonic);
    } catch (error) {
      console.error('Failed to create account:', error);
      alert('创建账户失败: ' + error);
    } finally {
      setLoading(false);
    }
  };

  const importAccount = async () => {
    const mnemonic = prompt('请输入助记词:');
    if (!mnemonic) return;

    setLoading(true);
    try {
      const wallet = await createWalletFromMnemonic(mnemonic);
      const [account] = await wallet.getAccounts();
      
      if (accounts.find(acc => acc.address === account.address)) {
        alert('账户已存在');
        setLoading(false);
        return;
      }

      let balance = '0';
      if (client) {
        try {
          const balanceResult = await client.getBalance(account.address, cosmosConfig.denom);
          balance = balanceResult.amount;
        } catch {
          console.log('Account not found on chain, balance is 0');
        }
      }

      const importedAccount: Account = {
        address: account.address,
        mnemonic,
        balance,
      };

      const updatedAccounts = [...accounts, importedAccount];
      saveAccountsToStorage(updatedAccounts);
    } catch (error) {
      console.error('Failed to import account:', error);
      alert('导入账户失败: ' + error);
    } finally {
      setLoading(false);
    }
  };

  const refreshBalance = async (account: Account) => {
    if (!client) return;
    
    try {
      const balanceResult = await client.getBalance(account.address, cosmosConfig.denom);
      const updatedAccounts = accounts.map(acc =>
        acc.address === account.address
          ? { ...acc, balance: balanceResult.amount }
          : acc
      );
      saveAccountsToStorage(updatedAccounts);
    } catch (error) {
      console.error('Failed to refresh balance:', error);
    }
  };

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    alert('已复制到剪贴板');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <User className="w-6 h-6" />
          用户管理
        </h2>
        <div className="space-x-2">
          <button
            onClick={createNewAccount}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            创建新账户
          </button>
          <button
            onClick={importAccount}
            disabled={loading}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            导入账户
          </button>
        </div>
      </div>

      {newAccountMnemonic && (
        <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <h3 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2">
            新账户助记词（请安全保存）:
          </h3>
          <div className="bg-white dark:bg-gray-800 p-3 rounded border font-mono text-sm">
            {newAccountMnemonic}
          </div>
          <button
            onClick={() => copyToClipboard(newAccountMnemonic)}
            className="mt-2 text-sm text-yellow-700 dark:text-yellow-300 hover:underline"
          >
            复制助记词
          </button>
        </div>
      )}

      <div className="grid gap-4">
        {accounts.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            暂无账户，请创建或导入账户
          </div>
        ) : (
          accounts.map((account, index) => (
            <div key={account.address} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-semibold">账户 {index + 1}</span>
                    <button
                      onClick={() => refreshBalance(account)}
                      className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">地址:</span>
                      <code className="text-sm bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                        {account.address}
                      </code>
                      <button
                        onClick={() => copyToClipboard(account.address)}
                        className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">余额:</span>
                      <span className="font-mono">
                        {(parseFloat(account.balance) / Math.pow(10, cosmosConfig.decimals)).toFixed(6)} {cosmosConfig.denom.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}