import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate,
  Navigate,
} from "react-router-dom";
import { Home } from "./components/Home";
import { Dashboard } from "./components/Dashboard";
import { ContractAnalysis } from "./components/ContractAnalysis";
import { Toaster } from "./components/ui/sonner";
import { useAuth, useContract } from "./store";
import type { User } from "./store/slices/authSlice";
import type { Contract } from "./store/slices/contractSlice";
import { apiPost } from "./utils/apiClient";

// Types
export type { User, Contract };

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
    isAuthLoading,
    login,
    handleLogin,
    handleLogout,
    handleUpdateProfile,
    handleLoginWithNavigate,
    initializeAuth,
  } = useAuth();

  const {
    contracts,
    selectedContract,
    setContracts,
    loadContractsFromStorage,
    handleUploadContract,
    handleAnalyzeContract,
    handleUnlockReview,
    handleGenerateReview,
    handleUnlockComparison,
    handleViewAnalysis,
  } = useContract();

  const navigate = useNavigate();

  // Check for OAuth callback parameters on any route and redirect to /auth/callback
  // This must run first to handle OAuth redirects from backend before auth initialization
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code") || params.get("id_token");
    
    // If we have OAuth callback parameters but we're not on /auth/callback, redirect there
    if (code && window.location.pathname !== "/auth/callback") {
      navigate(`/auth/callback?${window.location.search}`, { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    const init = async () => {
      await initializeAuth(navigate);
    };
    init();
  }, [initializeAuth, navigate]);

  // Load contracts from localStorage on mount
  useEffect(() => {
    loadContractsFromStorage();
  }, [loadContractsFromStorage]);

  // Wrapper functions to match expected signatures
  const onUploadContract = (file: File) =>
    handleUploadContract(file, user?.id || "guest_user");
  const onViewAnalysis = (contract: Contract) =>
    handleViewAnalysis(contract, navigate);

  // Show loading screen while auth is initializing
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
          <p className="text-stone-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <Toaster />

      <Routes>
        {/* Public */}
        <Route
          path="/"
          element={
            user ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Home
                onGetStarted={() => handleLoginWithNavigate(navigate)}
                onLogin={() => handleLoginWithNavigate(navigate)}
              />
            )
          }
        />
        <Route
          path="/auth/callback"
          element={<AuthCallback onLogin={login} />}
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
                onUploadContract={onUploadContract}
                onAnalyzeContract={handleAnalyzeContract}
                onViewAnalysis={onViewAnalysis}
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

function AuthCallback({ onLogin }: { onLogin: (user: User, token?: string) => void }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState<string>("Checking authorization code...");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code") || params.get("id_token");

    if (!code) {
      navigate("/");
      return;
    }

    setStatus("Exchanging token with backend...");

    // Step: Exchange Cognito token/code for user info and token
    apiPost<{ user: User; token?: string }>("/account-service/verify_token", {
      token: code,
    })
      .then((response) => {
        if (response.ok && response.data) {
          const { user, token } = response.data;
          
          setStatus("Login successful! Redirecting...");
          
          // Update auth state (this also stores in localStorage)
          onLogin(user, token);
          
          // Redirect to dashboard
          navigate("/dashboard");
        } else {
          setStatus(`Authentication failed: ${response.error || "Unknown error"}`);
          setTimeout(() => navigate("/"), 3000);
        }
      })
      .catch((error) => {
        setStatus(`Error: ${error.message || "Unknown error"}`);
        setTimeout(() => navigate("/"), 3000);
      });
  }, [navigate, onLogin]);

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
        <p className="text-stone-600 mb-2">{status}</p>
      </div>
    </div>
  );
}
