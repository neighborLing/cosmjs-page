'use client';

import { useState, useEffect } from 'react';
import { StargateClient } from '@cosmjs/stargate';
import { createWalletFromMnemonic, getSigningClient, getStargateClient, cosmosConfig } from '@/lib/cosmos';
import { Account, Transaction } from '@/types/cosmos';
import { ArrowRightLeft, Send, Loader, History, RefreshCw } from 'lucide-react';

export default function TokenTransfer() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [fromAccount, setFromAccount] = useState<string>('');
  const [toAddress, setToAddress] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [txHash, setTxHash] = useState<string>('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [client, setClient] = useState<StargateClient | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    loadStoredAccounts();
    initClient();
  }, []);

  const initClient = async () => {
    try {
      const stargateClient = await getStargateClient();
      setClient(stargateClient);
      await stargateClient.getHeight(); // 测试连接
      setIsConnected(true);
    } catch (error) {
      console.error('Failed to connect to blockchain:', error);
      setIsConnected(false);
    }
  };

  const loadStoredAccounts = () => {
    const stored = localStorage.getItem('cosmos-accounts');
    if (stored) {
      const accounts = JSON.parse(stored);
      setAccounts(accounts);
      if (accounts.length > 0) {
        setFromAccount(accounts[0].address);
      }
    }
  };

  const refreshAccountBalances = async () => {
    if (!client || accounts.length === 0) return;

    const updatedAccounts = await Promise.all(
      accounts.map(async (account) => {
        try {
          const balance = await client.getBalance(account.address, cosmosConfig.denom);
          return { ...account, balance: balance.amount };
        } catch (error) {
          console.error(`Failed to refresh balance for ${account.address}:`, error);
          return account;
        }
      })
    );

    setAccounts(updatedAccounts);
    localStorage.setItem('cosmos-accounts', JSON.stringify(updatedAccounts));
  };

  const transferTokens = async () => {
    if (!fromAccount || !toAddress || !amount) {
      alert('请填写所有字段');
      return;
    }

    const account = accounts.find(acc => acc.address === fromAccount);
    if (!account) {
      alert('未找到选中的账户');
      return;
    }

    const transferAmount = parseFloat(amount) * Math.pow(10, cosmosConfig.decimals);
    const accountBalance = parseFloat(account.balance);

    if (transferAmount > accountBalance) {
      alert('余额不足');
      return;
    }

    setLoading(true);
    setTxHash('');

    try {
      // 检查是否连接到实际的区块链网络并且账户存在
      let useRealChain = false;
      try {
        if (client) {
          await client.getHeight();
          // 检查发送账户是否在链上存在
          const balance = await client.getBalance(fromAccount, cosmosConfig.denom);
          if (parseFloat(balance.amount) >= transferAmount + 5000) { // 包括手续费
            useRealChain = true;
          }
        }
      } catch (e) {
        console.log('Using demo mode - account does not exist on chain or no connection');
      }

      if (useRealChain) {
        // 真实区块链交易
        const wallet = await createWalletFromMnemonic(account.mnemonic);
        const signingClient = await getSigningClient(wallet);

        const transferAmountString = transferAmount.toString();

        const msg = {
          typeUrl: '/cosmos.bank.v1beta1.MsgSend',
          value: {
            fromAddress: fromAccount,
            toAddress: toAddress,
            amount: [{
              denom: cosmosConfig.denom,
              amount: transferAmountString,
            }],
          },
        };

        const fee = {
          amount: [{
            denom: cosmosConfig.denom,
            amount: '5000',
          }],
          gas: '200000',
        };

        const result = await signingClient.signAndBroadcast(fromAccount, [msg], fee, '代币转账');
        
        if (result.code === 0) {
          setTxHash(result.transactionHash);
          alert(`转账成功! 交易哈希: ${result.transactionHash}`);
          
          const newTx: Transaction = {
            hash: result.transactionHash,
            height: result.height,
            timestamp: new Date().toISOString(),
            from: fromAccount,
            to: toAddress,
            amount: amount,
            fee: '0.005',
            status: 'success',
          };
          
          setTransactions(prev => [newTx, ...prev.slice(0, 9)]);
          
          setAmount('');
          setToAddress('');
          
          setTimeout(() => refreshAccountBalances(), 2000);
        } else {
          throw new Error(`交易失败: ${result.events || 'Unknown error'}`);
        }
      } else {
        // 演示模式
        const mockTxHash = 'demo_' + Date.now().toString(16);
        setTxHash(mockTxHash);
        
        // 更新本地余额
        const feeAmount = 5000; // 手续费
        const updatedAccounts = accounts.map(acc => {
          if (acc.address === fromAccount) {
            return { ...acc, balance: (parseFloat(acc.balance) - transferAmount - feeAmount).toString() };
          }
          if (acc.address === toAddress) {
            return { ...acc, balance: (parseFloat(acc.balance) + transferAmount).toString() };
          }
          return acc;
        });
        
        setAccounts(updatedAccounts);
        localStorage.setItem('cosmos-accounts', JSON.stringify(updatedAccounts));
        
        const newTx: Transaction = {
          hash: mockTxHash,
          height: Math.floor(Math.random() * 1000000),
          timestamp: new Date().toISOString(),
          from: fromAccount,
          to: toAddress,
          amount: amount,
          fee: '0.005',
          status: 'success',
        };
        
        setTransactions(prev => [newTx, ...prev.slice(0, 9)]);
        
        alert(`演示模式: 转账成功! 模拟交易哈希: ${mockTxHash}`);
        setAmount('');
        setToAddress('');
      }
    } catch (error) {
      console.error('Failed to transfer tokens:', error);
      alert('转账失败: ' + error);
    } finally {
      setLoading(false);
    }
  };

  const quickFillAddress = (address: string) => {
    setToAddress(address);
  };

  const formatBalance = (balance: string) => {
    return (parseFloat(balance) / Math.pow(10, cosmosConfig.decimals)).toFixed(6);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="w-6 h-6" />
          <h2 className="text-2xl font-bold">代币转账</h2>
        </div>
        <div className="flex items-center gap-4">
          <div className={`px-3 py-1 rounded-full text-sm ${
            isConnected 
              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
              : 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400'
          }`}>
            {isConnected ? '真实模式' : '演示模式'}
          </div>
          <button
            onClick={refreshAccountBalances}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            刷新余额
          </button>
        </div>
      </div>

      {accounts.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          请先在用户管理页面创建账户
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 转账表单 */}
          <div className="space-y-6">
            <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-lg">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Send className="w-5 h-5" />
                发送代币
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    从账户
                  </label>
                  <select
                    value={fromAccount}
                    onChange={(e) => setFromAccount(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                  >
                    {accounts.map((account, index) => (
                      <option key={account.address} value={account.address}>
                        账户 {index + 1} - 余额: {formatBalance(account.balance)} {cosmosConfig.denom.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    接收地址
                  </label>
                  <input
                    type="text"
                    value={toAddress}
                    onChange={(e) => setToAddress(e.target.value)}
                    placeholder="输入接收者地址"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                  />
                  <div className="mt-2 text-xs text-gray-500">
                    快速选择: {' '}
                    {accounts.map((account, index) => (
                      account.address !== fromAccount && (
                        <button
                          key={account.address}
                          onClick={() => quickFillAddress(account.address)}
                          className="text-blue-600 hover:underline mr-2"
                        >
                          账户{index + 1}
                        </button>
                      )
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    转账数量
                  </label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={`输入 ${cosmosConfig.denom.toUpperCase()} 数量`}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                  />
                  <div className="mt-1 text-xs text-gray-500">
                    手续费: ~0.005 {cosmosConfig.denom.toUpperCase()}
                  </div>
                </div>

                <button
                  onClick={transferTokens}
                  disabled={loading || !fromAccount || !toAddress || !amount}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  发送转账
                </button>
              </div>
            </div>

            {txHash && (
              <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <h4 className="font-semibold text-green-800 dark:text-green-200 mb-2">
                  转账成功
                </h4>
                <p className="text-sm text-green-700 dark:text-green-300 break-all">
                  交易哈希: <code className="bg-green-100 dark:bg-green-800 px-2 py-1 rounded">{txHash}</code>
                </p>
              </div>
            )}
          </div>

          {/* 账户概览和交易历史 */}
          <div className="space-y-6">
            {/* 账户余额 */}
            <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-lg">
              <h3 className="text-lg font-semibold mb-4">账户余额</h3>
              <div className="space-y-2">
                {accounts.map((account, index) => (
                  <div key={account.address} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
                    <span className="text-sm">账户 {index + 1}</span>
                    <span className="font-mono text-sm">
                      {formatBalance(account.balance)} {cosmosConfig.denom.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 交易历史 */}
            <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-lg">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <History className="w-5 h-5" />
                最近交易
              </h3>
              
              {transactions.length === 0 ? (
                <div className="text-center py-4 text-gray-500 text-sm">
                  暂无交易记录
                </div>
              ) : (
                <div className="space-y-2">
                  {transactions.map((tx, index) => (
                    <div key={index} className="p-3 bg-gray-50 dark:bg-gray-800 rounded text-sm">
                      <div className="flex justify-between items-center mb-1">
                        <span className={`px-2 py-1 rounded text-xs ${
                          tx.status === 'success' 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {tx.status === 'success' ? '成功' : '失败'}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(tx.timestamp).toLocaleString('zh-CN')}
                        </span>
                      </div>
                      <div className="text-xs text-gray-600 dark:text-gray-400">
                        <div>数量: {tx.amount} {cosmosConfig.denom.toUpperCase()}</div>
                        <div>哈希: {tx.hash.slice(0, 16)}...</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
        <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
          使用说明
        </h4>
        <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
          <li>• 选择发送账户和接收地址，输入转账数量</li>
          <li>• 系统会自动检查余额是否充足</li>
          <li>• <strong>连接真实区块链:</strong> 执行真实交易，需要链上余额</li>
          <li>• <strong>演示模式:</strong> 模拟转账，仅更新本地余额显示</li>
          <li>• 每笔交易需要支付少量手续费(约0.005 {cosmosConfig.denom.toUpperCase()})</li>
        </ul>
      </div>
    </div>
  );
}