import { useState, useRef } from 'react';

const FileUpload = ({ files, setFiles, maxFiles = 10 }) => {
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
    setFiles(combined);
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
    setFiles(files.filter((_, i) => i !== index));
  };

  return (
    <div>
      <div
        className={`file-upload-area ${dragOver ? 'dragover' : ''}`}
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
        <div style={{ fontSize: '28px' }}>📁</div>
        <p>Drop files here or click to browse</p>
        <p style={{ fontSize: '11px', color: '#64748b' }}>
          Supports images, videos, audio, PDF, documents (max 50MB each)
        </p>
      </div>

      {files.length > 0 && (
        <div className="file-list">
          {files.map((f, i) => (
            <div key={i} className="file-item">
              <div className="file-item-info">
                <span className="file-item-name">{f.name}</span>
                <span className="file-item-size">{formatFileSize(f.size)}</span>
              </div>
              <button className="file-remove-btn" onClick={() => removeFile(i)}>×</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FileUpload;
