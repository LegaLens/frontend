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
import { apiGet, apiPost } from "./utils/apiClient";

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

  // Check for authenticated session on mount
  // Check for authenticated Cognito session on mount
  useEffect(() => {
    const init = async () => {
      try {
        console.log("[Auth] Checking Cognito session at api.legalens.org...");
        const response = await apiGet<{ user?: User }>(`${import.meta.env.VITE_BACKEND_BASE_URL}/account-service/session`);

        if (response.ok && response.data?.user) {
          console.log("[Auth] Found authenticated session, user:", response.data.user.email);
          login(response.data.user);
          return;
        } else {
          console.log("[Auth] No valid session found, checking local storage...");
          await initializeAuth(navigate); 
        }
      } catch (error) {
        console.error("[Auth] Error checking Cognito session:", error);
        await initializeAuth(navigate);
      }
    };

    // Run right away when user lands on dashboard
    init();
  }, [login, initializeAuth, navigate]);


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
  const [status, setStatus] = useState("Checking authentication...");

  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log("[AuthCallback] Checking for authenticated session...");
        const response = await apiGet<{ user?: User }>(
          `${import.meta.env.VITE_BACKEND_BASE_URL}/account-service/session`
        );

        if (response.ok && response.data?.user) {
          const user = response.data.user;
          console.log("[AuthCallback] Found authenticated session, user:", user.email);
          setStatus("Login successful! Redirecting...");
          onLogin(user);
          setTimeout(
            () => navigate("/dashboard", { replace: true }),
            100
          );
        } else {
          console.error("[AuthCallback] No authenticated session found");
          setStatus("Authentication failed. Redirecting to login...");
          setTimeout(() => navigate("/"), 2000);
        }
      } catch (error) {
        console.error("[AuthCallback] Error checking authentication:", error);
        setStatus("Authentication error. Redirecting to login...");
        setTimeout(() => navigate("/"), 2000);
      }
    };

    checkAuth();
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
