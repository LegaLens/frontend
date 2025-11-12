import { memo } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  Lock,
  Sparkles,
  ArrowLeftRight,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { type Contract } from '../../store/slices/contractSlice';
import { useContract } from '../../store';
import {
  parseContractString,
  parseContractReview,
} from '../../utils/contractParser';

type AnalysisTabsProps = {
  contract: Contract;
  contracts: Contract[];
  isGeneratingReview: boolean;
  isGeneratingComparison: boolean;
  isCheckingOut: boolean;
  handleUnlockReview: () => void;
  handleGenerateReview: () => void;
  handleUnlockComparison: (comparisonContractId: string) => void;
};

export const AnalysisTabs = memo(
  ({
    contract,
    contracts,
    isGeneratingComparison,
    isCheckingOut,
    handleUnlockReview,
    handleUnlockComparison,
  }: AnalysisTabsProps) => {
    const {
      activeTab,
      comparisonContract,
      setActiveTab,
      setComparisonContract,
    } = useContract();

    const selectedComparisonContract = contracts.find(
      (c) => c.id === comparisonContract
    );
    const comparisonData =
      comparisonContract && contract.comparisons?.[comparisonContract];

    return (
      <div className="w-1/2 bg-stone-50 flex flex-col">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex-1 flex flex-col"
        >
          <div className="border-b border-stone-200 bg-white px-6 py-3">
            <TabsList className="w-full bg-stone-100 p-1 rounded-xl">
              <TabsTrigger
                value="summary"
                className="flex-1 data-[state=active]:bg-white data-[state=active]:text-teal-700 data-[state=active]:shadow-sm rounded-lg transition-all py-2 px-2 text-xs cursor-pointer"
              >
                <Sparkles className="h-3 w-3 mr-1 shrink-0" />
                <span className="truncate">Summary</span>
                <Badge
                  variant="secondary"
                  className="ml-1 bg-teal-50 text-teal-700 border-0 text-[10px] px-1 py-0 shrink-0"
                >
                  Free
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="review"
                className="flex-1 data-[state=active]:bg-white data-[state=active]:text-teal-700 data-[state=active]:shadow-sm rounded-lg transition-all py-2 px-2 text-xs cursor-pointer"
              >
                <ShieldAlert className="h-3 w-3 mr-1 shrink-0" />
                <span className="truncate">Review</span>
                {!contract.hasReview ? (
                  <Badge
                    variant="secondary"
                    className="ml-1 bg-amber-50 text-amber-700 border-0 text-[10px] px-1 py-0 shrink-0"
                  >
                    $0.99
                  </Badge>
                ) : (
                  <Badge
                    variant="secondary"
                    className="ml-1 bg-teal-50 text-teal-700 border-0 text-[10px] px-1 py-0 shrink-0"
                  >
                    Upgraded
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger
                value="comparison"
                className="flex-1 data-[state=active]:bg-white data-[state=active]:text-teal-700 data-[state=active]:shadow-sm rounded-lg transition-all py-2 px-2 text-xs cursor-pointer"
              >
                <ArrowLeftRight className="h-3 w-3 mr-1 shrink-0" />
                <span className="truncate">Compare</span>
                {!contract.hasReview ? (
                  <Badge
                    variant="secondary"
                    className="ml-1 bg-amber-50 text-amber-700 border-0 text-[10px] px-1 py-0 shrink-0"
                  >
                    $0.99
                  </Badge>
                ) : (
                  <Badge
                    variant="secondary"
                    className="ml-1 bg-teal-50 text-teal-700 border-0 text-[10px] px-1 py-0 shrink-0"
                  >
                    Upgraded
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Summary Tab */}
          <TabsContent value="summary" className="flex-1 overflow-hidden mt-0">
            <ScrollArea className="h-full">
              <div className="p-6 space-y-6">
                {contract.rawSummary ? (
                  <>
                    <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
                      <h3 className="text-lg mb-4 text-stone-900 flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-teal-600" />
                        Key Contract Clauses
                      </h3>
                      <div className="space-y-4">
                        {Object.entries(
                          parseContractString(contract.rawSummary)
                        ).map(([key, value], index) => (
                          <div
                            key={index}
                            className="border-b border-stone-100 pb-4 last:border-0 last:pb-0"
                          >
                            <p className="text-sm font-medium text-teal-700 mb-1">
                              {key}
                            </p>
                            <p className="text-sm text-stone-700 leading-relaxed">
                              {value}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-12">
                    <p className="text-stone-500">Analysis not available</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Review Tab */}
          <TabsContent value="review" className="flex-1 overflow-hidden mt-0">
            <ScrollArea className="h-full">
              <div className="p-6">
                {contract.hasReview ? (
                  contract.rawReview ? (
                    <div className="space-y-4">
                      {parseContractReview(contract.rawReview).map(
                        (reviewItem, index) => (
                          <div
                            key={index}
                            className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm"
                          >
                            <div className="flex items-start gap-3 mb-4">
                              <AlertCircle
                                className="h-5 w-5 text-amber-600 shrink-0 mt-0.5"
                                strokeWidth={2.5}
                              />
                              <div className="flex-1">
                                <h4 className="text-base font-medium text-stone-900 mb-2">
                                  {reviewItem.section}
                                </h4>

                                {/* Issue */}
                                <div className="mb-3">
                                  <p className="text-xs font-medium text-red-700 mb-1">
                                    ⚠️ Issue
                                  </p>
                                  <p className="text-sm text-stone-700 leading-relaxed">
                                    {reviewItem.issue}
                                  </p>
                                </div>

                                {/* Recommendation */}
                                <div className="bg-teal-50 border border-teal-200 rounded-xl p-3">
                                  <p className="text-xs font-medium text-teal-900 mb-1">
                                    💡 Recommendation
                                  </p>
                                  <p className="text-sm text-teal-800 leading-relaxed">
                                    {reviewItem.recommendation}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center">
                      <div className="h-16 w-16 bg-gradient-to-br from-teal-600 to-teal-700 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-teal-200">
                        <Sparkles
                          className="h-8 w-8 text-amber-100"
                          strokeWidth={2.5}
                        />
                      </div>
                      <h3 className="text-2xl mb-3 text-stone-900 tracking-tight">
                        Generating Review...
                      </h3>
                      <p className="text-stone-600 mb-6 leading-relaxed">
                        We&apos;re analyzing your contract for risks, MOM
                        compliance, and negotiation strategies. This may take a
                        moment.
                      </p>
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto"></div>
                    </div>
                  )
                ) : (
                  <div className="relative">
                    {/* Blurred Preview */}
                    <div className="blur-sm pointer-events-none select-none">
                      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm mb-4">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg text-stone-900">
                            Overall Risk Assessment
                          </h3>
                          <Badge className="bg-amber-50 text-amber-700 border-amber-200">
                            MEDIUM RISK
                          </Badge>
                        </div>
                      </div>
                      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm mb-4">
                        <div className="flex items-start gap-3">
                          <AlertCircle className="h-5 w-5 text-red-600" />
                          <div>
                            <h4 className="text-stone-900 mb-2">
                              Non-Compete Agreement
                            </h4>
                            <p className="text-sm text-stone-600">
                              The 3-month non-compete period may be excessive...
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Unlock Overlay */}
                    <div className="inset-0 bg-gradient-to-b from-stone-50/80 via-stone-50/95 to-stone-50 flex items-center justify-center">
                      <div className="text-center max-w-md mx-auto p-8">
                        <div className="h-16 w-16 bg-gradient-to-br from-teal-600 to-teal-700 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-teal-200">
                          <Lock
                            className="h-8 w-8 text-amber-100"
                            strokeWidth={2.5}
                          />
                        </div>
                        <h3 className="text-2xl mb-3 text-stone-900 tracking-tight">
                          Unlock Full Analysis
                        </h3>
                        <p className="text-stone-600 mb-6 leading-relaxed">
                          Get detailed risk assessment, MOM compliance check,
                          negotiation strategies, and unlock comparison features
                          for just $0.99.
                        </p>
                        <Button
                          onClick={handleUnlockReview}
                          size="lg"
                          className="bg-teal-600 hover:bg-teal-700 shadow-lg cursor-pointer"
                          disabled={isCheckingOut}
                        >
                          <Lock className="h-4 w-4 mr-2" />
                          {isCheckingOut ? 'Processing...' : 'Unlock for $0.99'}
                        </Button>
                        <p className="text-xs text-stone-500 mt-4">
                          One-time payment • Unlocks Review + Comparison
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Comparison Tab */}
          <TabsContent
            value="comparison"
            className="flex-1 overflow-hidden mt-0"
          >
            <ScrollArea className="h-full">
              <div className="p-6">
                {!contract.hasReview ? (
                  <div className="relative">
                    {/* Blurred Preview */}
                    <div className="blur-sm pointer-events-none select-none">
                      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm mb-4">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg text-stone-900">
                            Contract Comparison
                          </h3>
                        </div>
                      </div>
                      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm mb-4">
                        <div className="flex items-start gap-3">
                          <ArrowLeftRight className="h-5 w-5 text-teal-600" />
                          <div>
                            <h4 className="text-stone-900 mb-2">
                              Side-by-Side Analysis
                            </h4>
                            <p className="text-sm text-stone-600">
                              Compare key terms and conditions between
                              contracts...
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Unlock Overlay */}
                    <div className="inset-0 bg-gradient-to-b from-stone-50/80 via-stone-50/95 to-stone-50 flex items-center justify-center">
                      <div className="text-center max-w-md mx-auto p-8">
                        <div className="h-16 w-16 bg-gradient-to-br from-teal-600 to-teal-700 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-teal-200">
                          <Lock
                            className="h-8 w-8 text-amber-100"
                            strokeWidth={2.5}
                          />
                        </div>
                        <h3 className="text-2xl mb-3 text-stone-900 tracking-tight">
                          Unlock Comparison Features
                        </h3>
                        <p className="text-stone-600 mb-6 leading-relaxed">
                          Get detailed risk assessment, MOM compliance check,
                          negotiation strategies, and unlock comparison features
                          for just $0.99.
                        </p>
                        <Button
                          onClick={handleUnlockReview}
                          size="lg"
                          className="bg-teal-600 hover:bg-teal-700 shadow-lg cursor-pointer"
                          disabled={isCheckingOut}
                        >
                          <Lock className="h-4 w-4 mr-2" />
                          {isCheckingOut ? 'Processing...' : 'Unlock for $0.99'}
                        </Button>
                        <p className="text-xs text-stone-500 mt-4">
                          One-time payment • Unlocks Review + Comparison
                        </p>
                      </div>
                    </div>
                  </div>
                ) : contracts.filter((c) => c.hasReview).length === 0 ? (
                  <div className="text-center py-12">
                    <ArrowLeftRight className="h-12 w-12 text-stone-300 mx-auto mb-4" />
                    <p className="text-stone-500 mb-2">
                      No other upgraded contracts available
                    </p>
                    <p className="text-xs text-stone-400">
                      Upgrade another contract to enable comparison
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Info Banner */}
                    <div className="bg-gradient-to-r from-teal-50 to-amber-50/50 border border-teal-200 rounded-xl p-4">
                      <div className="flex items-start gap-3">
                        <div className="h-6 w-6 bg-teal-600 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                          <Sparkles
                            className="h-3 w-3 text-white"
                            strokeWidth={2.5}
                          />
                        </div>
                        <div>
                          <p className="text-xs text-stone-600 leading-relaxed">
                            Compare this contract with other{' '}
                            <span className="font-medium text-teal-700">
                              upgraded contracts
                            </span>
                            . Only upgraded contracts can be compared with each
                            other.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Contract Selector */}
                    <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
                      <label className="text-sm text-stone-700 mb-2 block">
                        Select contract to compare:
                      </label>
                      <Select
                        value={comparisonContract}
                        onValueChange={setComparisonContract}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Choose a contract" />
                        </SelectTrigger>
                        <SelectContent>
                          {contracts
                            .filter((c) => c.hasReview)
                            .map((c) => {
                              const isCompared =
                                contract.comparedWith?.includes(c.id);
                              return (
                                <SelectItem key={c.id} value={c.id}>
                                  <div className="flex items-center justify-between w-full gap-3">
                                    <span>{c.name}</span>
                                    {isCompared && (
                                      <span className="text-teal-600 text-xs flex items-center gap-1">
                                        <CheckCircle2
                                          className="h-3 w-3"
                                          strokeWidth={2.5}
                                        />
                                        Compared
                                      </span>
                                    )}
                                  </div>
                                </SelectItem>
                              );
                            })}
                        </SelectContent>
                      </Select>
                    </div>

                    {comparisonContract && (
                      <>
                        {comparisonData &&
                        selectedComparisonContract &&
                        comparisonData.parsedItems &&
                        comparisonData.parsedItems.length > 0 ? (
                          <div className="space-y-6">
                            {/* Success Header */}
                            <div className="bg-gradient-to-br from-teal-50 to-cyan-50 rounded-2xl border border-teal-200 p-6">
                              <div className="flex items-center gap-3 mb-2">
                                <CheckCircle2
                                  className="h-6 w-6 text-teal-600"
                                  strokeWidth={2.5}
                                />
                                <h3 className="text-lg text-stone-900">
                                  Comparison Complete
                                </h3>
                              </div>
                              <p className="text-sm text-stone-600">
                                Below is a detailed side-by-side comparison of
                                key sections between these two contracts.
                              </p>
                            </div>

                            {/* Detailed Section Comparisons */}
                            <div className="space-y-4">
                              {comparisonData.parsedItems.map((item, index) => (
                                <div
                                  key={index}
                                  className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
                                >
                                  {/* Section Header */}
                                  <div className="bg-gradient-to-r from-stone-100 to-stone-50 px-6 py-4 border-b border-stone-200">
                                    <h4 className="text-base font-medium text-stone-900">
                                      {item.section}
                                    </h4>
                                  </div>

                                  {/* Side-by-Side Content */}
                                  <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-stone-200">
                                    {/* Contract 1 */}
                                    <div className="p-6">
                                      <div className="flex items-center gap-2 mb-3">
                                        <div className="h-2 w-2 rounded-full bg-teal-500"></div>
                                        <span className="text-xs font-medium text-stone-600 uppercase tracking-wide">
                                          {contract.name}
                                        </span>
                                      </div>
                                      <p className="text-sm text-stone-700 leading-relaxed">
                                        {item.contract1}
                                      </p>
                                    </div>

                                    {/* Contract 2 */}
                                    <div className="p-6">
                                      <div className="flex items-center gap-2 mb-3">
                                        <div className="h-2 w-2 rounded-full bg-indigo-500"></div>
                                        <span className="text-xs font-medium text-stone-600 uppercase tracking-wide">
                                          {selectedComparisonContract.name}
                                        </span>
                                      </div>
                                      <p className="text-sm text-stone-700 leading-relaxed">
                                        {item.contract2}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* Key Insights (if available) */}
                            {comparisonData.insights &&
                              comparisonData.insights.length > 0 && (
                                <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
                                  <h4 className="text-lg text-stone-900 mb-4 flex items-center gap-2">
                                    <Sparkles
                                      className="h-5 w-5 text-teal-600"
                                      strokeWidth={2.5}
                                    />
                                    Key Insights
                                  </h4>
                                  <ul className="space-y-3">
                                    {comparisonData.insights.map(
                                      (insight, index) => (
                                        <li
                                          key={index}
                                          className="flex items-start gap-3"
                                        >
                                          <CheckCircle2
                                            className="h-5 w-5 text-teal-600 shrink-0 mt-0.5"
                                            strokeWidth={2.5}
                                          />
                                          <span className="text-sm text-stone-700 leading-relaxed">
                                            {insight}
                                          </span>
                                        </li>
                                      )
                                    )}
                                  </ul>
                                </div>
                              )}

                            {/* Recommendation (if available) */}
                            {comparisonData.recommendation && (
                              <div className="bg-gradient-to-br from-teal-50 to-amber-50/50 rounded-2xl border border-teal-200 p-6">
                                <h4 className="text-lg text-stone-900 mb-3 flex items-center gap-2">
                                  <ShieldAlert
                                    className="h-5 w-5 text-teal-700"
                                    strokeWidth={2.5}
                                  />
                                  Our Recommendation
                                </h4>
                                <p className="text-sm text-stone-700 leading-relaxed">
                                  {comparisonData.recommendation}
                                </p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center">
                            <ArrowLeftRight className="h-12 w-12 text-stone-300 mx-auto mb-4" />
                            <p className="text-stone-500 mb-2">
                              Ready to compare
                            </p>
                            <p className="text-xs text-stone-400 mb-4">
                              Generate detailed comparison between these two
                              contracts
                            </p>
                            <Button
                              onClick={() =>
                                handleUnlockComparison(comparisonContract)
                              }
                              disabled={isGeneratingComparison}
                              className="bg-teal-600 hover:bg-teal-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Sparkles className="h-4 w-4 mr-2" />
                              {isGeneratingComparison
                                ? 'Generating...'
                                : 'Generate Comparison'}
                            </Button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>
    );
  }
);

AnalysisTabs.displayName = 'AnalysisTabs';
