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

  // Load mock user from localStorage on mount (unchanged behavior)
  useEffect(() => {
    const storedUser = localStorage.getItem('legalens_user');
    const storedContracts = localStorage.getItem('legalens_contracts');

    if (storedUser) {
      setUser(JSON.parse(storedUser));
      // keep original flow: go to dashboard if user exists
      navigate('/dashboard', { replace: true });
    }
    if (storedContracts) {
      setContracts(JSON.parse(storedContracts));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogin = (email: string, password: string) => {
    const mockUser: User = { id: '1', email, name: email.split('@')[0] };
    setUser(mockUser);
    localStorage.setItem('legalens_user', JSON.stringify(mockUser));
    navigate('/dashboard');
  };

  const handleSignup = (name: string, email: string, password: string) => {
    const mockUser: User = { id: '1', email, name };
    setUser(mockUser);
    localStorage.setItem('legalens_user', JSON.stringify(mockUser));
    navigate('/dashboard');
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
      localStorage.setItem('legallens_contracts', JSON.stringify(updated));
      return updated;
    });
    if (selectedContract?.id === contractId) {
      setSelectedContract(prev => (prev ? { ...prev, ...updatedContract } : null));
    }
  };

  const handleGenerateReview = (contractId: string) => {
    const reviewData = {
      riskAssessment: {
        overallRisk: 'medium' as const,
        issues: [
          {
            severity: 'high' as const,
            clause: 'Non-Compete Agreement',
            issue:
              'The 3-month non-compete period may be excessive for part-time work and could limit your employment opportunities.',
            suggestion:
              'Request to reduce non-compete period to 1 month or remove entirely for part-time positions.',
          },
          {
            severity: 'medium' as const,
            clause: 'Leave Entitlements',
            issue:
              'While 1 day per month is provided, there is no mention of statutory sick leave or public holiday compensation.',
            suggestion: 'Clarify sick leave policy and public holiday work compensation in writing.',
          },
          {
            severity: 'low' as const,
            clause: 'Transportation',
            issue: 'Contract requires you to provide own transportation without compensation.',
            suggestion: 'Consider negotiating a transport allowance, especially for late-night events.',
          },
        ],
      },
    };
    setContracts(prev => {
      const updated = prev.map(c => (c.id === contractId ? { ...c, ...reviewData } : c));
      localStorage.setItem('legallens_contracts', JSON.stringify(updated));
      return updated;
    });
    if (selectedContract?.id === contractId) {
      setSelectedContract(prev => (prev ? { ...prev, ...reviewData } : null));
    }
  };

  const handleViewAnalysis = (contract: Contract) => {
    setSelectedContract(contract);
    navigate(`/analysis/${contract.id}`);
  };

  const handleUnlockComparison = (contractId1: string, contractId2: string) => {
    const comparisonData = {
      insights: [
        'Contract B offers $2/hour more in base salary',
        'Contract A has better leave benefits (12 days vs 6 days annually)',
        'Contract B includes health insurance, Contract A does not',
        'Contract A has a shorter notice period (1 week vs 2 weeks)',
        'Both contracts include similar non-compete clauses',
      ],
      recommendation:
        'Based on the comparison, Contract B offers better overall compensation and benefits, but Contract A provides more flexibility with its shorter notice period. Consider your priorities: if financial security is key, choose Contract B. If flexibility matters more, Contract A may be better.',
    };

    setContracts(prev => {
      const updated = prev.map(c => {
        if (c.id === contractId1) {
          return {
            ...c,
            comparedWith: [...(c.comparedWith || []), contractId2],
            comparisons: { ...(c.comparisons || {}), [contractId2]: comparisonData },
          };
        }
        if (c.id === contractId2) {
          return {
            ...c,
            comparedWith: [...(c.comparedWith || []), contractId1],
            comparisons: { ...(c.comparisons || {}), [contractId1]: comparisonData },
          };
        }
        return c;
      });
      localStorage.setItem('legallens_contracts', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <Toaster />

      <Routes>
        {/* Public */}
        <Route
          path="/"
          element={<Home onGetStarted={() => navigate('/signup')} onLogin={() => navigate('/login')} />}
        />
        <Route
          path="/signup"
          element={
            <SignUp
              onSignup={handleSignup}
              onNavigateToLogin={() => navigate('/login')}
              onBack={() => navigate('/')}
            />
          }
        />
        <Route
          path="/login"
          element={
            <Login
              onLogin={handleLogin}
              onNavigateToSignup={() => navigate('/signup')}
              onBack={() => navigate('/')}
            />
          }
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
