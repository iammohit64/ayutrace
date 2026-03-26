import { useChainId } from 'wagmi';
import { CHAIN_CONFIG, DEFAULT_CHAIN } from '../config/chains.config';

export function useContracts() {
  const currentChainId = useChainId();
  
  // Resolve config. Fallback to default if the wallet is on an unknown network.
  const config = CHAIN_CONFIG[currentChainId] ?? CHAIN_CONFIG[DEFAULT_CHAIN.id];
  const deployment = config.deployment;
  
  return {
    address: deployment?.address,
    abi: deployment?.abi,
    version: deployment?.version,
    deployedAt: deployment?.deployedAt,
    features: config.features,
    chainLabel: config.label,
    // It is only truly supported if the chain is in config AND has a valid deployment address
    isSupported: !!CHAIN_CONFIG[currentChainId] && !!deployment?.address,
  };
}