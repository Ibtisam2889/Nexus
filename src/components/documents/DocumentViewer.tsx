import React from 'react';

type Doc = {
  id: number;
  name: string;
  file?: File | null;
  url?: string;
  type?: string;
  status?: 'Draft' | 'In Review' | 'Signed';
  signature?: string | null;
};

type Props = {
  doc: Doc | null;
  onClose: () => void;
  onStartSign: () => void;
};

export const DocumentViewer: React.FC<Props> = ({ doc, onClose, onStartSign }) => {
  if (!doc) return null;

  const isPdf = doc.file ? doc.file.type === 'application/pdf' : (doc.type === 'PDF' || (doc.url && doc.url.endsWith('.pdf')));

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center">
      <div className="absolute inset-0 bg-black opacity-40" onClick={onClose}></div>
      <div className="relative w-11/12 md:w-3/4 lg:w-2/3 bg-white rounded-md shadow-lg p-4 z-50">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-medium">{doc.name}</h3>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Status: {doc.status}</span>
            <button className="px-3 py-1 bg-primary-600 text-white rounded-md" onClick={onStartSign}>Sign</button>
            <button className="px-3 py-1 bg-gray-100 rounded-md" onClick={onClose}>Close</button>
          </div>
        </div>

        <div className="h-[60vh] border rounded-md overflow-hidden bg-gray-50">
          {isPdf && doc.file && (
            <iframe
              title={doc.name}
              src={URL.createObjectURL(doc.file)}
              className="w-full h-full"
            />
          )}

          {isPdf && !doc.file && doc.url && (
            <iframe title={doc.name} src={doc.url} className="w-full h-full" />
          )}

          {!isPdf && (
            <div className="p-6 text-center text-gray-700">
              <p>Preview not available for this file type.</p>
              {doc.url && (
                <a href={doc.url} target="_blank" rel="noreferrer" className="text-primary-600 underline">Open in new tab</a>
              )}
            </div>
          )}
        </div>

        {doc.signature && (
          <div className="mt-3">
            <h4 className="text-sm font-medium mb-2">Signature</h4>
            <img src={doc.signature} alt="signature" className="h-20 border" />
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentViewer;
