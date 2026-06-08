import React, { useRef } from 'react';

type DocInput = {
  id: number;
  name: string;
  file?: File | null;
  url?: string;
  type?: string;
  status?: 'Draft' | 'In Review' | 'Signed';
};

type Props = {
  onAdd: (doc: DocInput) => void;
};

export const DocumentUploader: React.FC<Props> = ({ onAdd }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = (file: File) => {
    const newDoc: DocInput = {
      id: Date.now(),
      name: file.name,
      file,
      type: file.type === 'application/pdf' ? 'PDF' : 'Document',
      status: 'Draft'
    };
    onAdd(newDoc);
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    for (let i = 0; i < files.length; i++) handleFile(files[i]);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="flex items-center gap-3">
      <label className="px-4 py-2 bg-primary-600 text-white rounded-md cursor-pointer">
        Upload
        <input ref={inputRef} type="file" onChange={onChange} className="hidden" />
      </label>
    </div>
  );
};

export default DocumentUploader;
