import { useState, useEffect } from 'react';
import { getUploadHistory } from '../services/api';
import './UploadHistory.css';

function UploadHistory({ refreshTrigger }) {
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchHistory = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await getUploadHistory();
            setFiles(data.files || []);
        } catch (err) {
            setError('Failed to load history');
            console.error('Error fetching upload history:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, [refreshTrigger]);

    const formatDate = (isoString) => {
        const date = new Date(isoString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <div className="upload-history">
            <div className="history-header">
                <h2>📁 Recent Uploads</h2>
                <button
                    className="refresh-btn"
                    onClick={fetchHistory}
                    disabled={loading}
                    title="Refresh history"
                >
                    🔄
                </button>
            </div>

            {loading && files.length === 0 && (
                <div className="history-loading">
                    <div className="loader"></div>
                    <span>Loading...</span>
                </div>
            )}

            {error && (
                <div className="history-error">
                    ⚠️ {error}
                </div>
            )}

            {!loading && files.length === 0 && !error && (
                <div className="history-empty">
                    <span className="empty-icon">📭</span>
                    <p>No uploads yet</p>
                    <p className="empty-hint">Upload a CSV file to get started</p>
                </div>
            )}

            <ul className="file-list">
                {files.map((file, index) => (
                    <li key={file.id} className="file-item" style={{ animationDelay: `${index * 0.1}s` }}>
                        <span className="file-icon">📄</span>
                        <div className="file-details">
                            <span className="file-name" title={file.original_filename}>
                                {file.original_filename}
                            </span>
                            <span className="file-date">{formatDate(file.uploaded_at)}</span>
                        </div>
                    </li>
                ))}
            </ul>

            {files.length > 0 && (
                <div className="history-footer">
                    <span>Showing last {files.length} of 5 max</span>
                </div>
            )}
        </div>
    );
}

export default UploadHistory;
