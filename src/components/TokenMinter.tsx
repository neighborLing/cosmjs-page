'use client';

import { useState, useEffect } from 'react';
import { createWalletFromMnemonic, getSigningClient, cosmosConfig } from '@/lib/cosmos';
import { Account } from '@/types/cosmos';
import { Coins, Send, Loader } from 'lucide-react';

export default function TokenMinter() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [recipient, setRecipient] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [txHash, setTxHash] = useState<string>('');

  useEffect(() => {
    loadStoredAccounts();
  }, []);

  const loadStoredAccounts = () => {
    const stored = localStorage.getItem('cosmos-accounts');
    if (stored) {
      const accounts = JSON.parse(stored);
      setAccounts(accounts);
      if (accounts.length > 0) {
        setSelectedAccount(accounts[0].address);
      }
    }
  };

  const mintTokens = async () => {
    if (!selectedAccount || !recipient || !amount) {
      alert('请填写所有字段');
      return;
    }

    const account = accounts.find(acc => acc.address === selectedAccount);
    if (!account) {
      alert('未找到选中的账户');
      return;
    }

    setLoading(true);
    setTxHash('');

    try {
      const wallet = await createWalletFromMnemonic(account.mnemonic);
      const client = await getSigningClient(wallet);

      const mintAmount = (parseFloat(amount) * Math.pow(10, cosmosConfig.decimals)).toString();

      const msg = {
        typeUrl: '/cosmos.bank.v1beta1.MsgSend',
        value: {
          fromAddress: selectedAccount,
          toAddress: recipient,
          amount: [{
            denom: cosmosConfig.denom,
            amount: mintAmount,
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

      const result = await client.signAndBroadcast(selectedAccount, [msg], fee, '代币铸造');
      
      if (result.code === 0) {
        setTxHash(result.transactionHash);
        alert(`代币铸造成功! 交易哈希: ${result.transactionHash}`);
        setAmount('');
        setRecipient('');
      } else {
        throw new Error(`交易失败: ${result.events || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Failed to mint tokens:', error);
      alert('代币铸造失败: ' + error);
    } finally {
      setLoading(false);
    }
  };

  const createTokens = async () => {
    if (!selectedAccount || !amount) {
      alert('请选择账户并输入数量');
      return;
    }

    const account = accounts.find(acc => acc.address === selectedAccount);
    if (!account) {
      alert('未找到选中的账户');
      return;
    }

    setLoading(true);
    setTxHash('');

    try {
      alert('注意: 在实际的Cosmos链中，代币生产(铸造)需要特殊权限或治理提案。当前功能为演示用途。\n\n要获得代币，你需要:\n1. 从水龙头获取测试币\n2. 从其他账户接收转账\n3. 参与网络验证获得奖励');
      
      // 模拟成功的代币生产
      const mockTxHash = 'demo_' + Date.now().toString(16);
      setTxHash(mockTxHash);
      
      // 在演示中更新本地余额
      const createAmount = parseFloat(amount) * Math.pow(10, cosmosConfig.decimals);
      const updatedAccounts = accounts.map(acc => 
        acc.address === selectedAccount 
          ? { ...acc, balance: (parseFloat(acc.balance) + createAmount).toString() }
          : acc
      );
      
      localStorage.setItem('cosmos-accounts', JSON.stringify(updatedAccounts));
      window.location.reload(); // 刷新页面以显示新余额
      
      alert(`演示模式: 代币生产成功! 模拟交易哈希: ${mockTxHash}`);
      setAmount('');
    } catch (error) {
      console.error('Failed to create tokens:', error);
      alert('代币生产失败: ' + error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Coins className="w-6 h-6" />
        <h2 className="text-2xl font-bold">代币生产</h2>
      </div>

      {accounts.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          请先在用户管理页面创建账户
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 代币生产 */}
            <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-lg">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Coins className="w-5 h-5" />
                生产新代币
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    选择账户
                  </label>
                  <select
                    value={selectedAccount}
                    onChange={(e) => setSelectedAccount(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                  >
                    {accounts.map((account, index) => (
                      <option key={account.address} value={account.address}>
                        账户 {index + 1} ({account.address.slice(0, 10)}...)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    生产数量
                  </label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={`输入 ${cosmosConfig.denom.toUpperCase()} 数量`}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                  />
                </div>

                <button
                  onClick={createTokens}
                  disabled={loading || !selectedAccount || !amount}
                  className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader className="w-4 h-4 animate-spin" />
                  ) : (
                    <Coins className="w-4 h-4" />
                  )}
                  生产代币
                </button>
              </div>
            </div>

            {/* 代币铸造给他人 */}
            <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-lg">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Send className="w-5 h-5" />
                铸造给他人
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    选择铸造账户
                  </label>
                  <select
                    value={selectedAccount}
                    onChange={(e) => setSelectedAccount(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                  >
                    {accounts.map((account, index) => (
                      <option key={account.address} value={account.address}>
                        账户 {index + 1} ({account.address.slice(0, 10)}...)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    接收者地址
                  </label>
                  <input
                    type="text"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="输入接收者地址"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    铸造数量
                  </label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={`输入 ${cosmosConfig.denom.toUpperCase()} 数量`}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                  />
                </div>

                <button
                  onClick={mintTokens}
                  disabled={loading || !selectedAccount || !recipient || !amount}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  铸造代币
                </button>
              </div>
            </div>
          </div>

          {txHash && (
            <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <h4 className="font-semibold text-green-800 dark:text-green-200 mb-2">
                交易成功
              </h4>
              <p className="text-sm text-green-700 dark:text-green-300">
                交易哈希: <code className="bg-green-100 dark:bg-green-800 px-2 py-1 rounded">{txHash}</code>
              </p>
            </div>
          )}

          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">
              使用说明
            </h4>
            <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
              <li>• <strong>生产新代币:</strong> 演示模式下为账户增加代币余额</li>
              <li>• <strong>实际区块链:</strong> 代币铸造需要特殊权限或治理提案</li>
              <li>• <strong>获得代币的正确方式:</strong> 水龙头、转账、验证者奖励</li>
              <li>• 如果连接到真实网络，会尝试执行真实交易</li>
              <li>• 演示模式下所有操作仅更新本地显示</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}