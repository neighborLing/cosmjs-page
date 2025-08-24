'use client';

import { useState, useEffect } from 'react';
import { StargateClient } from '@cosmjs/stargate';
import { Tendermint37Client } from '@cosmjs/tendermint-rpc';
import { getStargateClient, getTendermintClient, cosmosConfig } from '@/lib/cosmos';
import { Account } from '@/types/cosmos';
import { Pickaxe, Activity, Users, TrendingUp, RefreshCw } from 'lucide-react';

interface ValidatorInfo {
  address: string;
  moniker: string;
  votingPower: string;
  commission: string;
  jailed: boolean;
}

interface MiningStats {
  totalValidators: number;
  activeValidators: number;
  totalStaked: string;
  networkHashRate: string;
  averageBlockTime: string;
}

export default function MiningView() {
  const [client, setClient] = useState<StargateClient | null>(null);
  const [tmClient, setTmClient] = useState<Tendermint37Client | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [validators, setValidators] = useState<ValidatorInfo[]>([]);
  const [miningStats, setMiningStats] = useState<MiningStats>({
    totalValidators: 0,
    activeValidators: 0,
    totalStaked: '0',
    networkHashRate: '0',
    averageBlockTime: '6.0',
  });
  const [loading, setLoading] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [stakeAmount, setStakeAmount] = useState<string>('');
  const [connected, setConnected] = useState(false);
  interface RecentBlock {
    height: number;
    hash: string;
    time: string;
    proposer: string;
    txCount: number;
  }
  const [recentBlocks, setRecentBlocks] = useState<RecentBlock[]>([]);

  useEffect(() => {
    initClients();
    loadStoredAccounts();
  }, []);

  useEffect(() => {
    if (connected) {
      fetchValidators();
      fetchMiningStats();
      const interval = setInterval(() => {
        fetchMiningStats();
        fetchRecentBlocks();
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [connected]);

  const initClients = async () => {
    try {
      setLoading(true);
      const stargateClient = await getStargateClient();
      const tendermintClient = await getTendermintClient();
      
      setClient(stargateClient);
      setTmClient(tendermintClient);
      setConnected(true);
    } catch (error) {
      console.error('Failed to connect to blockchain:', error);
      setConnected(false);
    } finally {
      setLoading(false);
    }
  };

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

  const fetchValidators = async () => {
    if (!client) return;

    try {
      // 模拟验证者信息，因为实际的验证者查询需要特定的模块
      const mockValidators: ValidatorInfo[] = [
        {
          address: 'cosmosvaloper1abcdef...',
          moniker: 'Validator 1',
          votingPower: '1000000',
          commission: '5%',
          jailed: false,
        },
        {
          address: 'cosmosvaloper1ghijkl...',
          moniker: 'Validator 2', 
          votingPower: '800000',
          commission: '8%',
          jailed: false,
        },
        {
          address: 'cosmosvaloper1mnopqr...',
          moniker: 'Validator 3',
          votingPower: '600000',
          commission: '10%',
          jailed: true,
        },
      ];
      
      setValidators(mockValidators);
    } catch (error) {
      console.error('Failed to fetch validators:', error);
    }
  };

  const fetchMiningStats = async () => {
    if (!client || !tmClient) return;

    try {
      // Update mining stats based on current network state
      await client.getHeight();
      await tmClient.status();
      
      setMiningStats({
        totalValidators: validators.length,
        activeValidators: validators.filter(v => !v.jailed).length,
        totalStaked: '5000000',
        networkHashRate: '1.2 TH/s',
        averageBlockTime: '6.5',
      });
    } catch (error) {
      console.error('Failed to fetch mining stats:', error);
    }
  };

  const fetchRecentBlocks = async () => {
    if (!tmClient) return;

    try {
      const currentHeight = await client?.getHeight() || 0;
      const blocks = [];
      
      for (let i = 0; i < 5; i++) {
        const blockHeight = currentHeight - i;
        if (blockHeight > 0) {
          try {
            const block = await tmClient.block(blockHeight);
            blocks.push({
              height: blockHeight,
              hash: block.blockId.hash.toString(),
              time: block.block.header.time.toISOString(),
              proposer: block.block.header.proposerAddress.toString(),
              txCount: block.block.txs?.length || 0,
            });
          } catch (error) {
            console.error(`Failed to fetch block ${blockHeight}:`, error);
          }
        }
      }
      
      setRecentBlocks(blocks);
    } catch (error) {
      console.error('Failed to fetch recent blocks:', error);
    }
  };

  const delegateTokens = async () => {
    if (!selectedAccount || !stakeAmount) {
      alert('请选择账户并输入质押数量');
      return;
    }

    alert('质押功能需要在实际的验证者网络中才能使用。这是一个演示界面。');
  };

  const formatBalance = (balance: string) => {
    return (parseFloat(balance) / Math.pow(10, cosmosConfig.decimals)).toFixed(6);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Pickaxe className="w-6 h-6" />
          <h2 className="text-2xl font-bold">挖矿与质押</h2>
        </div>
        <button
          onClick={() => {
            fetchValidators();
            fetchMiningStats();
            fetchRecentBlocks();
          }}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          刷新数据
        </button>
      </div>

      {!connected ? (
        <div className="text-center py-8">
          <Pickaxe className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-500">连接到区块链网络中...</p>
        </div>
      ) : (
        <>
          {/* 挖矿统计 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 mb-2">
                <Users className="w-5 h-5" />
                <span className="font-semibold">验证者总数</span>
              </div>
              <p className="text-2xl font-bold">{miningStats.totalValidators}</p>
            </div>

            <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <div className="flex items-center gap-2 text-green-700 dark:text-green-300 mb-2">
                <Activity className="w-5 h-5" />
                <span className="font-semibold">活跃验证者</span>
              </div>
              <p className="text-2xl font-bold">{miningStats.activeValidators}</p>
            </div>

            <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <div className="flex items-center gap-2 text-purple-700 dark:text-purple-300 mb-2">
                <TrendingUp className="w-5 h-5" />
                <span className="font-semibold">总质押</span>
              </div>
              <p className="text-2xl font-bold">
                {formatBalance(miningStats.totalStaked)} {cosmosConfig.denom.toUpperCase()}
              </p>
            </div>

            <div className="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
              <div className="flex items-center gap-2 text-orange-700 dark:text-orange-300 mb-2">
                <Pickaxe className="w-5 h-5" />
                <span className="font-semibold">平均出块时间</span>
              </div>
              <p className="text-2xl font-bold">{miningStats.averageBlockTime}s</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 质押操作 */}
            <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-lg">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                代币质押
              </h3>
              
              {accounts.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  请先创建账户
                </div>
              ) : (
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
                          账户 {index + 1} - 余额: {formatBalance(account.balance)} {cosmosConfig.denom.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      质押数量
                    </label>
                    <input
                      type="number"
                      value={stakeAmount}
                      onChange={(e) => setStakeAmount(e.target.value)}
                      placeholder={`输入质押 ${cosmosConfig.denom.toUpperCase()} 数量`}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
                    />
                  </div>

                  <button
                    onClick={delegateTokens}
                    disabled={!selectedAccount || !stakeAmount}
                    className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <TrendingUp className="w-4 h-4" />
                    质押代币
                  </button>

                  <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded text-sm text-yellow-800 dark:text-yellow-200">
                    <p><strong>注意:</strong> 这是演示界面。实际质押需要连接到有验证者的网络。</p>
                  </div>
                </div>
              )}
            </div>

            {/* 验证者列表 */}
            <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-lg">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Users className="w-5 h-5" />
                验证者列表
              </h3>
              
              <div className="space-y-3">
                {validators.map((validator, index) => (
                  <div key={index} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="font-medium">{validator.moniker}</div>
                        <div className="text-xs text-gray-500 font-mono">
                          {validator.address}
                        </div>
                      </div>
                      <div className={`px-2 py-1 rounded text-xs ${
                        validator.jailed 
                          ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                          : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                      }`}>
                        {validator.jailed ? '已监禁' : '活跃'}
                      </div>
                    </div>
                    <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                      <span>投票权重: {parseInt(validator.votingPower).toLocaleString()}</span>
                      <span>佣金: {validator.commission}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 最近出块 */}
          <div className="p-6 border border-gray-200 dark:border-gray-700 rounded-lg">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5" />
              最近出块
            </h3>
            
            {recentBlocks.length === 0 ? (
              <div className="text-center py-4 text-gray-500">
                正在加载出块信息...
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-gray-300 dark:border-gray-600 text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800">
                      <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-left">高度</th>
                      <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-left">时间</th>
                      <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-left">提议者</th>
                      <th className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-left">交易数</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentBlocks.map((block) => (
                      <tr key={block.height} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                        <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 font-mono">
                          {block.height}
                        </td>
                        <td className="border border-gray-300 dark:border-gray-600 px-3 py-2">
                          {new Date(block.time).toLocaleTimeString('zh-CN')}
                        </td>
                        <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 font-mono text-xs">
                          {block.proposer.slice(0, 16)}...
                        </td>
                        <td className="border border-gray-300 dark:border-gray-600 px-3 py-2 text-center">
                          {block.txCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}