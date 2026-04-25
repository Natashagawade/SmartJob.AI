import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, CheckCircle, Loader2 } from 'lucide-react';
import { uploadResume } from '../../services/api';
import toast from 'react-hot-toast';

export default function ResumeUpload({ onUpload }) {
  const [uploading, setUploading] = useState(false);
  const [keywords, setKeywords] = useState([]);

  const onDrop = useCallback(async files => {
    const file = files[0];
    if (!file) return;
    if (file.type !== 'application/pdf') { toast.error('PDF only'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      const r = await uploadResume(fd);
      setKeywords(r.data.keywords || []);
      toast.success(`Resume parsed — ${r.data.count} keywords extracted`);
      if (onUpload) onUpload(r.data.keywords);
    } catch (e) {
      toast.error(e.response?.data?.error || 'Upload failed');
    } finally { setUploading(false); }
  }, [onUpload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'application/pdf': ['.pdf'] }, maxFiles: 1, disabled: uploading,
  });

  return (
    <div className="space-y-4">
      <div {...getRootProps()} className="border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200"
        style={{ borderColor: isDragActive ? '#555' : '#2A2A2A', background: isDragActive ? 'rgba(255,255,255,.03)' : 'transparent' }}
        onMouseEnter={e => !uploading && (e.currentTarget.style.borderColor = '#3A3A3A')}
        onMouseLeave={e => e.currentTarget.style.borderColor = isDragActive ? '#555' : '#2A2A2A'}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: '#1E1E1E', border: '1px solid #2A2A2A' }}>
            {uploading ? <Loader2 className="w-5 h-5 text-[#BFBFBF] animate-spin" /> : <Upload className="w-5 h-5 text-[#BFBFBF]" />}
          </div>
          <div>
            <p className="font-semibold text-white text-sm">{uploading ? 'Parsing resume…' : isDragActive ? 'Drop PDF here' : 'Upload your resume'}</p>
            <p className="text-xs text-[#6B6B6B] mt-1">PDF only · Max 5MB</p>
          </div>
        </div>
      </div>
      {keywords.length > 0 && (
        <div className="animate-fade-up">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="w-4 h-4 text-[#4ade80]" />
            <span className="text-sm font-medium text-white">{keywords.length} keywords extracted</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {keywords.slice(0, 20).map(kw => (
              <span key={kw} className="text-xs px-2.5 py-1 rounded-full" style={{ background: '#1E1E1E', border: '1px solid #2A2A2A', color: '#BFBFBF' }}>{kw}</span>
            ))}
            {keywords.length > 20 && <span className="text-xs text-[#444] self-center">+{keywords.length - 20} more</span>}
          </div>
        </div>
      )}
    </div>
  );
}
