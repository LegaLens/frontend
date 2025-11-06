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
import { useAuth, useContract } from "./store";
import type { User } from "./store/slices/authSlice";
import type { Contract } from "./store/slices/contractSlice";
import { BACKEND_BASE_URL } from "./store/slices/contractSlice";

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
  const location = useLocation();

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
