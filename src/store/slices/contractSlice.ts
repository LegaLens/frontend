import type { StateCreator } from 'zustand';
import { apiPost, apiGet } from '../../utils/apiClient';
import { toast } from 'sonner';

// Clause type for parsed contract summary
export type Clause = {
  section: string;
  summary: string;
};

// Review issue type for parsed contract review
export type ReviewIssue = {
  section: string;
  issue: string;
  recommendation: string;
};

// Comparison item type for parsed contract comparison
export type ComparisonItem = {
  section: string;
  contract1: string;
  contract2: string;
};

// Contract type definition
export type Contract = {
  id: string;
  name: string;
  uploadDate: string;
  status: 'uploaded' | 'processing' | 'completed' | 'failed';
  analyzed?: boolean;
  fileContent?: string;
  rawSummary?: string;
  hasReview?: boolean;
  rawReview?: string;
  comparedWith?: string[];
  comparisons?: {
    [contractId: string]: {
      insights?: string[];
      recommendation?: string;
      rawResult?: string;
      parsedItems?: ComparisonItem[];
    };
  };
};

// Helper function to parse review issues
export function parseReviewIssues(input: unknown): ReviewIssue[] {
  const items: ReviewIssue[] = [];

  // If input is already an array of ReviewIssue objects, return it
  if (Array.isArray(input)) {
    return input.map((item) => ({
      section: String(item.section || '').trim(),
      issue: String(item.issue || '').trim(),
      recommendation: String(item.recommendation || '').trim(),
    }));
  }

  // If input is a string, try to parse it
  if (typeof input === 'string') {
    const cleanInput = input.trim();

    // Try to parse as JSON array first
    try {
      if (cleanInput.startsWith('[') && cleanInput.endsWith(']')) {
        const parsed = JSON.parse(cleanInput);
        if (Array.isArray(parsed)) {
          return parseReviewIssues(parsed); // Recursively parse
        }
      }
    } catch {
      console.log('Not a JSON array, trying pattern matching...');
    }

    // Fallback: Split by double semicolon or newlines
    const parts = cleanInput
      .split(/;;|\n\n/)
      .filter((p) => p.trim().length > 0);

    for (const part of parts) {
      // Try to extract section, issue, and recommendation
      const sectionMatch = part.match(
        /(?:Section|Clause):\s*(.+?)(?:\n|Issue:|$)/i
      );
      const issueMatch = part.match(/Issue:\s*(.+?)(?:\n|Recommendation:|$)/i);
      const recommendationMatch = part.match(/Recommendation:\s*(.+?)$/i);

      if (sectionMatch || issueMatch || recommendationMatch) {
        items.push({
          section: sectionMatch?.[1]?.trim() || 'General',
          issue: issueMatch?.[1]?.trim() || '',
          recommendation: recommendationMatch?.[1]?.trim() || '',
        });
      }
    }
  }

  // If input is an object with an issues array
  if (
    input &&
    typeof input === 'object' &&
    'issues' in input &&
    Array.isArray((input as { issues: unknown[] }).issues)
  ) {
    return (input as { issues: unknown[] }).issues.map((issue: unknown) => ({
      section: String(
        (issue as Record<string, unknown>).clause ||
          (issue as Record<string, unknown>).section ||
          ''
      ).trim(),
      issue: String((issue as Record<string, unknown>).issue || '').trim(),
      recommendation: String(
        (issue as Record<string, unknown>).suggestion ||
          (issue as Record<string, unknown>).recommendation ||
          ''
      ).trim(),
    }));
  }

  console.log('Parsed review items:', items.length);
  return items;
}

// Helper function to parse contract comparison results
// Flexible parser that handles multiple formats from the AI
export function parseComparisonItems(input: string): ComparisonItem[] {
  const result: ComparisonItem[] = [];

  if (!input || typeof input !== 'string') {
    return result;
  }

  // Remove escaped quotes at the beginning and end if present
  let cleanInput = input.trim();
  if (cleanInput.startsWith('\\"') && cleanInput.endsWith('\\"')) {
    cleanInput = cleanInput.slice(2, -2);
  } else if (cleanInput.startsWith('"') && cleanInput.endsWith('"')) {
    cleanInput = cleanInput.slice(1, -1);
  }

  console.log(
    '[Comparison Parser] Input (first 500 chars):',
    cleanInput.substring(0, 500)
  );
  console.log(
    '[Comparison Parser] Full input length:',
    cleanInput.length
  );

  // Try to detect the delimiter used
  // Format 1: sections separated by ;;
  // Format 2: sections separated by ", " (quote-comma-space-quote)
  let sections: string[];
  
  if (cleanInput.includes(';;')) {
    // Original format: [Section], text1, text2;; [Section], text1, text2
    sections = cleanInput.split(';;');
    console.log('[Comparison Parser] Using ;; delimiter');
  } else if (cleanInput.match(/"\s*,\s*"\[/)) {
    // New format: "[Section], text1, text2", "[Section], text1, text2"
    // Split by ", " but only when followed by [
    sections = cleanInput.split(/"\s*,\s*"(?=\[)/).map(s => {
      // Clean up quotes from start and end
      let cleaned = s.trim();
      if (cleaned.startsWith('"')) cleaned = cleaned.slice(1);
      if (cleaned.endsWith('"')) cleaned = cleaned.slice(0, -1);
      return cleaned;
    });
    console.log('[Comparison Parser] Using ", " delimiter (quoted sections)');
  } else {
    // Fallback: treat entire input as one section
    sections = [cleanInput];
    console.log('[Comparison Parser] No delimiter found, treating as single section');
  }

  console.log('[Comparison Parser] Found sections:', sections.length);

  for (const section of sections) {
    const trimmedSection = section.trim();
    if (!trimmedSection) continue;

    console.log('[Comparison Parser] Processing section:', trimmedSection.substring(0, 200));

    // Try Format 1: [Section], [Contract1], [Contract2]
    // Split by '], [' pattern to get the three parts with brackets
    const bracketParts = trimmedSection
      .split('], [')
      .map((part) => part.replace(/^\[|\]$/g, '').trim());

    if (bracketParts.length >= 3 && bracketParts[0] && bracketParts[1] && bracketParts[2]) {
      result.push({
        section: bracketParts[0],
        contract1: bracketParts[1],
        contract2: bracketParts[2],
      });

      console.log(`[Comparison Parser] ✓ Parsed with brackets (item ${result.length}):`, {
        section: bracketParts[0],
      });
      continue;
    }

    // Try Format 2: [Section], Contract1 text, Contract2 text
    // Extract section in brackets, then split remaining by comma
    const sectionMatch = trimmedSection.match(/^\[([^\]]+)\],\s*(.*)/);
    if (sectionMatch && sectionMatch[1] && sectionMatch[2]) {
      const sectionTitle = sectionMatch[1].trim();
      const remainingText = sectionMatch[2].trim();
      
      // Split remaining text by period-semicolon or just period followed by capital
      // This handles: "text for contract1.; text for contract2"
      let contract1Text = '';
      let contract2Text = '';
      
      // Look for .; or . followed by space and capital letter as separator
      const periodSemicolonSplit = remainingText.split(/\.\s*;\s*/);
      if (periodSemicolonSplit.length >= 2 && periodSemicolonSplit[0] && periodSemicolonSplit[1]) {
        contract1Text = periodSemicolonSplit[0].trim() + '.';
        contract2Text = periodSemicolonSplit.slice(1).join('. ').trim();
      } else {
        // Try splitting by ". " when followed by capital letter or "The "
        const parts = remainingText.split(/\.\s+(?=[A-Z]|The\s)/);
        if (parts.length >= 2 && parts[0] && parts[1]) {
          contract1Text = parts[0].trim() + '.';
          contract2Text = parts.slice(1).join('. ').trim();
        }
      }
      
      if (contract1Text && contract2Text) {
        result.push({
          section: sectionTitle,
          contract1: contract1Text,
          contract2: contract2Text,
        });

        console.log(`[Comparison Parser] ✓ Parsed without brackets (item ${result.length}):`, {
          section: sectionTitle,
        });
        continue;
      }
    }

    console.warn(
      `[Comparison Parser] ✗ Could not parse section:`,
      trimmedSection.substring(0, 200)
    );
  }

  console.log('[Comparison Parser] Total parsed items:', result.length);
  return result;
}

// Constants from environment variables
export const BACKEND_BASE_URL =
  import.meta.env.VITE_BACKEND_BASE_URL || 'https://api.legalens.org';
export const UPLOAD_CONTRACT_API =
  import.meta.env.VITE_UPLOAD_CONTRACT_API ||
  'https://api.legalens.org/upload-contract';

export interface ContractState {
  // State
  contracts: Contract[];
  selectedContract: Contract | null;
  activeTab: string;
  comparisonContract: string;

  // Loading states per contract
  contractLoadingStates: {
    [contractId: string]: {
      isGeneratingReview?: boolean;
      isGeneratingComparison?: boolean;
      isLoadingDetails?: boolean;
      isCheckingOut?: boolean;
      hasFetchedDetails?: boolean;
      hasFetchedReview?: boolean;
    };
  };

  // Actions
  setContracts: (contracts: Contract[]) => void;
  setSelectedContract: (contract: Contract | null) => void;
  setActiveTab: (tab: string) => void;
  setComparisonContract: (contractId: string) => void;
  loadContractsFromStorage: () => void;
  fetchContractsFromBackend: (userId: string) => Promise<void>;
  fetchContractDetails: (contractId: string) => Promise<void>;

  // Contract operations
  handleUploadContract: (file: File, userId: string) => Promise<void>;
  handleAnalyzeContract: (contractId: string) => Promise<void>;
  handleUnlockReview: (contractId: string) => void;
  handleGenerateReview: (contractId: string) => Promise<void>;
  handleUnlockComparison: (
    contractId1: string,
    contractId2: string
  ) => Promise<void>;
  handleViewAnalysis: (
    contract: Contract,
    navigate: (path: string) => void
  ) => void;

  // New actions for contract analysis flow
  initializeContractAnalysis: (contractId: string) => Promise<void>;
  handleCheckoutForReview: (contractId: string) => Promise<void>;
  verifyPostPaymentUpgrade: (contractId: string) => Promise<boolean>;

  // Helper to get loading state for a contract
  getContractLoadingState: (contractId: string) => {
    isGeneratingReview: boolean;
    isGeneratingComparison: boolean;
    isLoadingDetails: boolean;
    isCheckingOut: boolean;
  };
}

export const createContractSlice: StateCreator<
  ContractState,
  [],
  [],
  ContractState
> = (set, get) => ({
  // Initial state
  contracts: [],
  selectedContract: null,
  activeTab: 'summary',
  comparisonContract: '',
  contractLoadingStates: {},

  // Simple setters
  setContracts: (contracts: Contract[]) => set({ contracts }),

  setSelectedContract: (contract: Contract | null) =>
    set({ selectedContract: contract }),

  setActiveTab: (tab: string) => set({ activeTab: tab }),

  setComparisonContract: (contractId: string) =>
    set({ comparisonContract: contractId }),

  // Helper to get loading state for a contract
  getContractLoadingState: (contractId: string) => {
    const state = get().contractLoadingStates[contractId] || {};
    return {
      isGeneratingReview: state.isGeneratingReview || false,
      isGeneratingComparison: state.isGeneratingComparison || false,
      isLoadingDetails: state.isLoadingDetails || false,
      isCheckingOut: state.isCheckingOut || false,
    };
  },

  // Load contracts from localStorage
  loadContractsFromStorage: () => {
    const storedContracts = localStorage.getItem('legalens_contracts');
    if (storedContracts) {
      try {
        const contracts = JSON.parse(storedContracts);
        set({ contracts });
      } catch (error) {
        console.error('Failed to parse contracts from localStorage:', error);
      }
    }
  },

  // Fetch contracts from backend API
  fetchContractsFromBackend: async (userId: string) => {
    try {
      console.log('[Contracts] Fetching contracts for user:', userId);

      // Call the backend API with user_id query parameter
      const response = await apiGet<{
        extracts: Array<{
          id: string;
          user_id: string;
          metadata: {
            file_name: string;
            file_size: number;
            file_type: string;
            mime_type: string;
            is_upgraded: boolean;
            analysed: boolean;
          };
          created_at?: string;
        }>;
        pagination: {
          page: number;
          limit: number;
          total: number;
        };
      }>(`/documents/api/v1/extracts/?user_id=${userId}&limit=100`);

      if (!response.ok || !response.data) {
        console.error('[Contracts] Failed to fetch contracts:', response.error);
        // Fall back to localStorage if API fails
        get().loadContractsFromStorage();
        return;
      }

      console.log(
        '[Contracts] Fetched',
        response.data.extracts?.length || 0,
        'contracts from backend'
      );

      // Get existing contracts to preserve loaded details
      const existingContracts = get().contracts;

      // Map backend response to frontend Contract type
      const contracts: Contract[] = (response.data.extracts || []).map(
        (extract) => {
          // Find existing contract to preserve loaded details
          const existing = existingContracts.find((c) => c.id === extract.id);
          
          const baseContract: Contract = {
            id: extract.id,
            name: extract.metadata.file_name,
            uploadDate: extract.created_at || new Date().toISOString(),
            status: extract.metadata.analysed ? 'completed' : 'uploaded',
            analyzed: extract.metadata.analysed,
            hasReview: extract.metadata.is_upgraded,
          };

          // Preserve existing details if available
          if (existing?.fileContent) {
            baseContract.fileContent = existing.fileContent;
          }
          if (existing?.rawSummary) {
            baseContract.rawSummary = existing.rawSummary;
          }
          if (existing?.rawReview) {
            baseContract.rawReview = existing.rawReview;
          }
          if (existing?.comparedWith) {
            baseContract.comparedWith = existing.comparedWith;
          }
          if (existing?.comparisons) {
            baseContract.comparisons = existing.comparisons;
          }

          return baseContract;
        }
      );

      // Update state and save to localStorage as backup
      set({ contracts });
      localStorage.setItem('legalens_contracts', JSON.stringify(contracts));

      console.log('[Contracts] Successfully loaded contracts from backend');
    } catch (error) {
      console.error(
        '[Contracts] Error fetching contracts from backend:',
        error
      );
      // Fall back to localStorage if there's an error
      get().loadContractsFromStorage();
    }
  },

  // Fetch full contract details including content, summary, and review
  fetchContractDetails: async (contractId: string) => {
    try {
      console.log(
        '[Contract Details] Fetching details for contract:',
        contractId
      );

      const { contracts } = get();
      const contract = contracts.find((c) => c.id === contractId);

      if (!contract) {
        console.error('[Contract Details] Contract not found in store');
        return;
      }

      // Step 1: Fetch the extract details (file content)
      const extractResponse = await apiGet<{
        id: string;
        user_id: string;
        content: {
          text: string;
        };
        metadata: {
          file_name: string;
          analysed: boolean;
          is_upgraded: boolean;
        };
        created_at: string;
      }>(`/documents/api/v1/extracts/${contractId}`);

      if (extractResponse.ok && extractResponse.data) {
        console.log('[Contract Details] Fetched extract details');

        const baseUpdatedContract: Partial<Contract> = {
          fileContent: extractResponse.data.content?.text || '',
          analyzed: extractResponse.data.metadata?.analysed || false,
          hasReview: extractResponse.data.metadata?.is_upgraded || false,
        };

        // Update contract with base details first
        let updatedContracts = contracts.map((c) =>
          c.id === contractId ? { ...c, ...baseUpdatedContract } : c
        );

        set({
          contracts: updatedContracts,
          selectedContract:
            updatedContracts.find((c) => c.id === contractId) || null,
        });

        // Clear isLoadingDetails now that extract is loaded
        // Summary and review will load in the background without blocking the UI
        const { contractLoadingStates } = get();
        set({
          contractLoadingStates: {
            ...contractLoadingStates,
            [contractId]: {
              ...contractLoadingStates[contractId],
              isLoadingDetails: false,
            },
          },
        });

        // Step 2: Fetch summary if analyzed
        if (extractResponse.data.metadata?.analysed) {
          console.log('[Contract Details] Fetching summary analysis...');
          const summaryResponse = await apiPost<{ result: unknown }>(
            '/contract-analysis/get_analysis/',
            {
              extract_id: contractId,
              analysis_type: 'summary',
            }
          );

          if (summaryResponse.ok && summaryResponse.data) {
            console.log('[Contract Details] Fetched summary');
            const rawResult = summaryResponse.data.result;
            const summaryUpdatedContract: Partial<Contract> = {
              ...baseUpdatedContract,
              rawSummary:
                typeof rawResult === 'string'
                  ? rawResult
                  : JSON.stringify(rawResult),
              status: 'completed',
            };

            // Update contract with summary - use local updatedContracts, not get().contracts
            updatedContracts = updatedContracts.map((c) =>
              c.id === contractId ? { ...c, ...summaryUpdatedContract } : c
            );

            set({
              contracts: updatedContracts,
              selectedContract:
                updatedContracts.find((c) => c.id === contractId) || null,
            });
          }
        }

        // Step 3: Fetch review if upgraded
        if (extractResponse.data.metadata?.is_upgraded) {
          console.log('[Contract Details] Fetching review analysis...');
          const reviewResponse = await apiPost<{ result: unknown }>(
            '/contract-analysis/get_analysis/',
            {
              extract_id: contractId,
              analysis_type: 'review',
            }
          );

          if (reviewResponse.ok && reviewResponse.data) {
            console.log('[Contract Details] Fetched review');
            const rawResult = reviewResponse.data.result;
            const reviewUpdatedContract: Partial<Contract> = {
              ...baseUpdatedContract,
              rawReview:
                typeof rawResult === 'string'
                  ? rawResult
                  : JSON.stringify(rawResult),
            };

            // Update contract with review - use local updatedContracts, not get().contracts
            updatedContracts = updatedContracts.map((c) =>
              c.id === contractId ? { ...c, ...reviewUpdatedContract } : c
            );

            set({
              contracts: updatedContracts,
              selectedContract:
                updatedContracts.find((c) => c.id === contractId) || null,
            });
          }
        }

        // Save final state to localStorage
        localStorage.setItem(
          'legalens_contracts',
          JSON.stringify(get().contracts)
        );
        console.log(
          '[Contract Details] Successfully loaded all contract details'
        );
      }
    } catch (error) {
      console.error(
        '[Contract Details] Error fetching contract details:',
        error
      );
      
      // Clear loading state on error
      const { contractLoadingStates } = get();
      set({
        contractLoadingStates: {
          ...contractLoadingStates,
          [contractId]: {
            ...contractLoadingStates[contractId],
            isLoadingDetails: false,
          },
        },
      });
    }
  },

  // Upload contract with analysis
  handleUploadContract: async (file: File, userId: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('enable_ocr', 'true');

    try {
      // Step 1: Upload contract
      // Note: FormData uploads need special handling - use raw fetch but with token
      const token = (await import('../../utils/tokenStorage')).getToken();
      const headers: HeadersInit = {
        'X-Cognito-User': userId || 'guest_user',
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${UPLOAD_CONTRACT_API}/contract/upload`, {
        method: 'POST',
        headers,
        credentials: token ? 'same-origin' : 'include',
        body: formData,
      });

      const raw = await response.text();
      if (!response.ok) {
        console.error('Upload error response:', raw);
        let parsed;
        try {
          parsed = JSON.parse(raw);
        } catch {
          // Empty catch is intentional - we handle the case below
        }
        throw new Error(parsed?.message || 'Upload failed');
      }

      const data = JSON.parse(raw);

      // Step 2: Save the uploaded contract in state with file content
      const newContract: Contract = {
        id: data.extract_id || Date.now().toString(),
        name: data.metadata?.file_name || file.name,
        uploadDate: data.created_at || new Date().toISOString(),
        status: 'uploaded',
        analyzed: false,
        fileContent: data.content?.text || '', // Store the extracted text content
      };

      const { contracts } = get();
      const updatedContracts = [...contracts, newContract];
      set({ contracts: updatedContracts });
      localStorage.setItem(
        'legalens_contracts',
        JSON.stringify(updatedContracts)
      );

      // Step 3: Kick off analysis immediately
      const analysisResp = await apiPost<{ result: unknown }>(
        '/contract-analysis/get_analysis/',
        {
          extract_id: newContract.id,
          analysis_type: 'summary',
        }
      );

      if (!analysisResp.ok || !analysisResp.data) {
        console.error('Analysis failed:', analysisResp.error);
        throw new Error(analysisResp.error || 'Analysis request failed');
      }

      const analysisData = analysisResp.data;
      const rawResult = analysisData.result || analysisData;

      console.log('[Store] Upload analysis data received:', rawResult);

      // Step 4: Update contract with results
      const { contracts: currentContracts } = get();
      const finalContracts = currentContracts.map((c) =>
        c.id === newContract.id
          ? {
              ...c,
              status: 'completed' as const,
              analyzed: true,
              rawSummary:
                typeof rawResult === 'string'
                  ? rawResult
                  : JSON.stringify(rawResult),
            }
          : c
      );
      set({ contracts: finalContracts });
      localStorage.setItem(
        'legalens_contracts',
        JSON.stringify(finalContracts)
      );

      console.log('✅ Upload + Analysis complete');
    } catch (err: unknown) {
      console.error('❌ Upload/analysis failed:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      alert(`Upload failed: ${errorMessage}`);
    }
  },

  // Analyze contract
  handleAnalyzeContract: async (contractId: string) => {
    // Step 1: mark the contract as processing
    const { contracts, selectedContract } = get();
    const processingContracts = contracts.map((c) =>
      c.id === contractId ? { ...c, status: 'processing' as const } : c
    );
    set({ contracts: processingContracts });
    localStorage.setItem(
      'legalens_contracts',
      JSON.stringify(processingContracts)
    );

    try {
      console.log('[Store] Generating summary for contract:', contractId);

      // Step 2: call your Django API
      const response = await apiPost<{ result: unknown }>(
        '/contract-analysis/get_analysis/',
        {
          extract_id: contractId,
          analysis_type: 'summary',
        }
      );

      if (!response.ok || !response.data) {
        console.error('Backend error:', response.error);
        throw new Error(response.error || 'Analysis request failed');
      }

      const data = response.data;
      const rawResult = data.result || data;

      console.log('[Store] Summary data received:', rawResult);

      const { contracts: currentContracts } = get();
      const updatedContract = {
        status: 'completed' as const,
        analyzed: true,
        rawSummary:
          typeof rawResult === 'string' ? rawResult : JSON.stringify(rawResult),
      };

      const completedContracts = currentContracts.map((c) =>
        c.id === contractId ? { ...c, ...updatedContract } : c
      );

      // Also update selected contract if it matches
      const newSelectedContract =
        selectedContract?.id === contractId
          ? { ...selectedContract, ...updatedContract }
          : selectedContract;

      set({
        contracts: completedContracts,
        selectedContract: newSelectedContract,
      });

      localStorage.setItem(
        'legalens_contracts',
        JSON.stringify(completedContracts)
      );

      console.log('[Store] Summary generation completed successfully');
    } catch (err: unknown) {
      console.error('[Store] Error during contract analysis:', err);
      const { contracts: currentContracts } = get();
      const failedContracts = currentContracts.map((c) =>
        c.id === contractId ? { ...c, status: 'failed' as const } : c
      );
      set({ contracts: failedContracts });
      localStorage.setItem(
        'legalens_contracts',
        JSON.stringify(failedContracts)
      );
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      alert(`Analysis failed: ${errorMessage}`);
    }
  },

  // Unlock review feature
  handleUnlockReview: (contractId: string) => {
    const { contracts, selectedContract } = get();
    const updatedContract = { hasReview: true };

    const updatedContracts = contracts.map((c) =>
      c.id === contractId ? { ...c, ...updatedContract } : c
    );
    set({ contracts: updatedContracts });
    localStorage.setItem(
      'legalens_contracts',
      JSON.stringify(updatedContracts)
    );

    if (selectedContract?.id === contractId) {
      set({ selectedContract: { ...selectedContract, ...updatedContract } });
    }
  },

  // Generate review
  handleGenerateReview: async (contractId: string) => {
    const { contractLoadingStates } = get();
    const loadingState = contractLoadingStates[contractId] || {};

    if (loadingState.isGeneratingReview) return;

    set({
      contractLoadingStates: {
        ...contractLoadingStates,
        [contractId]: {
          ...loadingState,
          isGeneratingReview: true,
        },
      },
    });

    try {
      console.log('[Store] Generating review for contract:', contractId);
      toast.success('Generating review...');

      const response = await apiPost<{ result: unknown }>(
        '/contract-analysis/get_analysis/',
        {
          extract_id: contractId,
          analysis_type: 'review',
        }
      );

      if (!response.ok || !response.data) {
        throw new Error(response.error || 'Failed to generate review');
      }

      const data = response.data;
      const rawResult = data.result || data;

      console.log('[Store] Review data received:', rawResult);

      const { contracts, selectedContract } = get();
      const updatedContract = {
        hasReview: true,
        rawReview:
          typeof rawResult === 'string' ? rawResult : JSON.stringify(rawResult),
      };

      const updatedContracts = contracts.map((c) =>
        c.id === contractId ? { ...c, ...updatedContract } : c
      );

      // Also update selected contract if it matches
      const newSelectedContract =
        selectedContract?.id === contractId
          ? { ...selectedContract, ...updatedContract }
          : selectedContract;

      set({
        contracts: updatedContracts,
        selectedContract: newSelectedContract,
      });

      localStorage.setItem(
        'legalens_contracts',
        JSON.stringify(updatedContracts)
      );

      console.log('[Store] Review generation completed successfully');
    } catch (err: unknown) {
      console.error('[Store] Review generation failed:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      toast.error(`Review generation failed: ${errorMessage}`);
    } finally {
      set({
        contractLoadingStates: {
          ...get().contractLoadingStates,
          [contractId]: {
            ...get().contractLoadingStates[contractId],
            isGeneratingReview: false,
          },
        },
      });
    }
  },

  // Unlock comparison
  handleUnlockComparison: async (contractId1: string, contractId2: string) => {
    const { contractLoadingStates } = get();
    const loadingState = contractLoadingStates[contractId1] || {};

    if (loadingState.isGeneratingComparison) return;

    if (!contractId2) {
      toast.error('Please select a contract to compare with');
      return;
    }

    set({
      contractLoadingStates: {
        ...contractLoadingStates,
        [contractId1]: {
          ...loadingState,
          isGeneratingComparison: true,
        },
      },
    });

    try {
      console.log('[Store] Generating comparison:', {
        contractId1,
        contractId2,
      });
      toast.success('Generating comparison...');

      const response = await apiPost<{ result: unknown }>(
        '/contract-analysis/get_comparison/',
        {
          extract_1_id: contractId1,
          extract_2_id: contractId2,
        }
      );

      if (!response.ok || !response.data) {
        throw new Error(response.error || 'Failed to generate comparison');
      }

      const data = response.data;

      const { contracts, selectedContract } = get();
      const rawResult = data.result || data;

      console.log('[Store] Comparison data received (type):', typeof rawResult);
      console.log('[Store] Comparison data (first 500 chars):', 
        typeof rawResult === 'string' ? rawResult.substring(0, 500) : JSON.stringify(rawResult).substring(0, 500)
      );

      // Parse the comparison result
      const parsedItems =
        typeof rawResult === 'string' ? parseComparisonItems(rawResult) : [];

      console.log('[Store] Parsed comparison items:', parsedItems.length);

      const comparisonResult = {
        rawResult:
          typeof rawResult === 'string' ? rawResult : JSON.stringify(rawResult),
        parsedItems: parsedItems,
      };

      const updatedContracts = contracts.map((c) => {
        if (c.id === contractId1) {
          return {
            ...c,
            comparedWith: [...(c.comparedWith || []), contractId2],
            comparisons: {
              ...(c.comparisons || {}),
              [contractId2]: comparisonResult,
            },
          };
        }
        if (c.id === contractId2) {
          return {
            ...c,
            comparedWith: [...(c.comparedWith || []), contractId1],
            comparisons: {
              ...(c.comparisons || {}),
              [contractId1]: comparisonResult,
            },
          };
        }
        return c;
      });

      // Also update selected contract if it matches either contractId1 or contractId2
      let newSelectedContract = selectedContract;
      if (selectedContract) {
        const updatedSelected = updatedContracts.find(
          (c) => c.id === selectedContract.id
        );
        if (updatedSelected) {
          newSelectedContract = updatedSelected;
        }
      }

      set({
        contracts: updatedContracts,
        selectedContract: newSelectedContract,
      });

      localStorage.setItem(
        'legalens_contracts',
        JSON.stringify(updatedContracts)
      );

      console.log('[Store] Comparison generation completed successfully');
    } catch (err: unknown) {
      console.error('[Store] Comparison generation failed:', err);
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      toast.error(`Comparison failed: ${errorMessage}`);
    } finally {
      set({
        contractLoadingStates: {
          ...get().contractLoadingStates,
          [contractId1]: {
            ...get().contractLoadingStates[contractId1],
            isGeneratingComparison: false,
          },
        },
      });
    }
  },

  // View analysis
  handleViewAnalysis: (
    contract: Contract,
    navigate: (path: string) => void
  ) => {
    set({ selectedContract: contract });
    navigate(`/analysis/${contract.id}`);
  },

  // Initialize contract analysis - loads all necessary data
  initializeContractAnalysis: async (contractId: string) => {
    const { contracts, contractLoadingStates } = get();
    const contract = contracts.find((c) => c.id === contractId);

    if (!contract) {
      console.error('[Contract Analysis] Contract not found:', contractId);
      return;
    }

    const loadingState = contractLoadingStates[contractId] || {};

    // Check if we need to fetch contract details (file content + summary)
    const needsDetails =
      !contract.fileContent || (contract.analyzed && !contract.rawSummary);

    if (needsDetails && !loadingState.hasFetchedDetails) {
      console.log('[Contract Analysis] Fetching contract details...');

      set({
        contractLoadingStates: {
          ...contractLoadingStates,
          [contractId]: {
            ...loadingState,
            isLoadingDetails: true,
            hasFetchedDetails: true,
          },
        },
      });

      // fetchContractDetails will fetch: extract, summary, AND review (if is_upgraded)
      await get().fetchContractDetails(contractId);
      
      // After fetchContractDetails completes, check if review was fetched
      const updatedContract = get().contracts.find((c) => c.id === contractId);
      if (updatedContract?.hasReview && updatedContract?.rawReview) {
        console.log('[Contract Analysis] Review data loaded via fetchContractDetails');
        return; // Review already loaded, no need to fetch again
      }
    }

    // If we didn't call fetchContractDetails (because we already have details),
    // but we DO need review data, fetch it separately
    const currentContract = get().contracts.find((c) => c.id === contractId);
    const needsReview = currentContract?.hasReview && !currentContract?.rawReview;
    const currentLoadingState = get().contractLoadingStates[contractId] || {};
    
    if (needsReview && !currentLoadingState.hasFetchedReview && !currentLoadingState.isGeneratingReview) {
      console.log('[Contract Analysis] Fetching review data separately...');

      set({
        contractLoadingStates: {
          ...get().contractLoadingStates,
          [contractId]: {
            ...get().contractLoadingStates[contractId],
            hasFetchedReview: true,
          },
        },
      });

      try {
        await get().handleGenerateReview(contractId);
      } catch (error) {
        console.error('[Contract Analysis] Failed to fetch review:', error);
      }
    }
  },

  // Handle checkout for review upgrade
  handleCheckoutForReview: async (contractId: string) => {
    const { contracts, contractLoadingStates } = get();
    const contract = contracts.find((c) => c.id === contractId);

    if (!contract) return;

    const loadingState = contractLoadingStates[contractId] || {};
    if (loadingState.isCheckingOut) return;

    set({
      contractLoadingStates: {
        ...contractLoadingStates,
        [contractId]: {
          ...loadingState,
          isCheckingOut: true,
        },
      },
    });

    try {
      const local = localStorage.getItem('legalens_user');
      const res = await fetch(
        `${
          import.meta.env.VITE_BACKEND_BASE_URL
        }/upgrade-contract/call-payment-intent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Token': local ?? '',
          },
          body: JSON.stringify({
            priceType: 'unlock_review',
            contract_id: contract.id,
            successUrl: `${window.location.origin}${window.location.pathname}?checkout=success&contract_id=${contract.id}`,
            cancelUrl: window.location.href,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok || !data.sessionId) {
        throw new Error(data?.message || 'Failed to create checkout session');
      }

      // Redirect to Stripe Checkout
      window.location.assign(data.sessionId);
    } catch (err) {
      console.error(err);
      toast.error('Unable to start checkout. Please try again.');
    } finally {
      set({
        contractLoadingStates: {
          ...get().contractLoadingStates,
          [contractId]: {
            ...get().contractLoadingStates[contractId],
            isCheckingOut: false,
          },
        },
      });
    }
  },

  // Verify post-payment upgrade
  verifyPostPaymentUpgrade: async (contractId: string): Promise<boolean> => {
    try {
      const local = localStorage.getItem('legalens_user');
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_BASE_URL}/documents/api/v1/extracts/${contractId}`,
        { headers: { 'X-User-Token': local ?? '' } }
      );
      const data = await res.json();

      if (data.metadata?.is_upgraded) {
        get().handleUnlockReview(contractId);
        toast.success('Payment successful — content unlocked.');
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error verifying upgrade:', err);
      return false;
    }
  },
});
