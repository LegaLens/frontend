import type { StateCreator } from "zustand";
import { apiPost, apiGet } from "../../utils/apiClient";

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

// Helper function to parse contract clauses
export function parseContractClauses(input: string): Clause[] {
  // Remove escaped quotes at the beginning and end if present
  let cleanInput = input.trim();
  if (cleanInput.startsWith('\\"') && cleanInput.endsWith('\\"')) {
    cleanInput = cleanInput.slice(2, -2);
  } else if (cleanInput.startsWith('"') && cleanInput.endsWith('"')) {
    cleanInput = cleanInput.slice(1, -1);
  }

  // Updated regex to match: [Section], Description text.;;
  // Handles both quoted and unquoted descriptions
  const regex = /\[([^\]]+)\],\s*(?:'([^']+)'|([^;]+))\.?\s*;;/g;
  const clauses: Clause[] = [];

  let match;
  while ((match = regex.exec(cleanInput)) !== null) {
    let section = match[1]?.trim();
    // Get description from either quoted (match[2]) or unquoted (match[3]) capture group
    let summary = (match[2] || match[3])?.trim();

    if (section && summary) {
      // Clean up section: remove quotes
      section = section
        .replace(/^['"]/, "") // Remove leading quote
        .replace(/['"]$/, "") // Remove trailing quote
        .trim();

      // Clean up summary: remove leading/trailing brackets and quotes
      summary = summary
        .replace(/^\[['"]?/, "") // Remove [' or [" at start
        .replace(/['"]?\]$/, "") // Remove '] or "] at end
        .replace(/['"]\]?\\"?$/, "") // Remove trailing quotes and escaped quotes
        .replace(/^\["?/, "") // Remove [" at start
        .trim();

      clauses.push({
        section,
        summary,
      });
    }
  }

  return clauses;
}

// Helper function to parse contract review issues
export function parseReviewIssues(input: string): ReviewIssue[] {
  // Remove escaped quotes at the beginning and end if present
  let cleanInput = input.trim();
  if (cleanInput.startsWith('\\"') && cleanInput.endsWith('\\"')) {
    cleanInput = cleanInput.slice(2, -2);
  } else if (cleanInput.startsWith('"') && cleanInput.endsWith('"')) {
    cleanInput = cleanInput.slice(1, -1);
  }

  // Regex to match: [Section], [Issue], [Recommendation];;
  const regex = /\[([^\]]+)\],\s*\[([^\]]+)\],\s*\[([^\]]+)\]\.?\s*;;/g;
  const issues: ReviewIssue[] = [];

  let match;
  while ((match = regex.exec(cleanInput)) !== null) {
    let section = match[1]?.trim();
    let issue = match[2]?.trim();
    let recommendation = match[3]?.trim();

    if (section && issue && recommendation) {
      // Clean up section, issue, and recommendation: remove quotes
      section = section
        .replace(/^['"]/, "") // Remove leading quote
        .replace(/['"]$/, "") // Remove trailing quote
        .trim();

      issue = issue.replace(/^['"]/, "").replace(/['"]$/, "").trim();

      recommendation = recommendation
        .replace(/^['"]/, "")
        .replace(/['"]$/, "")
        .trim();

      issues.push({
        section,
        issue,
        recommendation,
      });
    }
  }

  return issues;
}

// Contract type definition
export type Contract = {
  id: string;
  name: string;
  uploadDate: string;
  status: "uploaded" | "processing" | "completed" | "failed";
  analyzed?: boolean;
  fileContent?: string;
  summary?: {
    jobTitle: string;
    employer: string;
    salary: string;
    workingHours: string;
    leaveDays: string;
    noticePeriod: string;
    keyTerms: string[];
  };
  parsedClauses?: Clause[];
  rawSummary?: string;
  hasReview?: boolean;
  reviewIssues?: ReviewIssue[];
  rawReview?: string;
  comparedWith?: string[];
  comparisons?: {
    [contractId: string]: { insights?: string[]; recommendation?: string };
  };
};

// Constants from environment variables
export const BACKEND_BASE_URL =
  import.meta.env.VITE_BACKEND_BASE_URL || "https://api.legalens.org";
export const UPLOAD_CONTRACT_API =
  import.meta.env.VITE_UPLOAD_CONTRACT_API ||
  "https://api.legalens.org/upload-contract";

export interface ContractState {
  // State
  contracts: Contract[];
  selectedContract: Contract | null;
  activeTab: string;
  comparisonContract: string;

  // Actions
  setContracts: (contracts: Contract[]) => void;
  setSelectedContract: (contract: Contract | null) => void;
  setActiveTab: (tab: string) => void;
  setComparisonContract: (contractId: string) => void;
  loadContractsFromStorage: () => void;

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
  activeTab: "summary",
  comparisonContract: "",

  // Simple setters
  setContracts: (contracts: Contract[]) => set({ contracts }),

  setSelectedContract: (contract: Contract | null) =>
    set({ selectedContract: contract }),

  setActiveTab: (tab: string) => set({ activeTab: tab }),

  setComparisonContract: (contractId: string) =>
    set({ comparisonContract: contractId }),

  // Load contracts from localStorage
  loadContractsFromStorage: () => {
    const storedContracts = localStorage.getItem("legalens_contracts");
    if (storedContracts) {
      try {
        const contracts = JSON.parse(storedContracts);
        set({ contracts });
      } catch (error) {
        console.error("Failed to parse contracts from localStorage:", error);
      }
    }
  },

  // Upload contract
  handleUploadContract: async (file: File, userId: string) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("enable_ocr", "true");

    try {
      // Step 1: Upload contract
      // Note: FormData uploads need special handling - use raw fetch but with token
      const token = (await import("../../utils/tokenStorage")).getToken();
      const headers: HeadersInit = {
        "X-Cognito-User": userId || "guest_user",
      };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`${UPLOAD_CONTRACT_API}/contract/upload`, {
        method: "POST",
        headers,
        credentials: token ? "same-origin" : "include",
        body: formData,
      });

      const raw = await response.text();
      if (!response.ok) {
        console.error("Upload error response:", raw);
        let parsed;
        try {
          parsed = JSON.parse(raw);
        } catch {}
        throw new Error(parsed?.message || "Upload failed");
      }

      const data = JSON.parse(raw);

      // Step 2: Save the uploaded contract in state with file content
      const newContract: Contract = {
        id: data.extract_id || Date.now().toString(),
        name: data.metadata?.file_name || file.name,
        uploadDate: data.created_at || new Date().toISOString(),
        status: "uploaded",
        analyzed: false,
        fileContent: data.content?.text || "", // Store the extracted text content
      };

      const { contracts } = get();
      const updatedContracts = [...contracts, newContract];
      set({ contracts: updatedContracts });
      localStorage.setItem(
        "legalens_contracts",
        JSON.stringify(updatedContracts)
      );

      console.log("✅ Upload complete");
    } catch (err: any) {
      console.error("❌ Upload failed:", err);
      alert(`Upload failed: ${err.message}`);
    }
  },

  // Analyze contract
  handleAnalyzeContract: async (contractId: string) => {
    // Step 1: mark the contract as processing
    const { contracts } = get();
    const processingContracts = contracts.map((c) =>
      c.id === contractId ? { ...c, status: "processing" as const } : c
    );
    set({ contracts: processingContracts });
    localStorage.setItem(
      "legalens_contracts",
      JSON.stringify(processingContracts)
    );

    try {
      // Step 2: call your Django API
      const response = await apiPost<{ result: any }>(
        "/contract-analysis/get_analysis/",
        {
          extract_id: contractId,
          analysis_type: "summary",
        }
      );

      if (!response.ok || !response.data) {
        console.error("Backend error:", response.error);
        throw new Error(response.error || "Analysis request failed");
      }

      const data = response.data;

      // Parse the raw summary result into structured clauses
      const rawSummary =
        typeof data.result === "string"
          ? data.result
          : typeof data === "string"
          ? data
          : JSON.stringify(data.result || data);
      const parsedClauses = parseContractClauses(rawSummary);

      // Step 3: update the contract with the backend result
      const { contracts: currentContracts } = get();
      const completedContracts = currentContracts.map((c) =>
        c.id === contractId
          ? {
              ...c,
              status: "completed" as const,
              analyzed: true,
              rawSummary: rawSummary,
              parsedClauses: parsedClauses,
              summary: data.result || data,
            }
          : c
      );
      set({ contracts: completedContracts });
      localStorage.setItem(
        "legalens_contracts",
        JSON.stringify(completedContracts)
      );
    } catch (err: any) {
      console.error("Error during contract analysis:", err);
      const { contracts: currentContracts } = get();
      const failedContracts = currentContracts.map((c) =>
        c.id === contractId ? { ...c, status: "failed" as const } : c
      );
      set({ contracts: failedContracts });
      localStorage.setItem(
        "legalens_contracts",
        JSON.stringify(failedContracts)
      );
      alert(`Analysis failed: ${err.message}`);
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
      "legalens_contracts",
      JSON.stringify(updatedContracts)
    );

    if (selectedContract?.id === contractId) {
      set({ selectedContract: { ...selectedContract, ...updatedContract } });
    }
  },

  // Generate review
  handleGenerateReview: async (contractId: string) => {
    try {
      const response = await apiPost<{ result: any }>(
        "/contract-analysis/get_analysis/",
        {
          extract_id: contractId,
          analysis_type: "review",
        }
      );

      if (!response.ok || !response.data) {
        throw new Error(response.error || "Failed to generate review");
      }

      const data = response.data;

      // Parse the raw review result into structured issues
      const rawReview =
        typeof data.result === "string"
          ? data.result
          : typeof data === "string"
          ? data
          : JSON.stringify(data.result || data);
      const reviewIssues = parseReviewIssues(rawReview);

      const { contracts } = get();
      const updatedContracts = contracts.map((c) =>
        c.id === contractId
          ? {
              ...c,
              hasReview: true,
              rawReview: rawReview,
              reviewIssues: reviewIssues,
            }
          : c
      );
      set({ contracts: updatedContracts });
      localStorage.setItem(
        "legalens_contracts",
        JSON.stringify(updatedContracts)
      );
    } catch (err: any) {
      console.error("Review generation failed:", err);
      alert(`Review generation failed: ${err.message}`);
    }
  },

  // Unlock comparison
  handleUnlockComparison: async (contractId1: string, contractId2: string) => {
    try {
      const response = await apiPost<{ result: any }>(
        "/contract-analysis/get_comparison/",
        {
          extract_1_id: contractId1,
          extract_2_id: contractId2,
        }
      );

      if (!response.ok || !response.data) {
        throw new Error(response.error || "Failed to generate comparison");
      }

      const data = response.data;

      const { contracts } = get();
      const comparisonResult = data.result || data;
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
      set({ contracts: updatedContracts });
      localStorage.setItem(
        "legalens_contracts",
        JSON.stringify(updatedContracts)
      );
    } catch (err: any) {
      console.error("Comparison generation failed:", err);
      alert(`Comparison failed: ${err.message}`);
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
});
