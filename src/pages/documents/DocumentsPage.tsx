import React, { useRef, useState } from 'react';
import { FileText, Upload, Download, Trash2, Share2 } from 'lucide-react';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import DocumentViewer from '../../components/documents/DocumentViewer';
import SignaturePad from '../../components/documents/SignaturePad';
import { initialDocuments } from '../../data/documents';

type DocState = {
  id: number;
  name: string;
  file?: File | null;
  url?: string;
  type?: string;
  size?: string;
  lastModified?: string;
  shared?: boolean;
  status?: 'Draft' | 'In Review' | 'Signed';
  signature?: string | null;
};

export const DocumentsPage: React.FC = () => {
  const [docs, setDocs] = useState<DocState[]>(initialDocuments as unknown as DocState[]);
  const [selected, setSelected] = useState<DocState | null>(null);
  const [signingFor, setSigningFor] = useState<DocState | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAdd = (d: DocState) => setDocs(prev => [d, ...prev]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files?.length) return;

    const uploaded = Array.from(files).map(file => ({
      id: Date.now() + Math.random(),
      name: file.name,
      file,
      type: file.type === 'application/pdf' ? 'PDF' : 'Document',
      size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      lastModified: new Date(file.lastModified).toISOString().slice(0, 10),
      shared: false,
      status: 'Draft' as const,
      signature: null,
    }));

    setDocs(prev => [...uploaded, ...prev]);
    event.target.value = '';
  };

  const handleStartSign = (doc: DocState) => setSigningFor(doc);

  const handleSaveSignature = (dataUrl: string) => {
    if (!signingFor) return;
    setDocs(prev => prev.map(d => d.id === signingFor.id ? { ...d, signature: dataUrl, status: 'Signed' } : d));
    setSigningFor(null);
    setSelected(prev => prev && prev.id === signingFor.id ? { ...prev, signature: dataUrl, status: 'Signed' } : prev);
  };

  const handleOpen = (doc: DocState) => setSelected(doc);

  const handleCloseViewer = () => setSelected(null);

  const handleDelete = (id: number) => setDocs(prev => prev.filter(d => d.id !== id));

  return (
    <div className="space-y-6 animate-fade-in">
        <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Documents</h1>
          <p className="text-gray-600">Manage your startup's important files</p>
        </div>
        
        <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
              multiple
              className="hidden"
              onChange={handleFileChange}
            />
            <Button leftIcon={<Upload size={18} />} onClick={handleUploadClick}>
              Upload Document
            </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Storage info */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <h2 className="text-lg font-medium text-gray-900">Storage</h2>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Used</span>
                <span className="font-medium text-gray-900">12.5 GB</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full">
                <div className="h-2 bg-primary-600 rounded-full" style={{ width: '65%' }}></div>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Available</span>
                <span className="font-medium text-gray-900">7.5 GB</span>
              </div>
            </div>
            
            <div className="pt-4 border-t border-gray-200">
              <h3 className="text-sm font-medium text-gray-900 mb-2">Quick Access</h3>
              <div className="space-y-2">
                <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md">
                  Recent Files
                </button>
                <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md">
                  Shared with Me
                </button>
                <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md">
                  Starred
                </button>
                <button className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md">
                  Trash
                </button>
              </div>
            </div>
          </CardBody>
        </Card>
        
        {/* Document list */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader className="flex justify-between items-center">
              <h2 className="text-lg font-medium text-gray-900">All Documents</h2>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm">
                  Sort by
                </Button>
                <Button variant="outline" size="sm">
                  Filter
                </Button>
              </div>
            </CardHeader>
            <CardBody>
              <div className="space-y-2">
                {docs.map(doc => (
                  <div
                    key={doc.id}
                    className="flex items-center p-4 hover:bg-gray-50 rounded-lg transition-colors duration-200"
                  >
                    <div className="p-2 bg-primary-50 rounded-lg mr-4">
                      <FileText size={24} className="text-primary-600" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium text-gray-900 truncate">
                          {doc.name}
                        </h3>
                        {doc.shared && (
                          <Badge variant="secondary" size="sm">Shared</Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                        <span>{doc.type}</span>
                        <span>{doc.size}</span>
                        <span>Modified {doc.lastModified}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-2"
                        aria-label="Open"
                        onClick={() => handleOpen(doc)}
                      >
                        <Download size={18} />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-2"
                        aria-label="Share"
                      >
                        <Share2 size={18} />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-2 text-error-600 hover:text-error-700"
                        aria-label="Delete"
                        onClick={() => handleDelete(doc.id)}
                      >
                        <Trash2 size={18} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
      {selected && (
        <DocumentViewer doc={selected} onClose={handleCloseViewer} onStartSign={() => handleStartSign(selected)} />
      )}

      {signingFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black opacity-40" />
          <div className="relative bg-white rounded-md p-4 w-11/12 md:w-1/2 z-50">
            <h3 className="text-lg font-medium mb-2">Sign {signingFor.name}</h3>
            <SignaturePad onSave={handleSaveSignature} onClear={() => {}} />
            <div className="mt-3 flex justify-end">
              <button className="px-3 py-1 bg-gray-100 rounded-md mr-2" onClick={() => setSigningFor(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};