import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  Video, 
  UploadCloud, 
  FileText, 
  Trash2, 
  Copy, 
  Download, 
  Search, 
  ArrowLeft,
  CheckCircle,
  Play,
  Pause,
  Clock,
  AlertTriangle,
  RefreshCw,
  Eye,
  FileCheck
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard', 'list', 'detail'
  const [stats, setStats] = useState({ total: 0, pending: 0, waiting: 0, running: 0, completed: 0, failed: 0 });
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [transcriptData, setTranscriptData] = useState({ segments: [], raw_transcript: '' });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('upload_date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [uploads, setUploads] = useState([]);
  const [selectedModels, setSelectedModels] = useState({});
  const [splitSegments, setSplitSegments] = useState({});
  const [selectedChunkIndex, setSelectedChunkIndex] = useState(null);
  const [editedSegments, setEditedSegments] = useState([]);
  const [isDirty, setIsDirty] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: null });
  const fileInputRef = useRef(null);
  const mediaRef = useRef(null);
  const timelineContainerRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeSegmentIndex, setActiveSegmentIndex] = useState(-1);
  const [zoomScale, setZoomScale] = useState(15); // Default 15px per second

  const isAudioFile = (filename) => {
    if (!filename) return false;
    const ext = filename.substring(filename.lastIndexOf('.')).toLowerCase();
    return ['.mp3', '.wav'].includes(ext);
  };

  const handleTimeUpdate = () => {
    if (mediaRef.current) {
      setCurrentTime(mediaRef.current.currentTime);
    }
  };

  const handleSegmentClick = (start) => {
    if (mediaRef.current) {
      mediaRef.current.currentTime = start;
      mediaRef.current.play().catch(() => {});
    }
  };

  const getGridTicks = () => {
    const duration = selectedVideo ? selectedVideo.duration || 100 : 100;
    const ticks = [];
    let interval = 10;
    if (zoomScale < 10) interval = 30;
    else if (zoomScale < 25) interval = 10;
    else if (zoomScale < 50) interval = 5;
    else interval = 2;

    for (let t = 0; t <= duration; t += interval) {
      ticks.push(t);
    }
    return ticks;
  };

  // Sync scroll transcript segment into view
  useEffect(() => {
    if (activeTab !== 'detail') return;
    const filtered = getFilteredSegments();
    const activeIdx = filtered.findIndex(seg => currentTime >= seg.start && currentTime < seg.end);
    if (activeIdx !== -1 && activeIdx !== activeSegmentIndex) {
      setActiveSegmentIndex(activeIdx);
      const activeEl = document.getElementById(`segment-${filtered[activeIdx].originalIndex}`);
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, [currentTime, editedSegments, selectedChunkIndex, activeTab]);

  // Sync scroll horizontal timeline viewport
  useEffect(() => {
    if (timelineContainerRef.current && activeTab === 'detail') {
      const playheadPosition = currentTime * zoomScale;
      const containerWidth = timelineContainerRef.current.clientWidth;
      timelineContainerRef.current.scrollLeft = playheadPosition - containerWidth / 2;
    }
  }, [currentTime, activeTab, zoomScale]);

  // Fetch Dashboard Stats
  const fetchStats = async () => {
    try {
      const res = await fetch(`${API_URL}/dashboard/statistics`);
      const data = await res.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  // Fetch Videos List
  const fetchVideos = async () => {
    try {
      const params = new URLSearchParams({
        search,
        status: statusFilter,
        sort_by: sortBy,
        order: sortOrder
      });
      const res = await fetch(`${API_URL}/videos?${params}`);
      const data = await res.json();
      if (data.success) {
        setVideos(data.data);
      }
    } catch (err) {
      console.error('Error fetching videos:', err);
    }
  };

  // Fetch Transcript Details
  const fetchTranscript = async (id) => {
    try {
      setSelectedChunkIndex(null);
      setCurrentTime(0);
      setActiveSegmentIndex(-1);
      const res = await fetch(`${API_URL}/videos/${id}/transcript`);
      const data = await res.json();
      if (data.success) {
        setTranscriptData(data.data);
        const segmentsWithIdx = (data.data.segments || []).map((seg, idx) => ({ ...seg, originalIndex: idx }));
        setEditedSegments(segmentsWithIdx);
        setIsDirty(false);
        setActiveTab('detail');
      }
    } catch (err) {
      console.error('Error fetching transcript:', err);
    }
  };

  // Handle Segment Text Change
  const handleSegmentTextChange = (originalIndex, newText) => {
    setEditedSegments(prev => prev.map(seg => 
      seg.originalIndex === originalIndex ? { ...seg, text: newText } : seg
    ));
    setIsDirty(true);
  };

  // Handle Segment Time Change
  const handleSegmentTimeChange = (originalIndex, field, value) => {
    const parsedVal = parseFloat(value);
    if (isNaN(parsedVal)) return;
    setEditedSegments(prev => prev.map(seg => 
      seg.originalIndex === originalIndex ? { ...seg, [field]: parsedVal } : seg
    ));
    setIsDirty(true);
  };

  // Handle Delete Segment
  const handleDeleteSegment = (originalIndex) => {
    const updated = editedSegments
      .filter(seg => seg.originalIndex !== originalIndex)
      .map((seg, idx) => ({ ...seg, originalIndex: idx }));
    setEditedSegments(updated);
    setIsDirty(true);
  };

  // Handle Merge Segment with next segment
  const handleMergeSegment = (originalIndex) => {
    if (originalIndex >= editedSegments.length - 1) return;
    const current = editedSegments[originalIndex];
    const next = editedSegments[originalIndex + 1];
    
    const mergedSegment = {
      ...current,
      end: Math.max(current.end, next.end),
      text: (current.text.trim() + " " + next.text.trim()).trim()
    };

    const updated = [];
    for (let i = 0; i < editedSegments.length; i++) {
      if (i === originalIndex) {
        updated.push(mergedSegment);
      } else if (i === originalIndex + 1) {
        continue; // Skip next segment
      } else {
        updated.push(editedSegments[i]);
      }
    }

    const finalUpdated = updated.map((seg, idx) => ({ ...seg, originalIndex: idx }));
    setEditedSegments(finalUpdated);
    setIsDirty(true);
  };

  // Save changes to database and file
  const handleSaveChanges = async () => {
    if (!selectedVideo) return;
    try {
      const cleanedSegments = editedSegments.map(({ originalIndex, ...rest }) => rest);
      const res = await fetch(`${API_URL}/videos/${selectedVideo.id}/transcript`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ segments: cleanedSegments })
      });
      const data = await res.json();
      if (data.success) {
        setIsDirty(false);
        // Refresh
        const resGet = await fetch(`${API_URL}/videos/${selectedVideo.id}/transcript`);
        const dataGet = await resGet.json();
        if (dataGet.success) {
          setTranscriptData(dataGet.data);
          const segmentsWithIdx = (dataGet.data.segments || []).map((seg, idx) => ({ ...seg, originalIndex: idx }));
          setEditedSegments(segmentsWithIdx);
        }
        alert('Đã lưu các thay đổi transcript thành công!');
      } else {
        alert('Lỗi: ' + data.message);
      }
    } catch (err) {
      console.error('Error saving transcript edits:', err);
      alert('Không thể kết nối để lưu thay đổi.');
    }
  };

  const getFilteredSegments = () => {
    if (selectedChunkIndex === null) {
      return editedSegments;
    }
    const chunk = transcriptData.chunks[selectedChunkIndex];
    if (!chunk) return [];
    return editedSegments.filter(seg => seg.start >= chunk.start && seg.start < chunk.end);
  };

  const handleDownload = async (format, chunkIndex = null) => {
    if (!selectedVideo) return;
    try {
      const url = `${API_URL}/videos/${selectedVideo.id}/export?format=${format}${chunkIndex !== null ? `&chunk_index=${chunkIndex}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch file');
      
      const disposition = res.headers.get('content-disposition');
      let filename = `${selectedVideo.filename.replace(/\.[^/.]+$/, "")}`;
      if (chunkIndex !== null) {
        filename += `_chunk_${chunkIndex + 1}`;
      }
      filename += `.${format}`;

      if (disposition && disposition.indexOf('attachment') !== -1) {
        const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
        const matches = filenameRegex.exec(disposition);
        if (matches != null && matches[1]) { 
          let tempName = matches[1].replace(/['"]/g, '');
          if (tempName.startsWith("UTF-8''")) {
            tempName = decodeURIComponent(tempName.substring(7));
          } else {
            tempName = decodeURIComponent(tempName);
          }
          filename = tempName;
        }
      }

      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Download error:', err);
      alert('Lỗi khi tải file: ' + err.message);
    }
  };

  // Delete Video
  const handleDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: 'Xác nhận xóa video',
      message: 'Bạn có chắc chắn muốn xóa video này và toàn bộ dữ liệu liên quan? Hành động này không thể hoàn tác.',
      onConfirm: async () => {
        try {
          const res = await fetch(`${API_URL}/videos/${id}`, { method: 'DELETE' });
          const data = await res.json();
          if (data.success) {
            fetchVideos();
            fetchStats();
            if (selectedVideo && selectedVideo.id === id) {
              setSelectedVideo(null);
              setActiveTab('list');
            }
          }
        } catch (err) {
          console.error('Error deleting video:', err);
        }
      }
    });
  };

  // Start AI process for a video
  const handleProcessVideo = async (id, model = 'small', split = true) => {
    try {
      const res = await fetch(`${API_URL}/videos/${id}/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, split_segments: split })
      });
      const data = await res.json();
      if (data.success) {
        fetchVideos();
        fetchStats();
      } else {
        alert(data.message);
      }
    } catch (err) {
      console.error('Error starting transcription:', err);
    }
  };

  // Pause AI process for a video
  const handlePauseVideo = async (id) => {
    try {
      const res = await fetch(`${API_URL}/videos/${id}/pause`, {
        method: 'POST'
      });
      const data = await res.json();
      if (data.success) {
        fetchVideos();
        fetchStats();
      } else {
        alert(data.message);
      }
    } catch (err) {
      console.error('Error pausing transcription:', err);
    }
  };

  // Poll for status updates if there are active jobs in waiting or running
  useEffect(() => {
    fetchStats();
    fetchVideos();
  }, [search, statusFilter, sortBy, sortOrder]);

  useEffect(() => {
    const hasActiveJobs = videos.some(v => v.status === 'WAITING' || v.status === 'RUNNING');
    if (hasActiveJobs) {
      const interval = setInterval(() => {
        fetchStats();
        fetchVideos();
        if (selectedVideo) {
          // If viewing transcript of a video currently running, refresh it
          const currentVid = videos.find(v => v.id === selectedVideo.id);
          if (currentVid && currentVid.status === 'COMPLETED') {
            fetchTranscript(selectedVideo.id);
          }
        }
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [videos, selectedVideo]);

  // Upload Logic (Multi-file)
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    uploadFiles(files);
  };

  const uploadFiles = async (files) => {
    const allowedExtensions = ['.mp4', '.mov', '.mkv', '.avi', '.mp3', '.wav'];
    const validFiles = files.filter(file => {
      const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      return allowedExtensions.includes(ext);
    });

    if (validFiles.length !== files.length) {
      alert('Một số file không đúng định dạng hỗ trợ (mp4, mov, mkv, avi, mp3, wav) đã bị bỏ qua.');
    }

    if (validFiles.length === 0) return;

    // Add to uploads list
    const newUploads = validFiles.map(file => ({
      name: file.name,
      progress: 0,
      status: 'uploading'
    }));
    setUploads(prev => [...prev, ...newUploads]);

    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      const formData = new FormData();
      formData.append('files[]', file);

      // Custom XMLHTTPRequest to track progress
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_URL}/videos/upload`, true);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percentComplete = Math.round((event.loaded / event.total) * 100);
          setUploads(prev => prev.map(up => 
            up.name === file.name ? { ...up, progress: percentComplete } : up
          ));
        }
      };

      xhr.onload = () => {
        if (xhr.status === 202) {
          setUploads(prev => prev.map(up => 
            up.name === file.name ? { ...up, status: 'done', progress: 100 } : up
          ));
          fetchStats();
          fetchVideos();
        } else {
          setUploads(prev => prev.map(up => 
            up.name === file.name ? { ...up, status: 'error' } : up
          ));
        }
      };

      xhr.onerror = () => {
        setUploads(prev => prev.map(up => 
          up.name === file.name ? { ...up, status: 'error' } : up
        ));
      };

      xhr.send(formData);
    }
  };

  const triggerUploadClick = () => {
    fileInputRef.current.click();
  };

  // Helper formatting filesize
  const formatBytes = (bytes, decimals = 2) => {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
  };

  // Format Duration seconds -> mm:ss
  const formatDuration = (secs) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Copy raw transcript
  const copyToClipboard = () => {
    navigator.clipboard.writeText(transcriptData.raw_transcript);
    alert('Đã sao chép transcript vào bộ nhớ tạm!');
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header glass-panel">
        <div className="logo-section">
          <div className="logo-icon">
            <FileText size={28} />
          </div>
          <h1>VidScribe</h1>
        </div>
        <nav className="nav-tabs">
          <button 
            className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard size={18} />
            Dashboard
          </button>
          <button 
            className={`tab-btn ${activeTab === 'list' ? 'active' : ''}`}
            onClick={() => setActiveTab('list')}
          >
            <Video size={18} />
            Danh sách Video
          </button>
        </nav>
      </header>

      {/* DASHBOARD TAB */}
      {activeTab === 'dashboard' && (
        <div>
          {/* Stats */}
          <div className="stats-grid">
            <div className="stat-card glass-panel">
              <div className="stat-icon"><Video size={24} color="#e2e8f0" /></div>
              <div className="stat-info">
                <h3>Tổng số video</h3>
                <p>{stats.total}</p>
              </div>
            </div>
            <div className="stat-card glass-panel" style={{ position: 'relative' }}>
              <div className="stat-icon"><UploadCloud size={24} color="#a5b4fc" /></div>
              <div className="stat-info">
                <h3>Chưa dịch</h3>
                <p>{stats.pending}</p>
              </div>
            </div>
            <div className="stat-card glass-panel waiting">
              <div className="stat-icon"><Clock size={24} color="var(--accent)" /></div>
              <div className="stat-info">
                <h3>Đang đợi (Waiting)</h3>
                <p>{stats.waiting}</p>
              </div>
            </div>
            <div className="stat-card glass-panel running">
              <div className="stat-icon"><RefreshCw size={24} color="var(--primary)" className="spin" /></div>
              <div className="stat-info">
                <h3>Đang xử lý (Running)</h3>
                <p>{stats.running}</p>
              </div>
            </div>
            <div className="stat-card glass-panel completed">
              <div className="stat-icon"><CheckCircle size={24} color="var(--secondary)" /></div>
              <div className="stat-info">
                <h3>Hoàn thành</h3>
                <p>{stats.completed}</p>
              </div>
            </div>
            <div className="stat-card glass-panel failed">
              <div className="stat-icon"><AlertTriangle size={24} color="var(--danger)" /></div>
              <div className="stat-info">
                <h3>Lỗi (Failed)</h3>
                <p>{stats.failed}</p>
              </div>
            </div>
          </div>

          {/* Upload Area */}
          <div className="upload-container glass-panel" onClick={triggerUploadClick}>
            <UploadCloud className="upload-icon" size={48} />
            <h2>Kéo thả Video hoặc file Âm thanh của bạn vào đây</h2>
            <p>Định dạng hỗ trợ: MP4, MOV, MKV, AVI, MP3, WAV. Dung lượng tối đa: 1GB.</p>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="file-input" 
              multiple 
              onChange={handleFileChange}
              accept=".mp4,.mov,.mkv,.avi,.mp3,.wav"
            />
          </div>

          {/* Upload Progress List */}
          {uploads.length > 0 && (
            <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
              <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileCheck size={18} /> Tiến trình tải lên
              </h3>
              <div className="progress-list">
                {uploads.map((up, idx) => (
                  <div key={idx} className="progress-item glass-panel" style={{ background: 'rgba(255, 255, 255, 0.01)' }}>
                    <div className="progress-header">
                      <span>{up.name}</span>
                      <span style={{ color: up.status === 'error' ? 'var(--danger)' : 'var(--text-muted)' }}>
                        {up.status === 'uploading' && `${up.progress}%`}
                        {up.status === 'done' && 'Hoàn thành'}
                        {up.status === 'error' && 'Lỗi upload'}
                      </span>
                    </div>
                    {up.status === 'uploading' && (
                      <div className="progress-bar-bg">
                        <div className="progress-bar-fill" style={{ width: `${up.progress}%` }}></div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIDEO LIST TAB */}
      {(activeTab === 'list' || activeTab === 'dashboard') && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <div className="filters-bar">
            <h2>Quản lý Video & Audio</h2>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', width: '100%', justifyContent: 'flex-end', maxWidth: '800px' }}>
              <input 
                type="text" 
                placeholder="Tìm kiếm theo tên file..." 
                className="search-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select 
                className="dropdown-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">Tất cả Trạng thái</option>
                <option value="WAITING">Waiting</option>
                <option value="RUNNING">Running</option>
                <option value="COMPLETED">Completed</option>
                <option value="FAILED">Failed</option>
              </select>
              <select 
                className="dropdown-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="upload_date">Ngày Upload</option>
                <option value="filename">Tên File</option>
                <option value="filesize">Dung lượng</option>
                <option value="duration">Thời lượng</option>
                <option value="processing_time">Thời gian xử lý</option>
              </select>
              <button 
                className="btn btn-secondary"
                onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
              >
                {sortOrder === 'asc' ? 'Tăng dần' : 'Giảm dần'}
              </button>
            </div>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tên File</th>
                  <th>Ngày Upload</th>
                  <th>Thời lượng</th>
                  <th>Dung lượng</th>
                  <th>Trạng thái</th>
                  <th>Thời gian xử lý AI</th>
                  <th style={{ textAlign: 'right' }}>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {videos.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                      Không tìm thấy tệp video/audio nào.
                    </td>
                  </tr>
                ) : (
                  videos.map((vid) => (
                    <tr key={vid.id}>
                      <td style={{ fontWeight: '500' }}>{vid.filename}</td>
                      <td>{new Date(vid.upload_date).toLocaleString('vi-VN')}</td>
                      <td>{vid.duration ? formatDuration(vid.duration) : '--:--'}</td>
                      <td>{formatBytes(vid.filesize)}</td>
                      <td>
                        <span className={`badge ${vid.status.toLowerCase()}`}>
                          {vid.status} {vid.status === 'RUNNING' && vid.progress ? `(${vid.progress}%)` : ''}
                        </span>
                        {vid.status === 'RUNNING' && vid.duration && vid.split_segments === 1 && (
                          <div style={{ marginTop: '8px', fontSize: '11px', textAlign: 'left', background: 'rgba(0, 0, 0, 0.2)', padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--panel-border)', maxWidth: '240px' }}>
                            <div style={{ fontWeight: '600', marginBottom: '4px', color: '#fff' }}>Phân đoạn xử lý:</div>
                            <div style={{ maxHeight: '120px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              {Array.from({ length: Math.ceil(vid.duration / 600) }).map((_, idx) => {
                                const isActive = vid.current_chunk === idx;
                                const isDone = vid.current_chunk > idx;
                                return (
                                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px', color: isDone ? '#4ade80' : isActive ? '#6366f1' : '#94a3b8' }}>
                                    <span style={{ fontWeight: 'bold' }}>{isDone ? '✓' : isActive ? '▶' : '○'}</span>
                                    <span>Đoạn {idx + 1} ({formatDuration(idx * 600)} - {formatDuration(Math.min((idx + 1) * 600, vid.duration))})</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </td>
                      <td>{vid.processing_time ? `${vid.processing_time}s` : '--'}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                          {vid.status === 'COMPLETED' && (
                            <button 
                              className="btn btn-primary"
                              onClick={() => {
                                setSelectedVideo(vid);
                                fetchTranscript(vid.id);
                              }}
                            >
                              <Eye size={16} /> Xem
                            </button>
                          )}
                          {(vid.status === 'PENDING' || vid.status === 'FAILED' || vid.status === 'PAUSED') && (
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                              <select
                                className="select-input"
                                style={{
                                  background: 'rgba(255, 255, 255, 0.05)',
                                  color: '#fff',
                                  border: '1px solid var(--panel-border)',
                                  borderRadius: '6px',
                                  padding: '6px 10px',
                                  fontSize: '13px',
                                  cursor: 'pointer',
                                  outline: 'none'
                                }}
                                value={selectedModels[vid.id] || 'small'}
                                onChange={(e) => setSelectedModels(prev => ({ ...prev, [vid.id]: e.target.value }))}
                              >
                                <option value="tiny">Tiny (Nhanh nhất)</option>
                                <option value="base">Base (Nhanh)</option>
                                <option value="small">Small (Mặc định)</option>
                                <option value="medium">Medium (Chính xác)</option>
                                <option value="large-v3">Large-v3 (Tốt nhất)</option>
                              </select>
                              <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', cursor: 'pointer', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                <input 
                                  type="checkbox" 
                                  checked={splitSegments[vid.id] !== false} 
                                  onChange={(e) => setSplitSegments(prev => ({ ...prev, [vid.id]: e.target.checked }))}
                                />
                                Chia nhỏ {vid.duration && splitSegments[vid.id] !== false ? `(${Math.ceil(vid.duration / 600)} đoạn)` : ''}
                              </label>
                              <button 
                                className="btn btn-primary"
                                style={{ background: vid.status === 'PAUSED' ? 'var(--accent)' : 'var(--secondary)' }}
                                onClick={() => handleProcessVideo(vid.id, selectedModels[vid.id] || 'small', splitSegments[vid.id] !== false)}
                              >
                                <Play size={16} /> {vid.status === 'PAUSED' ? 'Dịch tiếp' : 'Dịch ngay'}
                              </button>
                            </div>
                          )}
                          {(vid.status === 'WAITING' || vid.status === 'RUNNING') && (
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                                {vid.status === 'RUNNING' ? 'Đang xử lý...' : 'Đang chờ...'}
                              </span>
                              <button 
                                className="btn btn-secondary"
                                style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                                onClick={() => handlePauseVideo(vid.id)}
                              >
                                <Pause size={16} /> Tạm dừng
                              </button>
                            </div>
                          )}
                          <button 
                            className="btn btn-danger"
                            onClick={() => handleDelete(vid.id)}
                          >
                            <Trash2 size={16} /> Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DETAIL TRANSCRIPT TAB */}
      {activeTab === 'detail' && selectedVideo && (
        <div className="detail-layout">
          
          {/* Row 1: Actions Header */}
          <div className="glass-panel detail-top-row" style={{ padding: '1.25rem' }}>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
              <button 
                className="btn btn-color-back" 
                onClick={() => {
                  setSelectedVideo(null);
                  setActiveTab('list');
                }}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <ArrowLeft size={16} /> Quay lại danh sách
              </button>
              
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {isDirty && (
                  <button 
                    className="btn btn-primary" 
                    onClick={handleSaveChanges}
                    style={{
                      background: 'var(--primary)',
                      boxShadow: '0 0 12px rgba(99, 102, 241, 0.4)',
                      animation: 'pulse 2s infinite',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <FileCheck size={16} /> Lưu thay đổi
                  </button>
                )}
                <button className="btn btn-color-copy" onClick={copyToClipboard} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Copy size={16} /> Sao chép văn bản
                </button>
                
                {selectedChunkIndex !== null && (
                  <>
                    <button 
                      onClick={() => handleDownload('txt', selectedChunkIndex)}
                      className="btn btn-color-txt"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '12px', padding: '6px 12px' }}
                    >
                      <Download size={14} /> Tải Đoạn {selectedChunkIndex + 1} (TXT)
                    </button>
                    <button 
                      onClick={() => handleDownload('srt', selectedChunkIndex)}
                      className="btn btn-color-srt"
                      style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '12px', padding: '6px 12px' }}
                    >
                      <Download size={14} /> Tải Đoạn {selectedChunkIndex + 1} (SRT)
                    </button>
                  </>
                )}
                <button 
                  onClick={() => handleDownload('txt')}
                  className="btn btn-color-txt"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '12px', padding: '6px 12px' }}
                >
                  <Download size={14} /> Tải cả video (TXT)
                </button>
                <button 
                  onClick={() => handleDownload('srt')}
                  className="btn btn-color-srt"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '12px', padding: '6px 12px' }}
                >
                  <Download size={14} /> Tải cả video (SRT)
                </button>
                <button 
                  onClick={() => handleDownload('vtt')}
                  className="btn btn-color-vtt"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '12px', padding: '6px 12px' }}
                >
                  <Download size={14} /> Tải cả video (VTT)
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Two-column Panel */}
          <div className="detail-middle-row">
            
            {/* Column 1: Video Player, Info, and Chunks */}
            <div className="glass-panel media-player-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <h3 style={{ borderBottom: '1px solid var(--panel-border)', paddingBottom: '0.5rem', color: '#fff', margin: 0 }}>
                Trình Phát Đa Phương Tiện
              </h3>
              
              {transcriptData.file_path ? (
                isAudioFile(selectedVideo.filename) ? (
                  <audio
                    ref={mediaRef}
                    src={`${API_URL.replace('/api/v1', '')}/uploads/${transcriptData.file_path.split(/[\\/]/).pop()}`}
                    controls
                    className="media-element"
                    onTimeUpdate={handleTimeUpdate}
                  />
                ) : (
                  <video
                    ref={mediaRef}
                    src={`${API_URL.replace('/api/v1', '')}/uploads/${transcriptData.file_path.split(/[\\/]/).pop()}`}
                    controls
                    className="media-element"
                    onTimeUpdate={handleTimeUpdate}
                  />
                )
              ) : (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '1rem' }}>
                  Đang tải tệp đa phương tiện...
                </p>
              )}

              {/* Video Info metadata relocated here */}
              <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--panel-border)' }}>
                <h2 style={{ fontSize: '1.2rem', marginBottom: '0.5rem', color: '#fff', wordBreak: 'break-all' }}>{selectedVideo.filename}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0, lineHeight: '1.6' }}>
                  ⏱️ **Thời lượng**: {selectedVideo.duration ? formatDuration(selectedVideo.duration) : '--:--'} <br />
                  📁 **Dung lượng**: {formatBytes(selectedVideo.filesize)} <br />
                  ⚙️ **Thời gian AI xử lý**: {selectedVideo.processing_time ? `${selectedVideo.processing_time}s` : 'Chưa có thông tin'}
                </p>
              </div>

              {/* Chunk tabs selector relocated here */}
              {transcriptData.chunks && transcriptData.chunks.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <h4 style={{ color: '#fff', fontSize: '0.9rem', margin: 0 }}>Phân đoạn nhỏ:</h4>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      className="btn"
                      style={{
                        background: selectedChunkIndex === null ? 'var(--primary)' : 'rgba(255, 255, 255, 0.05)',
                        color: '#fff',
                        borderColor: selectedChunkIndex === null ? 'var(--primary)' : 'var(--panel-border)',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '12px'
                      }}
                      onClick={() => setSelectedChunkIndex(null)}
                    >
                      Toàn bộ Video
                    </button>
                    {transcriptData.chunks.map((chunk, idx) => (
                      <button
                        key={idx}
                        className="btn"
                        style={{
                          background: selectedChunkIndex === idx ? 'var(--primary)' : 'rgba(255, 255, 255, 0.05)',
                          color: '#fff',
                          borderColor: selectedChunkIndex === idx ? 'var(--primary)' : 'var(--panel-border)',
                          padding: '6px 12px',
                          borderRadius: '6px',
                          fontSize: '12px'
                        }}
                        onClick={() => setSelectedChunkIndex(idx)}
                      >
                        Đoạn {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                <p style={{ fontWeight: '600', color: '#fff', marginBottom: '0.25rem' }}>💡 Hướng dẫn nhanh:</p>
                <p>• Nhấp vào nhãn <span style={{ color: 'var(--primary)', fontWeight: 'bold', textDecoration: 'underline' }}>Bắt đầu:</span> của bất kỳ đoạn phụ đề bên phải để di chuyển nhanh video đến mốc thời gian đó (Click-to-Seek).</p>
                <p>• Phân đoạn phụ đề đang phát sẽ tự động được làm nổi bật và cuộn vào màn hình.</p>
              </div>
            </div>

            {/* Column 2: Timeline list */}
            <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', height: '100%', maxHeight: '680px' }}>
              <h3 style={{ marginBottom: '1rem', borderBottom: '1px solid var(--panel-border)', paddingBottom: '0.5rem', color: '#fff', margin: 0 }}>
                Timeline Transcript {selectedChunkIndex !== null ? `(Đoạn ${selectedChunkIndex + 1})` : '(Toàn bộ)'}
              </h3>

              <div className="timeline-container glass-panel" style={{ flex: 1, overflowY: 'auto' }}>
              {getFilteredSegments().length === 0 ? (
                <p style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Không có dữ liệu timeline.
                </p>
              ) : (
                getFilteredSegments().map((seg) => {
                  const isActive = currentTime >= seg.start && currentTime < seg.end;
                  return (
                    <div 
                      key={seg.originalIndex} 
                      id={`segment-${seg.originalIndex}`}
                      className={`timeline-segment ${isActive ? 'active-highlight' : ''}`}
                      style={{ alignItems: 'center' }}
                    >
                      
                      {/* Time Editing Inputs */}
                      <div className="time-input-container">
                        <div className="time-input-row">
                          <span 
                            onClick={() => handleSegmentClick(seg.start)}
                            title="Nhấp để chuyển trình phát đến mốc này"
                            style={{ cursor: 'pointer', color: 'var(--primary)', textDecoration: 'underline', fontWeight: 'bold' }}
                          >
                            Bắt đầu:
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            className="time-number-input"
                            value={seg.start}
                            onChange={(e) => handleSegmentTimeChange(seg.originalIndex, 'start', e.target.value)}
                          />
                        </div>
                        <div className="time-input-row">
                          <span>Kết thúc:</span>
                          <input
                            type="number"
                            step="0.01"
                            className="time-number-input"
                            value={seg.end}
                            onChange={(e) => handleSegmentTimeChange(seg.originalIndex, 'end', e.target.value)}
                          />
                        </div>
                      </div>

                      {/* Textarea Editor */}
                      <div style={{ flex: 1 }}>
                        <textarea
                          className="segment-edit-input"
                          value={seg.text}
                          onChange={(e) => handleSegmentTextChange(seg.originalIndex, e.target.value)}
                          rows={1}
                          onInput={(e) => {
                            e.target.style.height = 'auto';
                            e.target.style.height = e.target.scrollHeight + 'px';
                          }}
                        />
                      </div>

                      {/* Segment Action Buttons */}
                      <div className="segment-actions">
                        {seg.originalIndex < editedSegments.length - 1 && (
                          <button
                            className="btn btn-color-merge"
                            onClick={() => handleMergeSegment(seg.originalIndex)}
                            title="Gộp đoạn này với đoạn ngay sau nó"
                            style={{ padding: '4px 8px', fontSize: '12px' }}
                          >
                            Gộp dưới
                          </button>
                        )}
                        <button
                          className="btn btn-color-delete"
                          onClick={() => handleDeleteSegment(seg.originalIndex)}
                          title="Xóa đoạn này"
                          style={{ padding: '4px 8px', fontSize: '12px' }}
                        >
                          Xóa đoạn
                        </button>
                      </div>

                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Horizontal Visual Timeline Track at the bottom */}
          <div className="glass-panel horizontal-timeline-section" style={{ gridColumn: '1 / -1', padding: '1.5rem', marginTop: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
              <h4 style={{ color: '#fff', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span>🎬 Dòng thời gian trực quan (Timeline Track)</span>
              </h4>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Thời gian: <strong style={{ color: 'var(--primary)' }}>{formatDuration(currentTime)}</strong> / {selectedVideo.duration ? formatDuration(selectedVideo.duration) : '--:--'}
                </span>
                
                {/* Zoom Controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255, 255, 255, 0.03)', padding: '4px 12px', borderRadius: '20px', border: '1px solid var(--panel-border)' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>🔍 Thu nhỏ</span>
                  <input 
                    type="range" 
                    min="5" 
                    max="80" 
                    value={zoomScale} 
                    onChange={(e) => setZoomScale(Number(e.target.value))} 
                    style={{ cursor: 'pointer', accentColor: 'var(--primary)', width: '100px', height: '4px' }}
                  />
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Phóng to</span>
                </div>
              </div>
            </div>
            
            <div 
              ref={timelineContainerRef}
              className="horizontal-timeline-viewport"
              onClick={(e) => {
                if (mediaRef.current && selectedVideo.duration) {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const clickX = e.clientX - rect.left + e.currentTarget.scrollLeft;
                  const targetTime = Math.max(0, Math.min(selectedVideo.duration, clickX / zoomScale));
                  mediaRef.current.currentTime = targetTime;
                  setCurrentTime(targetTime);
                }
              }}
            >
              <div 
                className="horizontal-timeline-track"
                style={{ width: `${(selectedVideo.duration || 100) * zoomScale}px`, padding: '20px 0 0 0' }}
              >
                {/* Dynamic Grid Time Ticks */}
                {getGridTicks().map((t) => (
                  <div 
                    key={t} 
                    className="timeline-grid-tick" 
                    style={{ left: `${t * zoomScale}px` }}
                  >
                    <span className="tick-label">{formatDuration(t)}</span>
                  </div>
                ))}

                {/* Visual Segment Blocks */}
                {editedSegments.map((seg) => {
                  const width = (seg.end - seg.start) * zoomScale;
                  const left = seg.start * zoomScale;
                  const isActive = currentTime >= seg.start && currentTime < seg.end;
                  return (
                    <div
                      key={seg.originalIndex}
                      className={`horizontal-segment-block ${isActive ? 'active-block' : ''}`}
                      style={{
                        left: `${left}px`,
                        width: `${width}px`
                      }}
                      title={`[${formatDuration(seg.start)} - ${formatDuration(seg.end)}] ${seg.text}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSegmentClick(seg.start);
                      }}
                    >
                      <span className="block-text">{seg.text}</span>
                    </div>
                  );
                })}

                {/* Moving Red Playhead Line */}
                <div 
                  className="timeline-playhead"
                  style={{ left: `${currentTime * zoomScale}px` }}
                />
              </div>
            </div>
          </div>

        </div>
      )}

      {/* Custom Confirmation Modal */}
      {confirmModal.isOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 9999
        }}>
          <div className="glass-panel" style={{
            width: '90%',
            maxWidth: '400px',
            padding: '2rem',
            textAlign: 'center',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '12px'
          }}>
            <h3 style={{ marginBottom: '1rem', color: '#fff' }}>{confirmModal.title}</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', fontSize: '0.95rem', lineHeight: '1.5' }}>
              {confirmModal.message}
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <button 
                className="btn btn-secondary" 
                onClick={() => setConfirmModal({ isOpen: false, title: '', message: '', onConfirm: null })}
                style={{ padding: '8px 16px', borderRadius: '6px' }}
              >
                Hủy bỏ
              </button>
              <button 
                className="btn btn-danger" 
                onClick={() => {
                  if (confirmModal.onConfirm) confirmModal.onConfirm();
                  setConfirmModal({ isOpen: false, title: '', message: '', onConfirm: null });
                }}
                style={{ padding: '8px 16px', borderRadius: '6px' }}
              >
                Đồng ý xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
