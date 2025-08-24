export interface Account {
  address: string;
  mnemonic: string;
  balance: string;
}

export interface Block {
  height: number;
  hash: string;
  time: string;
  txCount: number;
  proposer: string;
}

export interface Transaction {
  hash: string;
  height: number;
  timestamp: string;
  from: string;
  to: string;
  amount: string;
  fee: string;
  status: 'success' | 'failed';
}

export interface TokenInfo {
  denom: string;
  amount: string;
  decimals: number;
}