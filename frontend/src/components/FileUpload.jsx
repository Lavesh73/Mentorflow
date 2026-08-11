import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadCloud, File, X, CheckCircle2 } from 'lucide-react';

const FileUpload = ({ files = [], setFiles, maxFiles = 10 }) => {
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const handleFiles = (newFiles) => {
    const combined = [...files, ...Array.from(newFiles)];
    if (combined.length > maxFiles) {
      alert(`Maximum ${maxFiles} files allowed`);
      return;
    }
    if (setFiles) {
      setFiles(combined);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const handleInputChange = (e) => {
    handleFiles(e.target.files);
    e.target.value = '';
  };

  const removeFile = (index) => {
    if (setFiles) {
      setFiles(files.filter((_, i) => i !== index));
    }
  };

  return (
    <div className="w-full font-sans">
      <motion.div
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        className={`relative w-full rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all duration-300 flex flex-col items-center justify-center gap-3 overflow-hidden ${
          dragOver 
            ? 'border-primary-500 bg-primary-500/10 shadow-[0_0_30px_rgba(139,92,246,0.2)]' 
            : 'border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 hover:border-primary-400 dark:hover:border-primary-500'
        }`}
        onClick={() => inputRef.current?.click()}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <input
          type="file"
          ref={inputRef}
          hidden
          multiple
          onChange={handleInputChange}
        />
        
        {/* Animated Background Gradient on Drag */}
        <AnimatePresence>
          {dragOver && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-gradient-to-tr from-primary-500/10 to-purple-500/10 pointer-events-none"
            />
          )}
        </AnimatePresence>

        <motion.div
          animate={{ y: dragOver ? -5 : 0, scale: dragOver ? 1.1 : 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className={`w-16 h-16 rounded-full flex items-center justify-center mb-1 ${
            dragOver ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/40' : 'bg-white dark:bg-slate-700 text-slate-400 dark:text-slate-300 shadow-sm'
          }`}
        >
          <UploadCloud className="w-8 h-8" />
        </motion.div>
        
        <div>
          <p className="text-base font-semibold text-slate-700 dark:text-slate-200 m-0">
            {dragOver ? "Drop files now!" : "Click or drag & drop to upload"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 m-0 max-w-[250px] leading-relaxed mx-auto">
            Images, videos, audio, PDF, or documents (max 50MB each)
          </p>
        </div>
      </motion.div>

      <AnimatePresence>
        {files.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }} 
            animate={{ opacity: 1, height: 'auto' }} 
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 flex flex-col gap-2"
          >
            {files.map((f, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center justify-between p-3 bg-white dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-white/5 shadow-sm group hover:border-primary-500/30 transition-colors"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="w-10 h-10 rounded-lg bg-primary-50 dark:bg-primary-900/30 text-primary-600 flex items-center justify-center shrink-0">
                    <File className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">{f.name}</span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-slate-500 dark:text-slate-400">{formatFileSize(f.size)}</span>
                      <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                      <span className="text-[10px] uppercase font-bold text-green-500 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Ready
                      </span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => removeFile(i)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/20 dark:hover:text-red-400 transition-colors shrink-0 opacity-0 group-hover:opacity-100 focus:opacity-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FileUpload;
