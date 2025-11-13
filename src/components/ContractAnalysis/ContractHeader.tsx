import { ArrowLeft } from 'lucide-react';
import { Button } from '../ui/button';
import { ScaleIcon } from '../ScaleIcon';
import { type Contract } from '../../store/slices/contractSlice';

type ContractHeaderProps = {
  contract: Contract;
  userName: string;
  onBack: () => void;
};

export function ContractHeader({
  contract,
  userName,
  onBack,
}: ContractHeaderProps) {
  return (
    <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-gradient-to-br from-teal-600 to-teal-700 rounded-xl flex items-center justify-center shadow-md shadow-teal-200">
                <ScaleIcon size={22} className="text-amber-100" />
              </div>
              <div>
                <h1 className="text-lg text-stone-900 tracking-tight">
                  {contract.name}
                </h1>
                <p className="text-xs text-stone-500">
                  Uploaded {new Date(contract.uploadDate).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-stone-600">
              Signed in as {userName}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
