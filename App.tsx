
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { StoredFile, FileCategory } from './types';
import Sidebar from './components/Sidebar';
import FileGrid from './components/FileGrid';
import PreviewModal from './components/PreviewModal';
import Header from './components/Header';

const STORAGE_KEY = 'teamKrishnapuraFiles';
const STORAGE_LIMIT = 5 * 1024 * 1024; // 5MB

const App: React.FC = () => {
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [activeCategory, setActiveCategory] = useState<FileCategory>(FileCategory.All);
  const [selectedFile, setSelectedFile] = useState<StoredFile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [storageUsage, setStorageUsage] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const calculateStorageUsage = (currentFiles: StoredFile[]): number => {
    const filesJson = JSON.stringify(currentFiles);
    return new TextEncoder().encode(filesJson).length;
  };

  const refreshFiles = useCallback(() => {
    try {
      const filesJson = localStorage.getItem(STORAGE_KEY);
      const storedFiles: StoredFile[] = filesJson ? JSON.parse(filesJson) : [];
      setFiles(storedFiles);
      setStorageUsage(calculateStorageUsage(storedFiles));
    } catch (error) {
      console.error("Failed to load files from localStorage", error);
      setFiles([]);
      setStorageUsage(0);
    }
  }, []);

  useEffect(() => {
    refreshFiles();
  }, [refreshFiles]);
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (!selectedFiles) return;

    setIsLoading(true);
    const newFiles: Promise<StoredFile>[] = Array.from(selectedFiles).map(file => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const newFile: StoredFile = {
            id: `${Date.now()}-${file.name}`,
            name: file.name,
            type: file.type,
            size: file.size,
            lastModified: file.lastModified,
            dataUrl: reader.result as string,
          };
          resolve(newFile);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    });

    Promise.all(newFiles)
      .then(processedFiles => {
        const updatedFiles = [...files, ...processedFiles];
        const newUsage = calculateStorageUsage(updatedFiles);

        if (newUsage > STORAGE_LIMIT) {
          alert("Storage limit exceeded! Cannot save new files.");
          return;
        }
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedFiles));
        refreshFiles();
      })
      .catch(error => console.error("Error processing files:", error))
      .finally(() => setIsLoading(false));

    // Reset file input
    if(event.target) event.target.value = '';
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleDeleteFile = (fileId: string) => {
    if (window.confirm("Are you sure you want to delete this file?")) {
      const updatedFiles = files.filter(f => f.id !== fileId);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedFiles));
      refreshFiles();
    }
  };
  
  const filteredFiles = useMemo(() => {
    if (activeCategory === FileCategory.All) {
      return files;
    }
    const categoryType = activeCategory.toLowerCase().slice(0, -1); // 'photos' -> 'photo'
    return files.filter(file => file.type.startsWith(categoryType));
  }, [files, activeCategory]);
  

  return (
    <div className="flex h-screen bg-gray-900 text-gray-200 font-sans">
      <input
        type="file"
        multiple
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />
      
      <Sidebar 
        activeCategory={activeCategory} 
        setActiveCategory={setActiveCategory}
        storageUsage={storageUsage}
        storageLimit={STORAGE_LIMIT}
      />
      
      <main className="flex-1 flex flex-col overflow-hidden">
        <Header onUploadClick={handleUploadClick} isLoading={isLoading} />
        
        <div className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
            <FileGrid 
                files={filteredFiles} 
                onFileClick={setSelectedFile} 
                onFileDelete={handleDeleteFile}
                isLoading={isLoading}
            />
        </div>
      </main>

      {selectedFile && (
        <PreviewModal file={selectedFile} onClose={() => setSelectedFile(null)} />
      )}
    </div>
  );
};

export default App;
