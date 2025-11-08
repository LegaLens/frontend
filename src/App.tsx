import { useEffect } from "react";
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
import { useContract } from "./store";
import type { Contract } from "./store/slices/contractSlice";

// Types
export type { Contract };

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

  // Load contracts from localStorage on mount
  useEffect(() => {
    loadContractsFromStorage();
  }, [loadContractsFromStorage]);

  // Wrapper functions to match expected signatures
  const onUploadContract = (file: File) =>
    handleUploadContract(file, "guest_user");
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
              onGetStarted={() => navigate("/dashboard")}
              onLogin={() => navigate("/dashboard")}
            />
          }
        />

        {/* Dashboard */}
        <Route
          path="/dashboard"
          element={
            <Dashboard
              contracts={contracts}
              onLogout={() => {}}
              onUpdateProfile={() => {}}
              onUploadContract={onUploadContract}
              onAnalyzeContract={handleAnalyzeContract}
              onViewAnalysis={onViewAnalysis}
            />
          }
        />
        <Route
          path="/analysis/:id"
          element={
            selectedContract ? (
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
