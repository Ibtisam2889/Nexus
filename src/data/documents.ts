export type DocItem = {
  id: number;
  name: string;
  type: string;
  size?: string;
  lastModified?: string;
  shared?: boolean;
  url?: string;
  status?: 'Draft' | 'In Review' | 'Signed';
  signature?: string | null;
};

export const initialDocuments: DocItem[] = [
  {
    id: 1,
    name: 'Sample Agreement.pdf',
    type: 'PDF',
    size: '120 KB',
    lastModified: '2024-02-01',
    shared: false,
    url: '/sample-files/Sample%20Agreement.pdf',
    status: 'Draft',
    signature: null
  },
  {
    id: 2,
    name: 'Term Sheet.pdf',
    type: 'PDF',
    size: '220 KB',
    lastModified: '2024-01-15',
    shared: true,
    url: '/sample-files/Term%20Sheet.pdf',
    status: 'In Review',
    signature: null
  }
];

export default initialDocuments;
