import { useRef, useEffect } from 'react';
import {
  FileText,
  Upload,
  LogOut,
  CheckCircle2,
  Clock3,
  Sparkles,
  FileCheck,
  User as UserIcon,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { Button } from './ui/button';
import type { Contract } from '../store/slices/contractSlice';
import { ScaleIcon } from './ScaleIcon';
import { useAuth, useDashboard } from '../store';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';

type DashboardProps = {
  contracts: Contract[];
  onLogout: () => void;
  onUpdateProfile: (name: string, email: string) => void;
  onUploadContract: (file: File) => void;
  onAnalyzeContract: (contractId: string) => void;
  onViewAnalysis: (contract: Contract) => void;
};

export function Dashboard({
  contracts,
  onLogout,
  onUpdateProfile,
  onUploadContract,
  onAnalyzeContract,
  onViewAnalysis,
}: DashboardProps) {
  const { user } = useAuth();
  const {
    dragActive,
    profileDialogOpen,
    editName,
    editEmail,
    setProfileDialogOpen,
    setEditName,
    setEditEmail,
    handleDrag,
    handleDrop,
    handleChange,
    handleSaveProfile,
  } = useDashboard();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setEditName(user?.name || '');
    setEditEmail(user?.email || '');
  }, [user, setEditName, setEditEmail]);

  const completedContracts = contracts.filter(
    (c) => c.status === 'completed' && c.analyzed
  );

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-gradient-to-br from-teal-600 to-teal-700 rounded-xl flex items-center justify-center shadow-md shadow-teal-200">
              <ScaleIcon size={22} className="text-amber-100" />
            </div>
            <span className="text-xl text-stone-800 tracking-tight">
              LegaLens
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Dialog
              open={profileDialogOpen}
              onOpenChange={setProfileDialogOpen}
            >
              <DialogTrigger asChild>
                <button
                  className="text-right hover:bg-stone-100 rounded-lg px-3 py-2 transition-colors cursor-pointer"
                  onClick={() => {
                    setEditName(user?.name || '');
                    setEditEmail(user?.email || '');
                  }}
                >
                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <div className="text-sm text-stone-900">{user?.name}</div>
                      <div className="text-xs text-stone-500">
                        {user?.email}
                      </div>
                    </div>
                    <UserIcon className="h-4 w-4 text-stone-400" />
                  </div>
                </button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Edit Profile</DialogTitle>
                  <DialogDescription>
                    Update your name and email address
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Enter your name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={editEmail}
                      onChange={(e) => setEditEmail(e.target.value)}
                      placeholder="Enter your email"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setProfileDialogOpen(false)}
                    className="bg-teal-600 hover:bg-teal-700 cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => handleSaveProfile(onUpdateProfile)}
                    className="bg-teal-600 hover:bg-teal-700 cursor-pointer"
                  >
                    Save Changes
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            <Button
              variant="outline"
              size="sm"
              onClick={onLogout}
              className="cursor-pointer"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {/* Upload Section */}
        <div className="mb-12">
          <div
            className={`border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 ${
              dragActive
                ? 'border-teal-500 bg-teal-50/50 shadow-lg'
                : 'border-stone-300 bg-white shadow-sm'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={(e) => handleDrop(e, onUploadContract)}
          >
            <div className="h-16 w-16 bg-gradient-to-br from-teal-500 to-teal-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-teal-200">
              <Upload className="h-8 w-8 text-white" strokeWidth={2.5} />
            </div>
            <h3 className="text-xl mb-2 text-stone-900">
              Upload Your Contract
            </h3>
            <p className="text-stone-600 mb-6 leading-relaxed">
              Drag and drop your PDF contract here, or click to browse
            </p>
            <Button
              onClick={() => fileInputRef.current?.click()}
              className="bg-teal-600 hover:bg-teal-700 cursor-pointer"
            >
              Choose File
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.doc,.docx,.odt,.txt,.png,.jpg,.jpeg,.tiff,.bmp"
              onChange={(e) => handleChange(e, onUploadContract)}
            />
            <p className="text-xs text-stone-500 mt-4">
              Get a free AI-powered summary • PDF, Word, images & more (Max 50MB)
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-3">
              <span className="text-stone-600">Total Contracts</span>
              <div className="h-11 w-11 bg-gradient-to-br from-teal-500 to-teal-700 rounded-xl flex items-center justify-center shadow-md shadow-teal-200/50">
                <FileText className="h-5 w-5 text-white" strokeWidth={2.5} />
              </div>
            </div>
            <div className="text-3xl text-stone-900">{contracts.length}</div>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-3">
              <span className="text-stone-600">Analyses Completed</span>
              <div className="h-11 w-11 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-md shadow-amber-200/50">
                <FileCheck className="h-5 w-5 text-white" strokeWidth={2.5} />
              </div>
            </div>
            <div className="text-3xl text-stone-900">
              {completedContracts.length}
            </div>
          </div>
        </div>

        {/* Contracts List */}
        <div>
          <h2 className="text-2xl mb-4 text-stone-900">Your Contracts</h2>

          {/* Info Banner */}
          <div className="bg-gradient-to-r from-teal-50 to-amber-50/50 border border-teal-200 rounded-xl p-4 mb-6">
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 bg-teal-600 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="h-4 w-4 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <h3 className="text-sm font-medium text-stone-900 mb-1">
                  Upgrade for Full Access
                </h3>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Pay a{' '}
                  <span className="font-medium text-teal-700">
                    one-time fee of $0.99
                  </span>{' '}
                  per contract to unlock both detailed Review and Comparison
                  features. Only upgraded (paid) contracts can be compared with
                  each other.
                </p>
              </div>
            </div>
          </div>

          {contracts.length === 0 ? (
            <div className="bg-white border border-dashed border-stone-300 rounded-2xl p-12 text-center">
              <div className="h-16 w-16 bg-stone-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <FileText
                  className="h-8 w-8 text-stone-400"
                  strokeWidth={2.5}
                />
              </div>
              <h3 className="text-xl mb-2 text-stone-900">No contracts yet</h3>
              <p className="text-stone-600">
                Upload your first contract to get started
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {contracts.map((contract) => (
                <div
                  key={contract.id}
                  className="bg-white border border-stone-200 rounded-2xl p-6 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className={`h-11 w-11 rounded-xl flex items-center justify-center shadow-md ${
                        contract.status === 'uploaded'
                          ? 'bg-gradient-to-br from-stone-400 to-stone-500 shadow-stone-200/50'
                          : contract.status === 'failed'
                            ? 'bg-gradient-to-br from-red-500 to-red-600 shadow-red-200/50'
                            : 'bg-gradient-to-br from-teal-500 to-teal-700 shadow-teal-200/50'
                      }`}
                    >
                      <FileText
                        className="h-5 w-5 text-white"
                        strokeWidth={2.5}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5 items-end">
                      <div
                        className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                          contract.status === 'completed'
                            ? 'bg-teal-50 text-teal-700 border border-teal-200'
                            : contract.status === 'processing'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : contract.status === 'uploaded'
                                ? 'bg-stone-50 text-stone-700 border border-stone-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {contract.status === 'completed' && (
                          <div className="flex items-center gap-1">
                            <CheckCircle2
                              className="h-3 w-3"
                              strokeWidth={2.5}
                            />
                            <span>Ready</span>
                          </div>
                        )}
                        {contract.status === 'processing' && (
                          <div className="flex items-center gap-1">
                            <Clock3 className="h-3 w-3" strokeWidth={2.5} />
                            <span>Analyzing</span>
                          </div>
                        )}
                        {contract.status === 'uploaded' && (
                          <div className="flex items-center gap-1">
                            <Upload className="h-3 w-3" strokeWidth={2.5} />
                            <span>Uploaded</span>
                          </div>
                        )}
                        {contract.status === 'failed' && (
                          <div className="flex items-center gap-1">
                            <AlertCircle
                              className="h-3 w-3"
                              strokeWidth={2.5}
                            />
                            <span>Failed</span>
                          </div>
                        )}
                      </div>
                      {contract.status === 'completed' && (
                        <div className="flex flex-col gap-1 items-end">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${
                              contract.hasReview
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-teal-50 text-teal-700 border border-teal-200'
                            }`}
                          >
                            {contract.hasReview ? 'Upgraded' : 'Free'}
                          </span>
                          <div className="flex gap-1">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${
                                contract.rawSummary
                                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                                  : 'bg-stone-100 text-stone-500 border border-stone-200'
                              }`}
                            >
                              Summary {contract.rawSummary ? '✓' : ''}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${
                                contract.hasReview
                                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                                  : 'bg-stone-100 text-stone-500 border border-stone-200'
                              }`}
                            >
                              Review {contract.hasReview ? '✓' : ''}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <h3 className="mb-2 text-stone-900 truncate">
                    {contract.name}
                  </h3>
                  <p className="text-xs text-stone-500 mb-4">
                    Uploaded{' '}
                    {new Date(contract.uploadDate).toLocaleDateString()}
                  </p>

                  <Button
                    className={`w-full ${
                      contract.status === 'uploaded'
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : contract.status === 'failed'
                          ? 'bg-red-600 hover:bg-red-700'
                          : 'bg-teal-600 hover:bg-teal-700'
                    }`}
                    disabled={contract.status === 'processing'}
                    onClick={() => {
                      if (
                        contract.status === 'uploaded' ||
                        contract.status === 'failed'
                      ) {
                        onAnalyzeContract(contract.id);
                        // Note: toast is now handled in the store if needed
                      } else if (contract.status === 'completed') {
                        onViewAnalysis(contract);
                      }
                    }}
                  >
                    {contract.status === 'uploaded' && (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Analyze Contract
                      </>
                    )}
                    {contract.status === 'processing' && 'Analyzing...'}
                    {contract.status === 'completed' && (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        View Analysis
                      </>
                    )}
                    {contract.status === 'failed' && (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Retry Analysis
                      </>
                    )}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
