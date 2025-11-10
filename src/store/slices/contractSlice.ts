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
    [contractId: string]: {
      insights?: string[];
      recommendation?: string;
      rawResult?: string;
      parsedItems?: ComparisonItem[];
    };
  };
};

// Helper function to parse contract comparison results
export function parseComparisonItems(input: string): ComparisonItem[] {
  // Remove escaped quotes at the beginning and end if present
  let cleanInput = input.trim();
  if (cleanInput.startsWith('\\"') && cleanInput.endsWith('\\"')) {
    cleanInput = cleanInput.slice(2, -2);
  } else if (cleanInput.startsWith('"') && cleanInput.endsWith('"')) {
    cleanInput = cleanInput.slice(1, -1);
  }

  console.log(
    "Parsing comparison input (first 300 chars):",
    cleanInput.substring(0, 300)
  );

  const items: ComparisonItem[] = [];

  // Try to parse as JSON array first (most reliable)
  try {
    // Check if the entire input is a valid JSON array
    if (cleanInput.startsWith("[") && cleanInput.endsWith("]")) {
      const parsed = JSON.parse(cleanInput);
      if (Array.isArray(parsed)) {
        // Check if it's an array of arrays (proper format)
        if (parsed.length > 0 && Array.isArray(parsed[0])) {
          parsed.forEach((item, index) => {
            if (Array.isArray(item) && item.length >= 3) {
              items.push({
                section: String(item[0] || "").trim(),
                contract1: String(item[1] || "").trim(),
                contract2: String(item[2] || "").trim(),
              });
              console.log(`Parsed item ${index + 1}:`, {
                section: item[0],
                contract1: String(item[1]).substring(0, 50) + "...",
                contract2: String(item[2]).substring(0, 50) + "...",
              });
            }
          });
          console.log("Total parsed items (JSON array):", items.length);
          return items;
        }
      }
    }
  } catch (e) {
    console.log("Not a JSON array, trying pattern matching...");
  }

  // Fallback: Split by ;; to get individual comparison items
  const parts = cleanInput.split(";;").filter((p) => p.trim().length > 0);

  for (const part of parts) {
    const trimmedPart = part.trim();
    if (!trimmedPart) continue;

    // Try parsing as JSON array first
    try {
      const parsed = JSON.parse(trimmedPart);
      if (Array.isArray(parsed) && parsed.length >= 3) {
        items.push({
          section: String(parsed[0] || "").trim(),
          contract1: String(parsed[1] || "").trim(),
          contract2: String(parsed[2] || "").trim(),
        });
        console.log(`Parsed item ${items.length}:`, {
          section: parsed[0],
          contract1: String(parsed[1]).substring(0, 50) + "...",
          contract2: String(parsed[2]).substring(0, 50) + "...",
        });
        continue;
      }
    } catch (e) {
      // Not JSON, continue with bracket matching
    }

    // Match pattern: [Section], [Description1], [Description2]
    // Using a more robust approach: find the first [, then find matching ], repeat
    const brackets: { start: number; end: number; content: string }[] = [];
    let depth = 0;
    let start = -1;

    for (let i = 0; i < trimmedPart.length; i++) {
      if (trimmedPart[i] === "[") {
        if (depth === 0) {
          start = i;
        }
        depth++;
      } else if (trimmedPart[i] === "]") {
        depth--;
        if (depth === 0 && start !== -1) {
          brackets.push({
            start,
            end: i,
            content: trimmedPart.substring(start + 1, i),
          });
          start = -1;
        }
      }
    }

    if (brackets.length >= 3) {
      let section = brackets[0]?.content.trim() || "";
      let contract1 = brackets[1]?.content.trim() || "";
      let contract2 = brackets[2]?.content.trim() || "";

      // Clean up quotes
      section = section.replace(/^['"]/, "").replace(/['"]$/, "").trim();
      contract1 = contract1.replace(/^['"]/, "").replace(/['"]$/, "").trim();
      contract2 = contract2.replace(/^['"]/, "").replace(/['"]$/, "").trim();

      if (section && contract1 && contract2) {
        items.push({
          section,
          contract1,
          contract2,
        });

        console.log(`Parsed item ${items.length}:`, {
          section,
          contract1: contract1.substring(0, 50) + "...",
          contract2: contract2.substring(0, 50) + "...",
        });
      }
    } else {
      console.warn(
        "Could not parse part (found " + brackets.length + " brackets):",
        trimmedPart.substring(0, 100)
      );
    }
  }

  console.log("Total parsed items:", items.length);
  return items;
}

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

  // Fetch contracts from backend API
  fetchContractsFromBackend: async (userId: string) => {
    try {
      console.log("[Contracts] Fetching contracts for user:", userId);
      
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
        console.error("[Contracts] Failed to fetch contracts:", response.error);
        // Fall back to localStorage if API fails
        get().loadContractsFromStorage();
        return;
      }

      console.log("[Contracts] Fetched", response.data.extracts?.length || 0, "contracts from backend");

      // Map backend response to frontend Contract type
      const contracts: Contract[] = (response.data.extracts || []).map((extract) => ({
        id: extract.id,
        name: extract.metadata.file_name,
        uploadDate: extract.created_at || new Date().toISOString(),
        status: extract.metadata.analysed ? "completed" : "uploaded",
        analyzed: extract.metadata.analysed,
        hasReview: extract.metadata.is_upgraded,
        fileContent: "", // Will be loaded when viewing the contract
      }));

      // Update state and save to localStorage as backup
      set({ contracts });
      localStorage.setItem("legalens_contracts", JSON.stringify(contracts));
      
      console.log("[Contracts] Successfully loaded contracts from backend");
    } catch (error) {
      console.error("[Contracts] Error fetching contracts from backend:", error);
      // Fall back to localStorage if there's an error
      get().loadContractsFromStorage();
    }
  },

  // Fetch full contract details including content, summary, and review
  fetchContractDetails: async (contractId: string) => {
    try {
      console.log("[Contract Details] Fetching details for contract:", contractId);
      
      const { contracts } = get();
      const contract = contracts.find((c) => c.id === contractId);
      
      if (!contract) {
        console.error("[Contract Details] Contract not found in store");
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
        console.log("[Contract Details] Fetched extract details");
        
        const updatedContract: Partial<Contract> = {
          fileContent: extractResponse.data.content?.text || "",
          analyzed: extractResponse.data.metadata?.analysed || false,
          hasReview: extractResponse.data.metadata?.is_upgraded || false,
        };

        // Step 2: Fetch summary if analyzed
        if (extractResponse.data.metadata?.analysed) {
          console.log("[Contract Details] Fetching summary analysis...");
          const summaryResponse = await apiPost<{ result: any }>(
            "/contract-analysis/get_analysis/",
            {
              extract_id: contractId,
              analysis_type: "summary",
            }
          );

          if (summaryResponse.ok && summaryResponse.data) {
            console.log("[Contract Details] Fetched summary");
            updatedContract.summary = summaryResponse.data.result;
            updatedContract.status = "completed";
          }
        }

        // Step 3: Fetch review if upgraded
        if (extractResponse.data.metadata?.is_upgraded) {
          console.log("[Contract Details] Fetching review analysis...");
          const reviewResponse = await apiPost<{ result: any }>(
            "/contract-analysis/get_analysis/",
            {
              extract_id: contractId,
              analysis_type: "review",
            }
          );

          if (reviewResponse.ok && reviewResponse.data) {
            console.log("[Contract Details] Fetched review");
            updatedContract.riskAssessment = reviewResponse.data.result;
          }
        }

        // Update contract in store
        const updatedContracts = contracts.map((c) =>
          c.id === contractId ? { ...c, ...updatedContract } : c
        );
        
        set({ 
          contracts: updatedContracts,
          selectedContract: updatedContracts.find((c) => c.id === contractId) || null
        });
        
        localStorage.setItem("legalens_contracts", JSON.stringify(updatedContracts));
        console.log("[Contract Details] Successfully loaded all contract details");
      }
    } catch (error) {
      console.error("[Contract Details] Error fetching contract details:", error);
    }
  },

  // Upload contract with analysis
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

      // Step 3: Kick off analysis immediately
      const analysisResp = await apiPost<{ result: any }>(
        "/contract-analysis/get_analysis/",
        {
          extract_id: newContract.id,
          analysis_type: "summary",
        }
      );

      if (!analysisResp.ok || !analysisResp.data) {
        console.error("Analysis failed:", analysisResp.error);
        throw new Error(analysisResp.error || "Analysis request failed");
      }

      const analysisData = analysisResp.data;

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

      // Step 3: update the contract with the backend result
      const { contracts: currentContracts } = get();
      const completedContracts = currentContracts.map((c) =>
        c.id === contractId
          ? {
              ...c,
              status: "completed" as const,
              analyzed: true,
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

      const { contracts } = get();
      const updatedContracts = contracts.map((c) =>
        c.id === contractId
          ? { ...c, hasReview: true, riskAssessment: data.result || data }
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
      const rawResult = data.result || data;

      // Parse the comparison result
      const parsedItems =
        typeof rawResult === "string" ? parseComparisonItems(rawResult) : [];

      const comparisonResult = {
        rawResult: rawResult,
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
