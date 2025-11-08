import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { createUiSlice } from "./slices/uiSlice";
import { createDashboardSlice } from "./slices/dashboardSlice";
import { createContractSlice } from "./slices/contractSlice";
import { createAuthSlice } from "./slices/authSlice";
import type { UiState } from "./slices/uiSlice";
import type { DashboardState } from "./slices/dashboardSlice";
import type { ContractState } from "./slices/contractSlice";
import type { AuthState } from "./slices/authSlice";

// Combined store interface
interface AppStore extends UiState, DashboardState, ContractState, AuthState {
  // Add more slices here as needed
}

// Create the combined store
export const useAppStore = create<AppStore>()(
  devtools(
    (...a) => ({
      ...createAuthSlice(...a),
      ...createUiSlice(...a),
      ...createDashboardSlice(...a),
      ...createContractSlice(...a),
    }),
    {
      name: "app-store",
    }
  )
);

export const useUI = () =>
  useAppStore((state) => ({
    theme: state.theme,
    sidebarOpen: state.sidebarOpen,
    toggleTheme: state.toggleTheme,
    setSidebarOpen: state.setSidebarOpen,
  }));

export const useDashboard = () => {
  const dragActive = useAppStore((state) => state.dragActive);
  const profileDialogOpen = useAppStore((state) => state.profileDialogOpen);
  const editName = useAppStore((state) => state.editName);
  const editEmail = useAppStore((state) => state.editEmail);
  const setDragActive = useAppStore((state) => state.setDragActive);
  const setProfileDialogOpen = useAppStore(
    (state) => state.setProfileDialogOpen
  );
  const setEditName = useAppStore((state) => state.setEditName);
  const setEditEmail = useAppStore((state) => state.setEditEmail);
  const handleDrag = useAppStore((state) => state.handleDrag);
  const handleDrop = useAppStore((state) => state.handleDrop);
  const handleChange = useAppStore((state) => state.handleChange);
  const handleFile = useAppStore((state) => state.handleFile);
  const handleSaveProfile = useAppStore((state) => state.handleSaveProfile);

  return {
    dragActive,
    profileDialogOpen,
    editName,
    editEmail,
    setDragActive,
    setProfileDialogOpen,
    setEditName,
    setEditEmail,
    handleDrag,
    handleDrop,
    handleChange,
    handleFile,
    handleSaveProfile,
  };
};

export const useContract = () => {
  const contracts = useAppStore((state) => state.contracts);
  const selectedContract = useAppStore((state) => state.selectedContract);
  const activeTab = useAppStore((state) => state.activeTab);
  const comparisonContract = useAppStore((state) => state.comparisonContract);
  const setContracts = useAppStore((state) => state.setContracts);
  const setSelectedContract = useAppStore((state) => state.setSelectedContract);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const setComparisonContract = useAppStore(
    (state) => state.setComparisonContract
  );
  const loadContractsFromStorage = useAppStore(
    (state) => state.loadContractsFromStorage
  );
  const handleUploadContract = useAppStore(
    (state) => state.handleUploadContract
  );
  const handleAnalyzeContract = useAppStore(
    (state) => state.handleAnalyzeContract
  );
  const handleUnlockReview = useAppStore((state) => state.handleUnlockReview);
  const handleGenerateReview = useAppStore(
    (state) => state.handleGenerateReview
  );
  const handleUnlockComparison = useAppStore(
    (state) => state.handleUnlockComparison
  );
  const handleViewAnalysis = useAppStore((state) => state.handleViewAnalysis);

  return {
    contracts,
    selectedContract,
    activeTab,
    comparisonContract,
    setContracts,
    setSelectedContract,
    setActiveTab,
    setComparisonContract,
    loadContractsFromStorage,
    handleUploadContract,
    handleAnalyzeContract,
    handleUnlockReview,
    handleGenerateReview,
    handleUnlockComparison,
    handleViewAnalysis,
  };
};

export const useAuth = () => {
  const user = useAppStore((state) => state.user);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const isLoading = useAppStore((state) => state.isLoading);
  const error = useAppStore((state) => state.error);
  const setTokens = useAppStore((state) => state.setTokens);
  const logout = useAppStore((state) => state.logout);
  const login = useAppStore((state) => state.login);
  const setLoading = useAppStore((state) => state.setLoading);
  const setError = useAppStore((state) => state.setError);
  const checkAuthStatus = useAppStore((state) => state.checkAuthStatus);

  return {
    user,
    isAuthenticated,
    isLoading,
    error,
    setTokens,
    logout,
    login,
    setLoading,
    setError,
    checkAuthStatus,
  };
};

// Export types
export type { AppStore, UiState, DashboardState, ContractState, AuthState };
