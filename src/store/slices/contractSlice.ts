import type { StateCreator } from "zustand";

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
  hasReview?: boolean;
  riskAssessment?: {
    overallRisk: "low" | "medium" | "high";
    issues: Array<{
      severity: "low" | "medium" | "high";
      clause: string;
      issue: string;
      suggestion: string;
    }>;
  };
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

  // Upload contract with analysis
  handleUploadContract: async (file: File, userId: string) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("enable_ocr", "true");

    try {
      // Step 1: Upload contract
      const response = await fetch(`${UPLOAD_CONTRACT_API}/contract/upload`, {
        method: "POST",
        headers: {
          "X-Cognito-User": userId || "guest_user",
        },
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

      // Step 3: Kick off analysis immediately
      const analysisResp = await fetch(
        `${BACKEND_BASE_URL}/contract-analysis/get_analysis/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            extract_id: newContract.id,
            analysis_type: "summary",
          }),
        }
      );

      const analysisRaw = await analysisResp.text();
      if (!analysisResp.ok) {
        console.error("Analysis failed:", analysisRaw);
        throw new Error("Analysis request failed");
      }

      const analysisData = JSON.parse(analysisRaw);

      // Step 4: Update contract with results
      const { contracts: currentContracts } = get();
      const finalContracts = currentContracts.map((c) =>
        c.id === newContract.id
          ? {
              ...c,
              status: "completed" as const,
              analyzed: true,
              summary: analysisData.result,
            }
          : c
      );
      set({ contracts: finalContracts });
      localStorage.setItem(
        "legalens_contracts",
        JSON.stringify(finalContracts)
      );

      console.log("✅ Upload + Analysis complete");
    } catch (err: any) {
      console.error("❌ Upload/analysis failed:", err);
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
      const response = await fetch(
        `${BACKEND_BASE_URL}/contract-analysis/get_analysis/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            extract_id: contractId,
            analysis_type: "summary",
          }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        console.error("Backend error:", error);
        throw new Error(error.error || "Analysis request failed");
      }

      const data = await response.json();

      // Step 3: update the contract with the backend result
      const { contracts: currentContracts } = get();
      const completedContracts = currentContracts.map((c) =>
        c.id === contractId
          ? {
              ...c,
              status: "completed" as const,
              analyzed: true,
              summary: data.result,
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
      const response = await fetch(
        `${BACKEND_BASE_URL}/contract-analysis/get_analysis/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            extract_id: contractId,
            analysis_type: "review",
          }),
        }
      );

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to generate review");
      }

      const data = await response.json();

      const { contracts } = get();
      const updatedContracts = contracts.map((c) =>
        c.id === contractId
          ? { ...c, hasReview: true, riskAssessment: data.result }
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
      const response = await fetch(
        `${BACKEND_BASE_URL}/contract-analysis/get_comparison/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            extract_1_id: contractId1,
            extract_2_id: contractId2,
          }),
        }
      );

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to generate comparison");
      }

      const data = await response.json();

      const { contracts } = get();
      const updatedContracts = contracts.map((c) => {
        if (c.id === contractId1) {
          return {
            ...c,
            comparedWith: [...(c.comparedWith || []), contractId2],
            comparisons: {
              ...(c.comparisons || {}),
              [contractId2]: data.result,
            },
          };
        }
        if (c.id === contractId2) {
          return {
            ...c,
            comparedWith: [...(c.comparedWith || []), contractId1],
            comparisons: {
              ...(c.comparisons || {}),
              [contractId1]: data.result,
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
