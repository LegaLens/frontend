import { type StateCreator } from 'zustand';
import { toast } from 'sonner';

export interface DashboardState {
  dragActive: boolean;
  profileDialogOpen: boolean;
  editName: string;
  editEmail: string;
  setDragActive: (active: boolean) => void;
  setProfileDialogOpen: (open: boolean) => void;
  setEditName: (name: string) => void;
  setEditEmail: (email: string) => void;
  handleDrag: (e: React.DragEvent) => void;
  handleDrop: (
    e: React.DragEvent,
    onUploadContract: (file: File) => void
  ) => void;
  handleChange: (
    e: React.ChangeEvent<HTMLInputElement>,
    onUploadContract: (file: File) => void
  ) => void;
  handleFile: (file: File, onUploadContract: (file: File) => void) => void;
  handleSaveProfile: (
    onUpdateProfile: (name: string, email: string) => void
  ) => void;
}

export const createDashboardSlice: StateCreator<
  DashboardState,
  [],
  [],
  DashboardState
> = (set, get) => ({
  dragActive: false,
  profileDialogOpen: false,
  editName: '',
  editEmail: '',
  setDragActive: (active) => set({ dragActive: active }),
  setProfileDialogOpen: (open) => set({ profileDialogOpen: open }),
  setEditName: (name) => set({ editName: name }),
  setEditEmail: (email) => set({ editEmail: email }),
  handleDrag: (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      set({ dragActive: true });
    } else if (e.type === 'dragleave') {
      set({ dragActive: false });
    }
  },
  handleDrop: (e: React.DragEvent, onUploadContract) => {
    e.preventDefault();
    e.stopPropagation();
    set({ dragActive: false });
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      get().handleFile(e.dataTransfer.files[0], onUploadContract);
    }
  },
  handleChange: (e: React.ChangeEvent<HTMLInputElement>, onUploadContract) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      get().handleFile(e.target.files[0], onUploadContract);
    }
  },
  handleFile: (file: File, onUploadContract) => {
    if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      onUploadContract(file);
      toast.success(
        'Contract uploaded successfully! Click "Analyze Contract" to start analysis.'
      );
    } else {
      toast.error('Please upload a PDF file');
    }
  },
  handleSaveProfile: (onUpdateProfile) => {
    const { editName, editEmail } = get();
    if (!editName.trim() || !editEmail.trim()) {
      toast.error('Please fill in all fields');
      return;
    }
    if (!editEmail.includes('@')) {
      toast.error('Please enter a valid email');
      return;
    }
    onUpdateProfile(editName.trim(), editEmail.trim());
    set({ profileDialogOpen: false });
    toast.success('Profile updated successfully!');
  },
});
