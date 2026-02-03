import { useState, useRef } from 'react';
import './FileUpload.css';

function FileUpload({ onUploadSuccess, onUploadStart }) {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [dragActive, setDragActive] = useState(false);
    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            validateAndSetFile(selectedFile);
        }
    };

    const validateAndSetFile = (selectedFile) => {
        setError(null);
        if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
            setError('Please select a CSV file');
            return;
        }
        setFile(selectedFile);
    };

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            validateAndSetFile(e.dataTransfer.files[0]);
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setError('Please select a file first');
            return;
        }

        setLoading(true);
        setError(null);
        onUploadStart?.();

        try {
            const { uploadEquipmentFile } = await import('../services/api');
            const data = await uploadEquipmentFile(file);
            onUploadSuccess?.(data);
            setFile(null);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        } catch (err) {
            const errorMessage = err.response?.data?.error || err.message || 'Upload failed';
            setError(typeof errorMessage === 'object' ? JSON.stringify(errorMessage) : errorMessage);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="file-upload">
            <h2>📤 Upload Equipment Data</h2>

            <div
                className={`drop-zone ${dragActive ? 'active' : ''} ${file ? 'has-file' : ''}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv"
                    onChange={handleFileChange}
                    className="file-input"
                />

                {file ? (
                    <div className="file-info">
                        <span className="file-icon">📄</span>
                        <span className="file-name">{file.name}</span>
                        <span className="file-size">({(file.size / 1024).toFixed(1)} KB)</span>
                    </div>
                ) : (
                    <div className="drop-message">
                        <span className="upload-icon">📁</span>
                        <p>Drag & drop a CSV file here</p>
                        <p className="or-text">or click to browse</p>
                    </div>
                )}
            </div>

            {error && (
                <div className="error-message">
                    ⚠️ {error}
                </div>
            )}

            <button
                className={`upload-btn ${loading ? 'loading' : ''}`}
                onClick={handleUpload}
                disabled={!file || loading}
            >
                {loading ? (
                    <>
                        <span className="spinner"></span>
                        Processing...
                    </>
                ) : (
                    <>Upload & Analyze</>
                )}
            </button>

            <p className="hint">
                Expected columns: Equipment Name, Type, Flowrate, Pressure, Temperature
            </p>
        </div>
    );
}

export default FileUpload;
