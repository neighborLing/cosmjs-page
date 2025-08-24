import { SigningStargateClient, StargateClient } from '@cosmjs/stargate';
import { DirectSecp256k1HdWallet } from '@cosmjs/proto-signing';
import { Tendermint37Client } from '@cosmjs/tendermint-rpc';
import * as bip39 from 'bip39';

export const CHAIN_ID = 'cosmoschain';
export const RPC_URL = 'http://localhost:26657';
export const REST_URL = 'http://localhost:1317';

export interface CosmosConfig {
  chainId: string;
  rpcUrl: string;
  restUrl: string;
  prefix: string;
  denom: string;
  decimals: number;
}

export const cosmosConfig: CosmosConfig = {
  chainId: CHAIN_ID,
  rpcUrl: RPC_URL,
  restUrl: REST_URL,
  prefix: 'cosmos',
  denom: 'stake',
  decimals: 6,
};

export async function getStargateClient(): Promise<StargateClient> {
  return await StargateClient.connect(RPC_URL);
}

export async function getTendermintClient(): Promise<Tendermint37Client> {
  return await Tendermint37Client.connect(RPC_URL);
}

export async function createWalletFromMnemonic(mnemonic: string): Promise<DirectSecp256k1HdWallet> {
  return await DirectSecp256k1HdWallet.fromMnemonic(mnemonic, {
    prefix: cosmosConfig.prefix,
  });
}

export async function getSigningClient(wallet: DirectSecp256k1HdWallet): Promise<SigningStargateClient> {
  return await SigningStargateClient.connectWithSigner(RPC_URL, wallet);
}

export function generateMnemonic(): string {
  return bip39.generateMnemonic();
}