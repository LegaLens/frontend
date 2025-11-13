import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { createAuthSlice } from './slices/authSlice';
import { createUiSlice } from './slices/uiSlice';
import { createDashboardSlice } from './slices/dashboardSlice';
import { createContractSlice } from './slices/contractSlice';
import type { AuthState } from './slices/authSlice';
import type { UiState } from './slices/uiSlice';
import type { DashboardState } from './slices/dashboardSlice';
import type {
  ContractState,
  Contract,
  Clause,
  ReviewIssue,
  ComparisonItem,
} from './slices/contractSlice';

// Combined store interface
interface AppStore extends AuthState, UiState, DashboardState, ContractState {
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
      name: 'app-store',
    }
  )
);

// Export individual hooks for convenience
export const useAuth = () => {
  const user = useAppStore((state) => state.user);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const isAuthLoading = useAppStore((state) => state.isAuthLoading);
  const login = useAppStore((state) => state.login);
  const logout = useAppStore((state) => state.logout);
  const updateProfile = useAppStore((state) => state.updateProfile);
  const handleLogin = useAppStore((state) => state.handleLogin);
  const handleLogout = useAppStore((state) => state.handleLogout);
  const handleUpdateProfile = useAppStore((state) => state.handleUpdateProfile);
  const handleLoginWithNavigate = useAppStore(
    (state) => state.handleLoginWithNavigate
  );
  const initializeAuth = useAppStore((state) => state.initializeAuth);

  return {
    user,
    isAuthenticated,
    isAuthLoading,
    login,
    logout,
    updateProfile,
    handleLogin,
    handleLogout,
    handleUpdateProfile,
    handleLoginWithNavigate,
    initializeAuth,
  };
};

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
  const fetchContractsFromBackend = useAppStore(
    (state) => state.fetchContractsFromBackend
  );
  const fetchContractDetails = useAppStore(
    (state) => state.fetchContractDetails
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

  // New methods for contract analysis
  const initializeContractAnalysis = useAppStore(
    (state) => state.initializeContractAnalysis
  );
  const handleCheckoutForReview = useAppStore(
    (state) => state.handleCheckoutForReview
  );
  const verifyPostPaymentUpgrade = useAppStore(
    (state) => state.verifyPostPaymentUpgrade
  );
  const getContractLoadingState = useAppStore(
    (state) => state.getContractLoadingState
  );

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
    fetchContractsFromBackend,
    fetchContractDetails,
    handleUploadContract,
    handleAnalyzeContract,
    handleUnlockReview,
    handleGenerateReview,
    handleUnlockComparison,
    handleViewAnalysis,
    initializeContractAnalysis,
    handleCheckoutForReview,
    verifyPostPaymentUpgrade,
    getContractLoadingState,
  };
};

// Export types
export type {
  AppStore,
  AuthState,
  UiState,
  DashboardState,
  ContractState,
  Contract,
  Clause,
  ReviewIssue,
  ComparisonItem,
};
