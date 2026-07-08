'use client';

import { useState, useEffect, useRef, ChangeEvent } from 'react';
import api from '../../../lib/api';
import { Document, ApiResponse } from '../../../types';
import toast from 'react-hot-toast';
import { FileText, UploadCloud, Loader2, Trash2, CheckCircle2, AlertCircle, FileType } from 'lucide-react';

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDocuments = async () => {
    try {
      const { data } = await api.get<ApiResponse<{ documents: Document[] }>>('/documents');
      setDocuments(data.data.documents);
    } catch (error) {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
    // Poll for status updates if any docs are processing
    const interval = setInterval(() => {
      setDocuments((currentDocs) => {
        if (currentDocs.some((d) => d.status === 'processing')) {
          fetchDocuments();
        }
        return currentDocs;
      });
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Only PDF files are supported');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Document uploaded successfully');
      fetchDocuments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to upload document');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this document? The AI will no longer use it for context.')) return;
    
    try {
      await api.delete(`/documents/${id}`);
      toast.success('Document deleted');
      setDocuments((docs) => docs.filter((d) => d._id !== id));
    } catch (error) {
      toast.error('Failed to delete document');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Knowledge Base</h1>
        <p className="text-muted text-sm mt-1">Upload company documents to train your AI assistant.</p>
      </div>

      {/* Upload Area */}
      <div 
        className="glass rounded-2xl p-8 border-2 border-dashed border-border hover:border-primary/50 transition-smooth text-center group cursor-pointer"
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-indigo-500/10 to-cyan-500/10 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-smooth">
          {uploading ? (
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          ) : (
            <UploadCloud className="w-8 h-8 text-primary" />
          )}
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">
          {uploading ? 'Uploading...' : 'Click or drag PDF to upload'}
        </h3>
        <p className="text-sm text-muted">Maximum file size 10MB. PDF format only.</p>
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept="application/pdf"
          className="hidden" 
        />
      </div>

      {/* Documents List */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Uploaded Documents ({documents.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {documents.map((doc) => (
            <div key={doc._id} className="glass rounded-2xl p-6 hover:border-primary/20 transition-smooth flex flex-col h-full relative group">
              <div className="flex items-start gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-surface-hover flex items-center justify-center flex-shrink-0">
                  <FileType className="w-6 h-6 text-indigo-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground text-base truncate" title={doc.originalName}>
                    {doc.originalName}
                  </h3>
                  <p className="text-xs text-muted mt-1">{formatFileSize(doc.fileSize)}</p>
                </div>
              </div>

              <div className="mt-auto pt-4 border-t border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {doc.status === 'processing' && (
                    <>
                      <Loader2 className="w-4 h-4 text-amber-500 animate-spin" />
                      <span className="text-xs text-amber-500 font-medium">Processing...</span>
                    </>
                  )}
                  {doc.status === 'ready' && (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span className="text-xs text-emerald-500 font-medium">Ready • {doc.chunkCount} chunks</span>
                    </>
                  )}
                  {doc.status === 'error' && (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-500" />
                      <span className="text-xs text-red-500 font-medium">Failed</span>
                    </>
                  )}
                </div>
                
                <button 
                  onClick={() => handleDelete(doc._id)}
                  className="p-2 text-muted hover:text-danger hover:bg-red-500/10 rounded-lg transition-smooth opacity-0 group-hover:opacity-100"
                  title="Delete Document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          {documents.length === 0 && (
            <div className="col-span-full py-12 text-center text-muted">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>No documents uploaded yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
