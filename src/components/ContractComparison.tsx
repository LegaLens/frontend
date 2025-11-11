import { useState } from 'react';
import { ArrowLeft, ArrowLeftRight, CheckCircle2, Info } from 'lucide-react';
import { Button } from './ui/button';
import { Alert, AlertDescription } from './ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { toast } from 'sonner';
import type { Contract } from '../store/slices/contractSlice';
import type { User } from '../store/slices/authSlice';
import { useContract } from '../store';

type ContractComparisonProps = {
  contracts: Contract[];
  user: User | null;
  onBack: () => void;
};

export function ContractComparison({
  contracts,
  user,
  onBack,
}: ContractComparisonProps) {
  const [contract1Id, setContract1Id] = useState<string>('');
  const [contract2Id, setContract2Id] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);

  const { handleUnlockComparison, contracts: storeContracts } = useContract();

  // Use store contracts to get the latest state
  const contract1 = storeContracts.find((c) => c.id === contract1Id);
  const contract2 = storeContracts.find((c) => c.id === contract2Id);

  const showComparison = contract1 && contract2;

  // Check if comparison already exists
  const existingComparison = contract1?.comparisons?.[contract2Id];
  const hasComparison =
    existingComparison &&
    existingComparison.parsedItems &&
    existingComparison.parsedItems.length > 0;

  // Debug logging
  console.log('ContractComparison Debug:', {
    contract1Id,
    contract2Id,
    contract1Name: contract1?.name,
    contract2Name: contract2?.name,
    existingComparison,
    parsedItemsLength: existingComparison?.parsedItems?.length,
    hasComparison,
    showComparison,
  });

  // Handle generating comparison
  const handleGenerateComparison = async () => {
    if (!contract1Id || !contract2Id || isGenerating) return;

    console.log('[ContractComparison] Starting comparison generation:', {
      contract1: contract1Id,
      contract1Name: contract1?.name,
      contract2: contract2Id,
      contract2Name: contract2?.name,
    });

    setIsGenerating(true);
    toast.success('Generating comparison...');

    try {
      await handleUnlockComparison(contract1Id, contract2Id);
      console.log('[ContractComparison] Comparison generated successfully');
      toast.success('Comparison generated successfully!');
    } catch (error: any) {
      console.error(
        '[ContractComparison] Comparison generation failed:',
        error
      );
      toast.error(error.message || 'Failed to generate comparison');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={onBack}>
              <ArrowLeft className="h-5 w-5" strokeWidth={2.5} />
            </Button>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-xl flex items-center justify-center shadow-md shadow-teal-200">
                <ArrowLeftRight
                  className="h-5 w-5 text-white"
                  strokeWidth={2.5}
                />
              </div>
              <h1 className="text-xl text-stone-900 tracking-tight">
                Compare Contracts
              </h1>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="bg-white rounded-lg border p-8 mb-8">
          <h2 className="text-2xl mb-6">Select Contracts to Compare</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-sm mb-2 block">Contract 1</label>
              <Select value={contract1Id} onValueChange={setContract1Id}>
                <SelectTrigger>
                  <SelectValue placeholder="Select first contract" />
                </SelectTrigger>
                <SelectContent>
                  {contracts.map((contract) => (
                    <SelectItem
                      key={contract.id}
                      value={contract.id}
                      disabled={contract.id === contract2Id}
                    >
                      {contract.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm mb-2 block">Contract 2</label>
              <Select value={contract2Id} onValueChange={setContract2Id}>
                <SelectTrigger>
                  <SelectValue placeholder="Select second contract" />
                </SelectTrigger>
                <SelectContent>
                  {contracts.map((contract) => (
                    <SelectItem
                      key={contract.id}
                      value={contract.id}
                      disabled={contract.id === contract1Id}
                    >
                      {contract.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {showComparison && !hasComparison && (
            <div className="mt-6">
              <Button
                onClick={handleGenerateComparison}
                size="lg"
                className="w-full bg-teal-600 hover:bg-teal-700 shadow-lg"
                disabled={isGenerating}
              >
                <ArrowLeftRight className="h-4 w-4 mr-2" />
                {isGenerating
                  ? 'Generating Comparison...'
                  : 'Generate Detailed Comparison'}
              </Button>
            </div>
          )}
        </div>

        {showComparison && hasComparison && existingComparison?.parsedItems && (
          <>
            <div className="bg-gradient-to-br from-teal-50 to-cyan-50 rounded-lg border border-teal-200 p-6 mb-8">
              <div className="flex items-center gap-3 mb-2">
                <CheckCircle2
                  className="h-6 w-6 text-teal-600"
                  strokeWidth={2.5}
                />
                <h2 className="text-xl text-stone-900">Comparison Complete</h2>
              </div>
              <p className="text-stone-600">
                Below is a detailed side-by-side comparison of the two contracts
                across key sections.
              </p>
            </div>

            <div className="space-y-6">
              {existingComparison.parsedItems.map((item, index) => (
                <div
                  key={index}
                  className="bg-white rounded-lg border shadow-sm overflow-hidden"
                >
                  <div className="bg-gradient-to-r from-stone-100 to-stone-50 px-6 py-4 border-b">
                    <h3 className="text-lg text-stone-900 tracking-tight">
                      {item.section}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x">
                    <div className="p-6">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                        <span className="text-sm text-stone-600 uppercase tracking-wide">
                          {contract1?.name}
                        </span>
                      </div>
                      <p className="text-stone-700 leading-relaxed">
                        {item.contract1}
                      </p>
                    </div>

                    <div className="p-6">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="h-2 w-2 rounded-full bg-indigo-500"></div>
                        <span className="text-sm text-stone-600 uppercase tracking-wide">
                          {contract2?.name}
                        </span>
                      </div>
                      <p className="text-stone-700 leading-relaxed">
                        {item.contract2}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Alert className="mt-8">
              <Info className="h-4 w-4" strokeWidth={2.5} />
              <AlertDescription>
                This comparison is based on the information provided in the
                contracts and general employment standards. Consider your
                personal circumstances, career goals, and work-life balance when
                making your decision.
              </AlertDescription>
            </Alert>
          </>
        )}

        {showComparison && !hasComparison && (
          <div className="bg-slate-50 border border-dashed rounded-lg p-12 text-center">
            <div className="h-16 w-16 bg-slate-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <ArrowLeftRight
                className="h-8 w-8 text-slate-400"
                strokeWidth={2.5}
              />
            </div>
            <h3 className="text-xl mb-2">Ready to Compare</h3>
            <p className="text-slate-600">
              Click the "Generate Detailed Comparison" button above to see a
              comprehensive side-by-side analysis.
            </p>
          </div>
        )}

        {!showComparison && contracts.length >= 2 && (
          <div className="bg-slate-50 border border-dashed rounded-lg p-12 text-center">
            <div className="h-16 w-16 bg-slate-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <ArrowLeftRight
                className="h-8 w-8 text-slate-400"
                strokeWidth={2.5}
              />
            </div>
            <h3 className="text-xl mb-2">Select Two Contracts</h3>
            <p className="text-slate-600">
              Choose two contracts from the dropdowns above to see a detailed
              comparison
            </p>
          </div>
        )}

        {contracts.length < 2 && (
          <div className="bg-slate-50 border border-dashed rounded-lg p-12 text-center">
            <div className="h-16 w-16 bg-slate-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <ArrowLeftRight
                className="h-8 w-8 text-slate-400"
                strokeWidth={2.5}
              />
            </div>
            <h3 className="text-xl mb-2">Not Enough Contracts</h3>
            <p className="text-slate-600">
              Upload at least two contracts to use the comparison feature
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
