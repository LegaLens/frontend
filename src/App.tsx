import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, Navigate } from 'react-router-dom';
import { Home } from './components/Home';
import { SignUp } from './components/SignUp';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { ContractAnalysis } from './components/ContractAnalysis';
import { Toaster } from './components/ui/sonner';

export const BACKEND_BASE_URL =
  window.location.hostname === "legalens.org"
    ? "https://api.legalens.org"
    : "http://localhost:8080";

export const UPLOAD_CONTRACT_API = "https://api.legalens.org/upload-contract";



export type User = { id: string; email: string; name: string };

export type Contract = {
  id: string;
  name: string;
  uploadDate: string;
  status: 'uploaded' | 'processing' | 'completed' | 'failed';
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
    overallRisk: 'low' | 'medium' | 'high';
    issues: Array<{
      severity: 'low' | 'medium' | 'high';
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

export default function App() {
  // Router lives here so main can stay unchanged
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

// Everything below is your existing logic, now safely under the router
function AppRoutes() {
  const [user, setUser] = useState<User | null>(null);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    const storedUser = localStorage.getItem('legalens_user');
    const storedContracts = localStorage.getItem('legalens_contracts');

    if (storedUser) {
      setUser(JSON.parse(storedUser));

      const publicPaths = ["/", "/login", "/signup"];
      const currentPath = window.location.pathname;

      // Only redirect if the user is on a non-public page
      if (!publicPaths.includes(currentPath)) {
        navigate("/dashboard", { replace: true });
      }
    }

    if (storedContracts) {
      setContracts(JSON.parse(storedContracts));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const handleLogin = () => {
    window.location.href = "https://api.legalens.org/account-service/account-service/login";
  };

  const handleSignup = () => {
    window.location.href = "https://api.legalens.org/account-service/account-service/signup";
  };

  const handleLogout = () => {
    setUser(null);
    setContracts([]);
    localStorage.removeItem('legalens_user');
    localStorage.removeItem('legalens_contracts');
    navigate('/');
  };

  const handleUpdateProfile = (name: string, email: string) => {
    if (!user) return;
    const updatedUser = { ...user, name, email };
    setUser(updatedUser);
    localStorage.setItem('legalens_user', JSON.stringify(updatedUser));
  };

  const handleUploadContract = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('enable_ocr', 'true');

    try {
      const response = await fetch(`${UPLOAD_CONTRACT_API}/contract/upload`, {
        method: 'POST',
        headers: {
          'X-Cognito-User': user?.id || 'guest_user',
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('Upload error response:', error);
        throw new Error(error.message || 'Upload failed');
      }

      const data = await response.json();

      const newContract: Contract = {
        id: data.extract_id || Date.now().toString(),
        name: data.metadata.file_name,
        uploadDate: data.created_at,
        status: 'uploaded',
        analyzed: data.metadata.analysed,
        fileContent: data.content?.text || '',
      };

      setContracts(prev => {
        const updated = [...prev, newContract];
        localStorage.setItem('legalens_contracts', JSON.stringify(updated));
        return updated;
      });

      console.log('✅ Upload successful:', data);
    } catch (err: any) {
      console.error('❌ Upload failed:', err);
      alert(`Upload failed: ${err.message}`);
    }
  };


  const handleAnalyzeContract = async (contractId: string) => {
    // Step 1: mark the contract as processing
    setContracts(prev => {
      const updated = prev.map(c =>
        c.id === contractId ? { ...c, status: "processing" as const } : c
      );
      localStorage.setItem("legalens_contracts", JSON.stringify(updated));
      return updated;
    });

    try {
      // Step 2: call your Django API
      const response = await fetch(`${BACKEND_BASE_URL}/contract-analysis/get_analysis/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          extract_id: contractId,
          analysis_type: "summary",
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        console.error("Backend error:", error);
        throw new Error(error.error || "Analysis request failed");
      }

      const data = await response.json();

      // Step 3: update the contract with the backend result
      setContracts(prev => {
        const updated = prev.map(c =>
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
      setContracts(prev => {
        const updated = prev.map(c =>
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
    setContracts(prev => {
      const updated = prev.map(c => (c.id === contractId ? { ...c, ...updatedContract } : c));
      localStorage.setItem('legalens_contracts', JSON.stringify(updated));
      return updated;
    });
    if (selectedContract?.id === contractId) {
      setSelectedContract(prev => (prev ? { ...prev, ...updatedContract } : null));
    }
  };

  const handleGenerateReview = async (contractId: string) => {
    try {
      const response = await fetch(`${BACKEND_BASE_URL}/contract-analysis/get_analysis/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          extract_id: contractId,
          analysis_type: "review",
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to generate review");
      }

      const data = await response.json();

      setContracts(prev => {
        const updated = prev.map(c =>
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

  const handleUnlockComparison = async (contractId1: string, contractId2: string) => {
    try {
      const response = await fetch(`${BACKEND_BASE_URL}/contract-analysis/get_comparison/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          extract_1_id: contractId1,
          extract_2_id: contractId2,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to generate comparison");
      }

      const data = await response.json();

      setContracts(prev => {
        const updated = prev.map(c => {
          if (c.id === contractId1) {
            return {
              ...c,
              comparedWith: [...(c.comparedWith || []), contractId2],
              comparisons: { ...(c.comparisons || {}), [contractId2]: data.result },
            };
          }
          if (c.id === contractId2) {
            return {
              ...c,
              comparedWith: [...(c.comparedWith || []), contractId1],
              comparisons: { ...(c.comparisons || {}), [contractId1]: data.result },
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
          element={<Home onGetStarted={handleSignup} onLogin={handleLogin} />}
        />

        {/* Protected */}
        <Route
          path="/dashboard"
          element={
            user ? (
              <Dashboard
                user={user}
                contracts={contracts}
                onLogout={handleLogout}
                onUpdateProfile={handleUpdateProfile}
                onUploadContract={handleUploadContract}
                onAnalyzeContract={handleAnalyzeContract}
                onViewAnalysis={handleViewAnalysis}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="/analysis/:id"
          element={
            user && selectedContract ? (
              <ContractAnalysis
                contract={selectedContract}
                contracts={contracts.filter(c => c.status === 'completed' && c.id !== selectedContract.id)}
                user={user}
                onBack={() => navigate('/dashboard')}
                onUnlockReview={handleUnlockReview}
                onGenerateReview={handleGenerateReview}
                onUnlockComparison={handleUnlockComparison}
              />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
