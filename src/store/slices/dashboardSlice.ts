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
    // Check file size (50MB = 50 * 1024 * 1024 bytes)
    const MAX_FILE_SIZE = 50 * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE) {
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
      toast.error(
        `File size (${fileSizeMB}MB) exceeds the 50MB limit. Please compress your file and try again.`,
        { duration: 5000 }
      );
      return;
    }

    // Supported file extensions
    const supportedExtensions = [
      '.pdf', '.doc', '.docx', '.odt', '.txt',
      '.png', '.jpg', '.jpeg', '.tiff', '.bmp'
    ];
    
    // Supported MIME types
    const supportedMimeTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.oasis.opendocument.text',
      'text/plain',
      'image/png',
      'image/jpeg',
      'image/tiff',
      'image/bmp'
    ];

    const fileName = file.name.toLowerCase();
    const isValidExtension = supportedExtensions.some(ext => fileName.endsWith(ext));
    const isValidMimeType = supportedMimeTypes.includes(file.type);

    if (isValidExtension || isValidMimeType) {
      onUploadContract(file);
      toast.success(
        'Contract uploaded successfully! Click "Analyze Contract" to start analysis.'
      );
    } else {
      toast.error(
        'Unsupported file format. Please upload PDF, Word, text, or image files.',
        { duration: 5000 }
      );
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
