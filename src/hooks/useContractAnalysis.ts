import { useEffect, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { useContract } from '../store';

export function useContractAnalysis(contractId: string) {
  const {
    initializeContractAnalysis,
    handleCheckoutForReview,
    handleGenerateReview: storeHandleGenerateReview,
    handleUnlockComparison: storeHandleUnlockComparison,
    verifyPostPaymentUpgrade,
    contracts: storeContracts,
    getContractLoadingState,
  } = useContract();

  // Use useMemo to ensure contract updates when storeContracts changes
  const contract = useMemo(
    () => storeContracts.find((c) => c.id === contractId),
    [storeContracts, contractId]
  );
  const loadingState = getContractLoadingState(contractId);

  // Debug: Log when contract data changes
  useEffect(() => {
    console.log('[useContractAnalysis] Contract data updated:', {
      contractId,
      hasRawSummary: !!contract?.rawSummary,
      hasFileContent: !!contract?.fileContent,
      hasReview: contract?.hasReview,
      hasRawReview: !!contract?.rawReview,
    });
  }, [contract, contractId]);

  // Initialize contract analysis on mount
  useEffect(() => {
    let isMounted = true;
    let intervalId: number | undefined;

    const init = async () => {
      // Check if we're returning from payment
      const params = new URLSearchParams(window.location.search);
      const checkoutSuccess = params.get('checkout') === 'success';
      const contractIdParam = params.get('contract_id');

      if (checkoutSuccess && contractIdParam === contractId) {
        console.log('[ContractAnalysis] Post-payment verification...');

        // Poll for upgrade verification
        const verifyUpgrade = async () => {
          const upgraded = await verifyPostPaymentUpgrade(contractId);
          if (upgraded && intervalId) {
            clearInterval(intervalId);

            // Clean URL without reloading
            const newUrl = window.location.pathname;
            window.history.replaceState({}, '', newUrl);

            // After payment is verified and hasReview is set to true,
            // initialize contract analysis to auto-fetch review data
            console.log('[ContractAnalysis] Payment verified, initializing to fetch review data...');
            
            // Small delay to ensure store state has propagated
            await new Promise(resolve => setTimeout(resolve, 100));
            
            if (isMounted) {
              await initializeContractAnalysis(contractId);
            }
          }
        };

        // Run immediately, then poll every 2 seconds
        verifyUpgrade();
        intervalId = window.setInterval(verifyUpgrade, 2000);
      } else {
        // Normal initialization - fetch contract details if needed
        if (isMounted) {
          await initializeContractAnalysis(contractId);
        }
      }
    };

    init();

    return () => {
      isMounted = false;
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [contractId, initializeContractAnalysis, verifyPostPaymentUpgrade]);

  const handleUnlockReview = useCallback(async () => {
    if (loadingState.isCheckingOut || !contract) return;
    await handleCheckoutForReview(contractId);
  }, [
    loadingState.isCheckingOut,
    contract,
    handleCheckoutForReview,
    contractId,
  ]);

  const handleGenerateReview = useCallback(async () => {
    if (loadingState.isGeneratingReview || !contract) return;

    console.log(
      '[ContractAnalysis] Starting review generation for contract:',
      contract.id
    );

    try {
      await storeHandleGenerateReview(contract.id);
      console.log(
        '[ContractAnalysis] Review generation completed for contract:',
        contract.id
      );
    } catch (error) {
      console.error('[ContractAnalysis] Review generation failed:', error);
    }
  }, [loadingState.isGeneratingReview, contract, storeHandleGenerateReview]);

  const handleUnlockComparison = useCallback(
    async (comparisonContractId: string) => {
      if (loadingState.isGeneratingComparison || !contract) return;

      if (!comparisonContractId) {
        toast.error('Please select a contract to compare with');
        return;
      }

      console.log('[ContractAnalysis] Starting comparison generation:', {
        contract1: contract.id,
        contract2: comparisonContractId,
      });

      try {
        await storeHandleUnlockComparison(contract.id, comparisonContractId);
        console.log('[ContractAnalysis] Comparison generation completed');
      } catch (error) {
        console.error(
          '[ContractAnalysis] Comparison generation failed:',
          error
        );
      }
    },
    [loadingState.isGeneratingComparison, contract, storeHandleUnlockComparison]
  );

  return {
    contract,
    isGeneratingReview: loadingState.isGeneratingReview,
    isGeneratingComparison: loadingState.isGeneratingComparison,
    isLoadingDetails: loadingState.isLoadingDetails,
    isCheckingOut: loadingState.isCheckingOut,
    handleUnlockReview,
    handleGenerateReview,
    handleUnlockComparison,
  };
}
