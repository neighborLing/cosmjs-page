'use client';

import { useState } from 'react';
import TokenMinter from '@/components/TokenMinter';
import UserManager from '@/components/UserManager';
import TokenTransfer from '@/components/TokenTransfer';
import MiningView from '@/components/MiningView';
import BlockExplorer from '@/components/BlockExplorer';

export default function Home() {
  type TabId = 'mint' | 'user' | 'transfer' | 'mining' | 'explorer';
  const [activeTab, setActiveTab] = useState<TabId>('explorer');

  const tabs = [
    { id: 'explorer' as TabId, label: '区块浏览器', component: <BlockExplorer /> },
    { id: 'user' as TabId, label: '用户管理', component: <UserManager /> },
    { id: 'mint' as TabId, label: '代币生产', component: <TokenMinter /> },
    { id: 'transfer' as TabId, label: '代币转账', component: <TokenTransfer /> },
    { id: 'mining' as TabId, label: '矿工', component: <MiningView /> },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-center mb-8 text-gray-800 dark:text-white">
          Cosmos区块链应用
        </h1>
        
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="flex space-x-0">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
          
          <div className="p-6">
            {tabs.find(tab => tab.id === activeTab)?.component}
          </div>
        </div>
      </div>
    </div>
  );
}
