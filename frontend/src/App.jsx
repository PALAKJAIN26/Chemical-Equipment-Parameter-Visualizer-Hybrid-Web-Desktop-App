import { useState, useEffect } from 'react';
import FileUpload from './components/FileUpload';
import StatisticsTable from './components/StatisticsTable';
import TypeChart from './components/TypeChart';
import UploadHistory from './components/UploadHistory';
import Login from './components/Login';
import { logout } from './services/api';
import './App.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [uploadData, setUploadData] = useState(null);
  const [refreshHistory, setRefreshHistory] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check for existing token
    const token = localStorage.getItem('auth_token');
    if (token) {
      setIsAuthenticated(true);
    }

    // Listen for auth errors (multiplexed from api.js)
    const handleAuthError = () => {
      setIsAuthenticated(false);
      setUploadData(null);
    };

    window.addEventListener('auth-error', handleAuthError);
    return () => window.removeEventListener('auth-error', handleAuthError);
  }, []);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    logout();
    setIsAuthenticated(false);
    setUploadData(null);
  };

  const handleUploadSuccess = (data) => {
    setUploadData(data);
    setRefreshHistory(prev => prev + 1); // Trigger history refresh
  };

  const handleUploadStart = () => {
    setIsLoading(true);
  };

  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="header-top">
            <h1>
              <span className="logo-icon">⚗️</span>
              Chemical Equipment Visualizer
            </h1>
            <button className="logout-btn" onClick={handleLogout}>Logout</button>
          </div>
          <p className="tagline">Upload • Analyze • Visualize</p>
        </div>
      </header>

      {/* Main Layout */}
      <div className="app-layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <UploadHistory refreshTrigger={refreshHistory} />
        </aside>

        {/* Main Content */}
        <main className="main-content">
          {/* Upload Section */}
          <section className="upload-section">
            <FileUpload
              onUploadSuccess={handleUploadSuccess}
              onUploadStart={handleUploadStart}
            />
          </section>

          {/* Results Section */}
          {uploadData && (
            <section className="results-section">
              {/* Success Message */}
              <div className="success-banner">
                <span className="success-icon">✅</span>
                <span>{uploadData.message}</span>
                <span className="file-id">File ID: {uploadData.file_id}</span>
              </div>

              {/* Statistics and Chart Grid */}
              <div className="results-grid">
                <div className="stats-column">
                  <StatisticsTable statistics={uploadData.summary_statistics} />
                </div>
                <div className="chart-column">
                  <TypeChart distribution={uploadData.summary_statistics?.type_distribution} />
                </div>
              </div>

              {/* Raw Data Table */}
              {uploadData.raw_data && uploadData.raw_data.length > 0 && (
                <div className="raw-data-section">
                  <h2>📋 Equipment Data ({uploadData.raw_data.length} records)</h2>
                  <div className="table-wrapper">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Equipment Name</th>
                          <th>Type</th>
                          <th>Flowrate (m³/h)</th>
                          <th>Pressure (bar)</th>
                          <th>Temperature (°C)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {uploadData.raw_data.map((row, index) => (
                          <tr key={index}>
                            <td>{row.equipment_name}</td>
                            <td>
                              <span className="type-badge">{row.type}</span>
                            </td>
                            <td>{row.flowrate?.toFixed(2)}</td>
                            <td>{row.pressure?.toFixed(2)}</td>
                            <td>{row.temperature?.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Empty State */}
          {!uploadData && !isLoading && (
            <section className="empty-state">
              <div className="empty-content">
                <span className="empty-icon">📊</span>
                <h2>No Data Yet</h2>
                <p>Upload a CSV file to view equipment statistics and visualizations</p>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="app-footer">
        <p>Chemical Equipment Parameter Visualizer • Built with React + Chart.js + Django</p>
      </footer>
    </div>
  );
}

export default App;
