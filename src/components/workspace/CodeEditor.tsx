/**
 * Monaco Code Editor Component
 */
import React, { useEffect, useRef, useState } from 'react';
import * as monaco from '@monaco-editor/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Save, FileText, Download, Settings } from 'lucide-react';

interface FileItem {
  name: string;
  path: string;
  content: string;
  language: string;
}

const CodeEditor: React.FC<{ repositoryId: number }> = ({ repositoryId }) => {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState('javascript');
  const editorRef = useRef<any>(null);

  // Initialize Monaco Editor
  useEffect(() => {
    if (editorRef.current && selectedFile) {
      const editor = monaco.editor.create(editorRef.current, {
        value: content,
        language: getMonacoLanguage(language),
        theme: 'vs-dark',
        automaticLayout: monaco.editor.LayoutState.advanced,
        minimap: { enabled: true },
        fontSize: 14,
        wordWrap: 'on',
        scrollBeyondLastLine: true,
        smoothScrolling: true,
        cursorBlinking: 'smooth',
        cursorSmoothCaretAnimation: 'on',
        bracketPairColorization: { enabled: true },
        guides: {
          indentation: true,
          bracketPairs: true
        }
      });

      return () => {
        editor.dispose();
      };
    }
  }, [content, language, selectedFile]);

  // Mock file data - in production, this would come from API
  useEffect(() => {
    const mockFiles: FileItem[] = [
      {
        name: 'App.tsx',
        path: 'src/App.tsx',
        content: `import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
            </Routes>
          </Layout>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;`,
        language: 'typescript'
      },
      {
        name: 'index.css',
        path: 'src/index.css',
        content: `@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  /* Your base styles here */
}

@layer components {
  /* Your component styles here */
}

@layer utilities {
  /* Your utility styles here */
}`,
        language: 'css'
      },
      {
        name: 'main.py',
        path: 'backend/main.py',
        content: `from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
)

@app.get("/")
async def root():
    return {"message": "Hello World"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)`,
        language: 'python'
      }
    ];
    
    setFiles(mockFiles);
    if (mockFiles.length > 0) {
      setSelectedFile(mockFiles[0]);
      setContent(mockFiles[0].content);
      setLanguage(mockFiles[0].language);
    }
  }, [repositoryId]);

  const handleFileSelect = (file: FileItem) => {
    setSelectedFile(file);
    setContent(file.content);
    setLanguage(file.language);
  };

  const handleSave = async () => {
    if (!selectedFile) return;
    
    setLoading(true);
    try {
      // Mock save - in production, this would call the API
      console.log('Saving file:', selectedFile.path);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Show success message
      alert('File saved successfully!');
    } catch (error) {
      console.error('Error saving file:', error);
      alert('Error saving file');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!selectedFile) return;
    
    // Create a downloadable file
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getMonacoLanguage = (lang: string): string => {
    const languageMap: Record<string, string> = {
      'typescript': 'typescript',
      'javascript': 'javascript',
      'python': 'python',
      'css': 'css',
      'html': 'html',
      'json': 'json',
      'yaml': 'yaml',
      'sql': 'sql',
      'java': 'java',
      'cpp': 'cpp',
      'c': 'c'
    };
    
    return languageMap[lang] || 'plaintext';
  };

  return (
    <div className="h-full flex">
      {/* File Tree */}
      <div className="w-64 border-r border-gray-200 dark:border-gray-700 overflow-y-auto">
        <div className="p-4">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Files
          </h3>
          <div className="space-y-2">
            {files.map((file, index) => (
              <div
                key={index}
                className={`p-2 rounded cursor-pointer transition-colors ${
                  selectedFile?.path === file.path
                    ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
                onClick={() => handleFileSelect(file)}
              >
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="text-sm font-medium">{file.name}</span>
                </div>
                <div className="text-xs text-gray-500 ml-6">
                  {file.path}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Code Editor */}
      <div className="flex-1 flex flex-col">
        {selectedFile && (
          <Card className="flex-1 m-4">
            <CardHeader className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                {selectedFile.name}
              </CardTitle>
              <div className="flex items-center gap-2">
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="typescript">TypeScript</SelectItem>
                    <SelectItem value="javascript">JavaScript</SelectItem>
                    <SelectItem value="python">Python</SelectItem>
                    <SelectItem value="css">CSS</SelectItem>
                    <SelectItem value="html">HTML</SelectItem>
                    <SelectItem value="json">JSON</SelectItem>
                    <SelectItem value="yaml">YAML</SelectItem>
                    <SelectItem value="sql">SQL</SelectItem>
                    <SelectItem value="plaintext">Plain Text</SelectItem>
                  </SelectContent>
                </Select>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSave}
                  disabled={loading}
                  className="flex items-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  {loading ? 'Saving...' : 'Save'}
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownload}
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Download
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="h-96 border rounded-lg overflow-hidden">
                <div
                  ref={editorRef}
                  style={{ height: '384px' }}
                  className="border rounded-lg"
                />
              </div>
            </CardContent>
          </Card>
        )}
        
        {!selectedFile && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Select a file to edit
              </h3>
              <p className="text-gray-500">
                Choose a file from the tree on the left to start editing
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CodeEditor;
