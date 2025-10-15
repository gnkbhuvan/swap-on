import React, { useState, useEffect } from 'react';
import { ImageCacheStorage, AnalyticsStorage, SettingsStorage } from '../../utils/storage.js';
import { DateUtils } from '../../utils/helpers.js';
import './UsageStats.css';

const UsageStats = ({ personaExists, extensionEnabled }) => {
  const [stats, setStats] = useState({
    cacheStats: { count: 0, totalSize: 0 },
    analytics: { events: [] },
    settings: {}
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [cacheStats, analytics, settings] = await Promise.all([
        ImageCacheStorage.getCacheStats(),
        AnalyticsStorage.getAnalytics(),
        SettingsStorage.getSettings()
      ]);

      setStats({
        cacheStats,
        analytics,
        settings
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const getImageGenerationCount = () => {
    return stats.analytics.events.filter(event => 
      event.event === 'image_generation'
    ).length;
  };

  const getCacheHitRate = () => {
    const cacheHits = stats.analytics.events.filter(event => 
      event.event === 'cache_hit'
    ).length;
    const cacheMisses = stats.analytics.events.filter(event => 
      event.event === 'cache_miss'
    ).length;
    const total = cacheHits + cacheMisses;
    
    if (total === 0) return 0;
    return Math.round((cacheHits / total) * 100);
  };

  const getLastActivity = () => {
    if (stats.analytics.events.length === 0) return null;
    
    const lastEvent = stats.analytics.events[stats.analytics.events.length - 1];
    return DateUtils.getRelativeTime(lastEvent.timestamp);
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const clearCache = async () => {
    if (confirm('Are you sure you want to clear all cached images? This will increase API usage.')) {
      try {
        await ImageCacheStorage.clearCache();
        await loadStats();
        alert('Cache cleared successfully!');
      } catch (error) {
        console.error('Error clearing cache:', error);
        alert('Failed to clear cache. Please try again.');
      }
    }
  };

  if (loading) {
    return (
      <div className="usage-stats-loading">
        <div className="loading-spinner"></div>
        <span>Loading statistics...</span>
      </div>
    );
  }

  return (
    <div className="usage-stats">
      {/* Status Overview */}
      <div className="status-overview">
        <div className={`status-card ${personaExists ? 'success' : 'warning'}`}>
          <div className="status-icon">
            {personaExists ? '✅' : '⚠️'}
          </div>
          <div className="status-content">
            <h3>Persona Status</h3>
            <p>{personaExists ? 'Persona configured' : 'Persona not set up'}</p>
          </div>
        </div>
        
        <div className={`status-card ${extensionEnabled ? 'success' : 'error'}`}>
          <div className="status-icon">
            {extensionEnabled ? '🟢' : '🔴'}
          </div>
          <div className="status-content">
            <h3>Extension Status</h3>
            <p>{extensionEnabled ? 'Active' : 'Inactive'}</p>
          </div>
        </div>
      </div>

      {/* Statistics Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{getImageGenerationCount()}</div>
          <div className="stat-label">Images Generated</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.cacheStats.count}</div>
          <div className="stat-label">Cached Images</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{getCacheHitRate()}%</div>
          <div className="stat-label">Cache Hit Rate</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{formatBytes(stats.cacheStats.totalSize)}</div>
          <div className="stat-label">Cache Size</div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="activity-section">
        <h3>Recent Activity</h3>
        {getLastActivity() ? (
          <p className="last-activity">Last activity: {getLastActivity()}</p>
        ) : (
          <p className="no-activity">No recent activity</p>
        )}
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <h3>Quick Actions</h3>
        <div className="action-buttons">
          <button 
            className="button button-secondary"
            onClick={loadStats}
          >
            🔄 Refresh Stats
          </button>
          
          <button 
            className="button button-secondary"
            onClick={clearCache}
            disabled={stats.cacheStats.count === 0}
          >
            🗑️ Clear Cache
          </button>
        </div>
      </div>

      {/* Storage Usage */}
      <div className="storage-section">
        <h3>Storage Usage</h3>
        <div className="storage-bar">
          <div 
            className="storage-fill"
            style={{ 
              width: `${Math.min((stats.cacheStats.totalSize / (5 * 1024 * 1024)) * 100, 100)}%` 
            }}
          ></div>
        </div>
        <p className="storage-info">
          {formatBytes(stats.cacheStats.totalSize)} of 5 MB used
        </p>
      </div>

      {/* Tips */}
      <div className="tips-section">
        <h3>💡 Tips</h3>
        <ul className="tips-list">
          {!personaExists && (
            <li>Set up your persona to start using virtual try-on</li>
          )}
          {!extensionEnabled && (
            <li>Enable the extension to use it on shopping sites</li>
          )}
          <li>Visit Shopify-based stores to see virtual try-on options</li>
          <li>Clear cache if you're experiencing issues</li>
        </ul>
      </div>
    </div>
  );
};

export default UsageStats;