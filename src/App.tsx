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
import { apiPost } from "./utils/apiClient";
import { storeToken, storeUser } from "./utils/tokenStorage";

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
                isBasicAuth={(import.meta as any).env?.VITE_AUTH_MODE === "basic"}
              />
            )
          }
        />
        <Route path="/login" element={<BasicLogin />} />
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
    console.log("🔐 AuthCallback: Starting authentication");
    console.log("Current URL:", window.location.href);
    
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code") || params.get("id_token");
    
    console.log("Authorization code:", code ? `${code.substring(0, 20)}...` : "NOT FOUND");

    if (!code) {
      console.error("❌ No authorization code found in URL");
      setStatus("No authorization code found");
      setTimeout(() => navigate("/"), 2000);
      return;
    }

    setStatus("Exchanging token with backend...");
    console.log("📡 Calling /account-service/verify_token");

    // Step: Exchange Cognito token/code for user info and token
    apiPost<{ user: User; token?: string }>("/account-service/verify_token", {
      token: code,
    })
      .then((response) => {
        console.log("📥 Response from verify_token:", {
          ok: response.ok,
          status: response.status,
          hasData: !!response.data,
          hasUser: !!response.data?.user,
          hasToken: !!response.data?.token,
        });

        if (response.ok && response.data) {
          const { user, token } = response.data;
          
          console.log("✅ Authentication successful:", {
            userId: user.id,
            userEmail: user.email,
            hasToken: !!token,
          });
          
          setStatus("Login successful! Redirecting...");
          
          // Update auth state (this also stores in localStorage)
          onLogin(user, token);
          
          // Redirect to dashboard
          console.log("🔄 Redirecting to /dashboard");
          navigate("/dashboard");
        } else {
          console.error("❌ Token verification failed:", response.error);
          setStatus(`Authentication failed: ${response.error}`);
          setTimeout(() => navigate("/"), 3000);
        }
      })
      .catch((error) => {
        console.error("❌ Token verification error:", error);
        setStatus(`Error: ${error.message || "Unknown error"}`);
        setTimeout(() => navigate("/"), 3000);
      });
  }, [navigate, onLogin]);

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
        <p className="text-stone-600 mb-2">{status}</p>
        <p className="text-xs text-stone-400">Check console (F12) for detailed logs</p>
      </div>
    </div>
  );
}
