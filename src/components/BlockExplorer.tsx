'use client';

import { useState, useEffect } from 'react';
import { StargateClient } from '@cosmjs/stargate';
import { Tendermint37Client } from '@cosmjs/tendermint-rpc';
import { getStargateClient, getTendermintClient } from '@/lib/cosmos';
import { Block } from '@/types/cosmos';
import { Search, RefreshCw, Clock, Hash, Users } from 'lucide-react';

export default function BlockExplorer() {
  const [client, setClient] = useState<StargateClient | null>(null);
  const [tmClient, setTmClient] = useState<Tendermint37Client | null>(null);
  const [currentHeight, setCurrentHeight] = useState<number>(0);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchHeight, setSearchHeight] = useState('');
  const [chainId, setChainId] = useState('');
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    initClients();
    const interval = setInterval(() => {
      if (connected) {
        fetchLatestBlocks();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [connected]);

  const initClients = async () => {
    try {
      setLoading(true);
      const stargateClient = await getStargateClient();
      const tendermintClient = await getTendermintClient();
      
      setClient(stargateClient);
      setTmClient(tendermintClient);
      
      const chainInfo = await stargateClient.getChainId();
      setChainId(chainInfo);
      setConnected(true);
      
      await fetchLatestBlocks();
    } catch (error) {
      console.error('Failed to connect to blockchain:', error);
      setConnected(false);
    } finally {
      setLoading(false);
    }
  };

  const fetchLatestBlocks = async () => {
    if (!client || !tmClient) return;

    try {
      const height = await client.getHeight();
      setCurrentHeight(height);

      const latestBlocks: Block[] = [];
      const blockCount = Math.min(10, height);

      for (let i = 0; i < blockCount; i++) {
        const blockHeight = height - i;
        if (blockHeight > 0) {
          try {
            const block = await tmClient.block(blockHeight);
            const blockInfo: Block = {
              height: blockHeight,
              hash: block.blockId.hash.toString(),
              time: block.block.header.time.toISOString(),
              txCount: block.block.txs?.length || 0,
              proposer: block.block.header.proposerAddress.toString(),
            };
            latestBlocks.push(blockInfo);
          } catch (blockError) {
            console.error(`Failed to fetch block ${blockHeight}:`, blockError);
          }
        }
      }

      setBlocks(latestBlocks);
    } catch (error) {
      console.error('Failed to fetch latest blocks:', error);
    }
  };

  const searchBlock = async () => {
    if (!client || !tmClient || !searchHeight) return;

    setLoading(true);
    try {
      const height = parseInt(searchHeight);
      const block = await tmClient.block(height);
      
      const blockInfo: Block = {
        height,
        hash: block.blockId.hash.toString(),
        time: block.block.header.time.toISOString(),
        txCount: block.block.txs?.length || 0,
        proposer: block.block.header.proposerAddress.toString(),
      };

      setBlocks([blockInfo]);
    } catch (error) {
      console.error('Failed to search block:', error);
      alert('搜索区块失败: ' + error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleString('zh-CN');
  };

  const truncateHash = (hash: string, length = 16) => {
    if (hash.length <= length) return hash;
    return `${hash.slice(0, length/2)}...${hash.slice(-length/2)}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Search className="w-6 h-6" />
          区块链浏览器
        </h2>
        <button
          onClick={fetchLatestBlocks}
          disabled={loading || !connected}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          刷新
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <div className="flex items-center gap-2 text-blue-700 dark:text-blue-300 mb-2">
            <Hash className="w-5 h-5" />
            <span className="font-semibold">链ID</span>
          </div>
          <p className="text-lg font-mono">{chainId || '未连接'}</p>
        </div>

        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
          <div className="flex items-center gap-2 text-green-700 dark:text-green-300 mb-2">
            <Clock className="w-5 h-5" />
            <span className="font-semibold">当前高度</span>
          </div>
          <p className="text-lg font-mono">{currentHeight.toLocaleString()}</p>
        </div>

        <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
          <div className="flex items-center gap-2 text-purple-700 dark:text-purple-300 mb-2">
            <Users className="w-5 h-5" />
            <span className="font-semibold">连接状态</span>
          </div>
          <p className="text-lg font-semibold">
            {connected ? (
              <span className="text-green-600">已连接</span>
            ) : (
              <span className="text-red-600">未连接</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex gap-2">
        <input
          type="number"
          placeholder="输入区块高度搜索"
          value={searchHeight}
          onChange={(e) => setSearchHeight(e.target.value)}
          className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800"
        />
        <button
          onClick={searchBlock}
          disabled={loading || !connected || !searchHeight}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
        >
          搜索
        </button>
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-semibold">最新区块</h3>
        {loading && blocks.length === 0 ? (
          <div className="text-center py-8">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
            <p>正在加载区块信息...</p>
          </div>
        ) : blocks.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {connected ? '暂无区块信息' : '请先连接到区块链网络'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-300 dark:border-gray-600">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800">
                  <th className="border border-gray-300 dark:border-gray-600 px-4 py-2 text-left">高度</th>
                  <th className="border border-gray-300 dark:border-gray-600 px-4 py-2 text-left">区块哈希</th>
                  <th className="border border-gray-300 dark:border-gray-600 px-4 py-2 text-left">时间</th>
                  <th className="border border-gray-300 dark:border-gray-600 px-4 py-2 text-left">交易数</th>
                  <th className="border border-gray-300 dark:border-gray-600 px-4 py-2 text-left">提议者</th>
                </tr>
              </thead>
              <tbody>
                {blocks.map((block) => (
                  <tr key={block.height} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                    <td className="border border-gray-300 dark:border-gray-600 px-4 py-2 font-mono">
                      {block.height.toLocaleString()}
                    </td>
                    <td className="border border-gray-300 dark:border-gray-600 px-4 py-2 font-mono text-sm">
                      {truncateHash(block.hash)}
                    </td>
                    <td className="border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm">
                      {formatTime(block.time)}
                    </td>
                    <td className="border border-gray-300 dark:border-gray-600 px-4 py-2 text-center">
                      {block.txCount}
                    </td>
                    <td className="border border-gray-300 dark:border-gray-600 px-4 py-2 font-mono text-sm">
                      {truncateHash(block.proposer, 12)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}