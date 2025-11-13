import { FileText } from 'lucide-react';
import { ScrollArea } from '../ui/scroll-area';
import { memo, useEffect } from 'react';

type ContractDocumentProps = {
  fileContent: string | null | undefined;
  isLoading: boolean;
};

export const ContractDocument = memo(
  ({ fileContent, isLoading }: ContractDocumentProps) => {
    // Debug: Log when props change
    useEffect(() => {
      console.log('[ContractDocument] Props updated:', {
        hasFileContent: !!fileContent,
        fileContentLength: fileContent?.length || 0,
        isLoading,
      });
    }, [fileContent, isLoading]);

    return (
      <div className="w-1/2 border-r border-stone-200 bg-white flex flex-col">
        <div className="border-b border-stone-200 px-6 py-4 bg-stone-50">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-teal-600" strokeWidth={2.5} />
            <h2 className="text-stone-900">Contract Document</h2>
          </div>
        </div>
        <ScrollArea className="flex-1 p-6 bg-white">
          <div className="prose prose-stone max-w-none">
            {isLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
                <p className="text-stone-600">Loading contract content...</p>
              </div>
            ) : fileContent ? (
              fileContent.split(/\n\s*\n/).map((para, i) => (
                <p
                  key={i}
                  className="text-[15px] text-stone-800 leading-7 mb-4 indent-8"
                  style={{ textAlign: 'justify' }}
                >
                  {para.trim()}
                </p>
              ))
            ) : (
              <p className="text-stone-500">Contract content not available</p>
            )}
          </div>
        </ScrollArea>
      </div>
    );
  }
);

ContractDocument.displayName = 'ContractDocument';
