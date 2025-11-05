import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate,
  useLocation,
  Navigate,
} from "react-router-dom";
import { Home } from "./components/Home";
import { Dashboard } from "./components/Dashboard";
import { ContractAnalysis } from "./components/ContractAnalysis";
import { BasicLogin } from "./components/BasicLogin";
import { Toaster } from "./components/ui/sonner";
import { useAuth } from "./store";
import { User } from "./store/slices/authSlice";

// Constants from environment variables
export const BACKEND_BASE_URL =
  import.meta.env.VITE_BACKEND_BASE_URL || "https://api.legalens.org";
export const UPLOAD_CONTRACT_API =
  import.meta.env.VITE_UPLOAD_CONTRACT_API ||
  "https://api.legalens.org/upload-contract";

// Types
export type { User };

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
    [contractId: string]: { insights: string[]; recommendation: string };
  };
};

// Main App Component
export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

// App Routes Component
function AppRoutes() {
  // State management
  const {
    user,
    handleLogin,
    handleLogout,
    handleUpdateProfile,
    handleLoginWithNavigate,
    initializeAuth,
  } = useAuth();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(
    null
  );

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const init = async () => {
      await initializeAuth(navigate);
    };
    init();
  }, [initializeAuth, navigate]);

  const handleUploadContract = async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("enable_ocr", "true");

    try {
      // Step 1: Upload contract
      const response = await fetch(`${UPLOAD_CONTRACT_API}/contract/upload`, {
        method: "POST",
        headers: {
          "X-Cognito-User": user?.id || "guest_user",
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

      // Step 2: Save the uploaded contract in state
      const newContract: Contract = {
        id: data.extract_id || Date.now().toString(),
        name: data.metadata?.file_name || file.name,
        uploadDate: data.created_at || new Date().toISOString(),
        status: "uploaded",
        analyzed: false,
      };

      setContracts((prev) => {
        const updated = [...prev, newContract];
        localStorage.setItem("legalens_contracts", JSON.stringify(updated));
        return updated;
      });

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
      setContracts((prev) => {
        const updated = prev.map((c) =>
          c.id === newContract.id
            ? {
                ...c,
                status: "completed" as const,
                analyzed: true,
                summary: analysisData.result,
              }
            : c
        );
        localStorage.setItem("legalens_contracts", JSON.stringify(updated));
        return updated;
      });

      console.log("✅ Upload + Analysis complete");
    } catch (err: any) {
      console.error("❌ Upload/analysis failed:", err);
      alert(`Upload failed: ${err.message}`);
    }
  };

  const handleAnalyzeContract = async (contractId: string) => {
    // Step 1: mark the contract as processing
    setContracts((prev) => {
      const updated = prev.map((c) =>
        c.id === contractId ? { ...c, status: "processing" as const } : c
      );
      localStorage.setItem("legalens_contracts", JSON.stringify(updated));
      return updated;
    });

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
      setContracts((prev) => {
        const updated = prev.map((c) =>
          c.id === contractId
            ? {
                ...c,
                status: "completed" as const,
                analyzed: true,
                summary: data.result,
              }
            : c
        );
        localStorage.setItem("legalens_contracts", JSON.stringify(updated));
        return updated;
      });
    } catch (err: any) {
      console.error("Error during contract analysis:", err);
      setContracts((prev) => {
        const updated = prev.map((c) =>
          c.id === contractId ? { ...c, status: "failed" as const } : c
        );
        localStorage.setItem("legalens_contracts", JSON.stringify(updated));
        return updated;
      });
      alert(`Analysis failed: ${err.message}`);
    }
  };

  const handleUnlockReview = (contractId: string) => {
    const updatedContract = { hasReview: true };
    setContracts((prev) => {
      const updated = prev.map((c) =>
        c.id === contractId ? { ...c, ...updatedContract } : c
      );
      localStorage.setItem("legalens_contracts", JSON.stringify(updated));
      return updated;
    });
    if (selectedContract?.id === contractId) {
      setSelectedContract((prev) =>
        prev ? { ...prev, ...updatedContract } : null
      );
    }
  };

  const handleGenerateReview = async (contractId: string) => {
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

      setContracts((prev) => {
        const updated = prev.map((c) =>
          c.id === contractId
            ? { ...c, hasReview: true, riskAssessment: data.result }
            : c
        );
        localStorage.setItem("legalens_contracts", JSON.stringify(updated));
        return updated;
      });
    } catch (err: any) {
      console.error("Review generation failed:", err);
      alert(`Review generation failed: ${err.message}`);
    }
  };

  const handleViewAnalysis = (contract: Contract) => {
    setSelectedContract(contract);
    navigate(`/analysis/${contract.id}`);
  };

  const handleUnlockComparison = async (
    contractId1: string,
    contractId2: string
  ) => {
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

      setContracts((prev) => {
        const updated = prev.map((c) => {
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
        localStorage.setItem("legalens_contracts", JSON.stringify(updated));
        return updated;
      });
    } catch (err: any) {
      console.error("Comparison generation failed:", err);
      alert(`Comparison failed: ${err.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <Toaster />

      <Routes>
        {/* Public */}
        <Route
          path="/"
          element={
            <Home
              onGetStarted={() => handleLoginWithNavigate(navigate)}
              onLogin={() => handleLoginWithNavigate(navigate)}
              isBasicAuth={(import.meta as any).env?.VITE_AUTH_MODE === "basic"}
            />
          }
        />
        <Route path="/login" element={<BasicLogin />} />
        <Route
          path="/auth/callback"
          element={<AuthCallback onLogin={handleLogin} />}
        />

        {/* Protected */}
        <Route
          path="/dashboard"
          element={
            user ? (
              <Dashboard
                contracts={contracts}
                onLogout={() => handleLogout(setContracts, navigate)}
                onUpdateProfile={handleUpdateProfile}
                onUploadContract={handleUploadContract}
                onAnalyzeContract={handleAnalyzeContract}
                onViewAnalysis={handleViewAnalysis}
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />
        <Route
          path="/analysis/:id"
          element={
            user && selectedContract ? (
              <ContractAnalysis
                contract={selectedContract}
                contracts={contracts.filter(
                  (c) =>
                    c.status === "completed" && c.id !== selectedContract.id
                )}
                onBack={() => navigate("/dashboard")}
                onUnlockReview={handleUnlockReview}
                onGenerateReview={handleGenerateReview}
                onUnlockComparison={handleUnlockComparison}
              />
            ) : (
              <Navigate to="/" replace />
            )
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

function AuthCallback({ onLogin }: { onLogin: (user: User) => void }) {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code") || params.get("id_token");

    if (!code) {
      navigate("/");
      return;
    }

    // Step: Exchange Cognito token/code for user info
    fetch(`${BACKEND_BASE_URL}/account-service/verify_token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: code }),
    })
      .then((res) => res.json())
      .then((data) => {
        localStorage.setItem("legalens_user", JSON.stringify(data.user));
        onLogin(data.user);
        navigate("/dashboard");
      })
      .catch(() => {
        navigate("/");
      });
  }, [navigate, onLogin]);

  return <p>Authenticating...</p>;
}
