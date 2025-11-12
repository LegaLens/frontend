import { type Contract } from '../store/slices/contractSlice';
import { useAuth } from '../store';
import { useContractAnalysis } from '../hooks/useContractAnalysis';
import { ContractHeader } from './ContractAnalysis/ContractHeader';
import { ContractDocument } from './ContractAnalysis/ContractDocument';
import { AnalysisTabs } from './ContractAnalysis/AnalysisTabs';

type ContractAnalysisProps = {
  contract: Contract;
  contracts: Contract[];
  onBack: () => void;
};

export function ContractAnalysis({
  contract: initialContract,
  contracts,
  onBack,
}: ContractAnalysisProps) {
  const { user } = useAuth();
  const analysisData = useContractAnalysis(initialContract.id);

  // Return null if contract not found
  if (!analysisData.contract) {
    return null;
  }

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <ContractHeader
        contract={analysisData.contract}
        userName={user?.name ?? ''}
        onBack={onBack}
      />

      <div className="flex-1 flex overflow-hidden">
        <ContractDocument
          fileContent={analysisData.contract.fileContent}
          isLoading={analysisData.isLoadingDetails}
        />

        <AnalysisTabs
          contract={analysisData.contract}
          contracts={contracts}
          isGeneratingReview={analysisData.isGeneratingReview}
          isGeneratingComparison={analysisData.isGeneratingComparison}
          isCheckingOut={analysisData.isCheckingOut}
          handleUnlockReview={analysisData.handleUnlockReview}
          handleGenerateReview={analysisData.handleGenerateReview}
          handleUnlockComparison={analysisData.handleUnlockComparison}
        />
      </div>
    </div>
  );
}
