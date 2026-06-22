import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './index.css';

const API_URL = ''; 

const formatBytes = (bytes, decimals = 2) => {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
};

function App() {
  const [token, setToken] = useState(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // --- UPLOAD STATE ---
  const [files, setFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loadedBytes, setLoadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const [status, setStatus] = useState({ type: '', text: '' });
  const [serverFiles, setServerFiles] = useState([]);

  useEffect(() => {
    const savedToken = localStorage.getItem('sambaToken');
    if (savedToken) {
      setToken(savedToken);
      fetchFiles(savedToken);
    }
  }, []);

  const fetchFiles = async (currentToken) => {
    try {
      const response = await axios.get(`${API_URL}/files`, {
        headers: { 'Authorization': `Bearer ${currentToken}` }
      });
      setServerFiles(response.data);
    } catch (err) {
      console.error("Failed to fetch files", err);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setStatus({ type: '', text: '' });
    try {
      const response = await axios.post(`${API_URL}/login`, { username, password });
      const receivedToken = response.data.token;
      setToken(receivedToken);
      localStorage.setItem('sambaToken', receivedToken);
      setStatus({ type: 'success', text: 'Logged in successfully!' });
      fetchFiles(receivedToken);
    } catch (err) {
      setStatus({ type: 'error', text: err.response?.data?.message || 'Login failed.' });
    }
  };

  const handleLogout = () => {
    setToken(null);
    localStorage.removeItem('sambaToken');
    setFiles([]);
    setServerFiles([]);
    setStatus({ type: '', text: '' });
  };

  const handleUpload = async () => {
    if (files.length === 0) return setStatus({ type: 'error', text: 'Please select files first.' });

    const formData = new FormData();
    files.forEach(f => formData.append('files', f)); 

    setIsUploading(true);
    setUploadProgress(0);
    setLoadedBytes(0);
    setTotalBytes(files.reduce((acc, curr) => acc + curr.size, 0));
    setStatus({ type: '', text: '' });

    try {
      await axios.post(`${API_URL}/upload`, formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          setLoadedBytes(progressEvent.loaded);
          setTotalBytes(progressEvent.total);
        }
      });

      setStatus({ type: 'success', text: 'Files successfully uploaded!' });
      fetchFiles(token); 
      setTimeout(() => { 
        setUploadProgress(0); setLoadedBytes(0); setTotalBytes(0); setFiles([]); 
      }, 3000); 
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        handleLogout();
        alert('Session expired. Please log in again.');
      } else {
        setStatus({ type: 'error', text: 'Upload failed.' });
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (filename) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${filename}"?`)) return; 
    try {
      await axios.delete(`${API_URL}/files/${filename}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchFiles(token); 
    } catch (err) {
      setStatus({ type: 'error', text: `Failed to delete ${filename}` });
    }
  };

  // --- NATIVE SYSTEM DOWNLOAD LOGIC ---
  const handleDownload = (filename) => {
    // Construct a secure URL that includes the JWT token
    const downloadUrl = `${API_URL}/download/${filename}?token=${token}`;
    // Instantly hands the URL to the phone's native download manager
    window.location.href = downloadUrl;
  };

  if (!token) {
    return (
      <div className="container">
        <h2>Server Login</h2>
        <form onSubmit={handleLogin}>
          <div className="input-group">
            <label>Username</label>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
          <div className="input-group">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit">Access Server</button>
        </form>
        {status.text && <p className={`status ${status.type}`}>{status.text}</p>}
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '500px' }}> 
      <h2>Santosh's FS</h2>
      
      <div className="file-input-wrapper">
        <input 
            type="file" 
            multiple 
            onChange={(e) => setFiles(Array.from(e.target.files))} 
            disabled={isUploading} 
        />
        {files.length > 0 && !isUploading && (
          <p style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
            Selected {files.length} file(s) ({formatBytes(files.reduce((acc, curr) => acc + curr.size, 0))})
          </p>
        )}
      </div>

      <button onClick={handleUpload} disabled={files.length === 0 || isUploading}>
        {isUploading ? 'Uploading...' : 'Upload Files'}
      </button>

      {isUploading && (
        <div style={{ marginTop: '20px' }}>
          <div className="progress-container">
            <div className="progress-bar" style={{ width: `${uploadProgress}%` }}></div>
          </div>
          <div style={{ fontSize: '13px', color: '#555', marginTop: '8px', display: 'flex', justifyContent: 'space-between' }}>
            <span>{formatBytes(loadedBytes)} / {formatBytes(totalBytes)}</span>
            <span>{uploadProgress}%</span>
          </div>
        </div>
      )}

      {status.text && <p className={`status ${status.type}`}>{status.text}</p>}

      <div style={{ marginTop: '30px', textAlign: 'left', borderTop: '1px solid #eee', paddingTop: '20px' }}>
        <h3 style={{ fontSize: '16px', color: '#333', marginBottom: '15px' }}>Files on Server</h3>
        
        {serverFiles.length === 0 ? (
          <p style={{ fontSize: '14px', color: '#888' }}>No files found.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, maxHeight: '250px', overflowY: 'auto' }}>
            {serverFiles.map((f, index) => (
              <li key={index} style={{ padding: '10px 0', borderBottom: '1px solid #f5f5f5' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: '10px' }}>
                    <span style={{ fontSize: '14px', color: '#333', display: 'block' }}>{f.name}</span>
                    <span style={{ fontSize: '12px', color: '#888' }}>{formatBytes(f.size)}</span>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                        onClick={() => handleDownload(f.name)}
                        style={{ width: 'auto', padding: '6px 12px', fontSize: '12px', backgroundColor: '#28a745' }}
                    >
                        Download
                    </button>
                    <button 
                        onClick={() => handleDelete(f.name)}
                        style={{ width: 'auto', padding: '6px 12px', fontSize: '12px', backgroundColor: '#dc3545' }}
                    >
                        Delete
                    </button>
                    </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button className="logout-btn" onClick={handleLogout} disabled={isUploading} style={{ marginTop: '30px' }}>
        Log Out
      </button>
    </div>
  );
}

export default App;