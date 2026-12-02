import React, { useState, useEffect } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Copy01Icon, CheckIcon } from '@hugeicons/core-free-icons';
import { getProjects, getProjectApiKeys, createProjectApiKey, revokeProjectApiKey } from '../services/webhookApi';

export default function SettingsView({ onCopyText }) {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [apiKeys, setApiKeys] = useState([]);
  const [newKeyData, setNewKeyData] = useState(null);
  const [keyName, setKeyName] = useState('');
  const [loadingKeys, setLoadingKeys] = useState(false);
  const [generatingKey, setGeneratingKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedProjectId, setCopiedProjectId] = useState(false);
  const [keyError, setKeyError] = useState('');

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    setKeyError('');
    try {
      const data = await getProjects();
      setProjects(data);
      if (data.length > 0) {
        setSelectedProject(data[0]);
        loadKeys(data[0].publicId || data[0].id);
      }
    } catch (err) {
      setKeyError(err.message || 'Failed to load projects');
    }
  };

  const loadKeys = async (projectId) => {
    setLoadingKeys(true);
    try {
      const keys = await getProjectApiKeys(projectId);
      setApiKeys(keys);
    } catch (err) {
      setKeyError(err.message || 'Failed to load API keys');
    } finally {
      setLoadingKeys(false);
    }
  };

  const handleProjectChange = (e) => {
    const val = e.target.value;
    const found = projects.find((p) => String(p.publicId || p.id) === val);
    if (found) {
      setSelectedProject(found);
      setNewKeyData(null);
      loadKeys(found.publicId || found.id);
    }
  };

  const handleGenerateKey = async (e) => {
    e.preventDefault();
    if (!selectedProject) return;
    setGeneratingKey(true);
    setKeyError('');
    try {
      const res = await createProjectApiKey(
        selectedProject.publicId || selectedProject.id,
        keyName || 'Live SDK Key'
      );
      setNewKeyData(res);
      setKeyName('');
      loadKeys(selectedProject.publicId || selectedProject.id);
      onCopyText?.(res.apiKey, 'API Key generated — store it securely');
    } catch (err) {
      setKeyError(err.message || 'Failed to generate API key');
    } finally {
      setGeneratingKey(false);
    }
  };

  const handleRevokeKey = async (keyId) => {
    if (!selectedProject) return;
    setKeyError('');
    try {
      await revokeProjectApiKey(selectedProject.publicId || selectedProject.id, keyId);
      loadKeys(selectedProject.publicId || selectedProject.id);
      onCopyText?.('', 'API Key revoked');
    } catch (err) {
      setKeyError(err.message || 'Failed to revoke API key');
    }
  };

  const activeProjectId = selectedProject?.publicId || selectedProject?.id || '';

  const handleCopyProjectId = () => {
    if (!activeProjectId) return;
    navigator.clipboard.writeText(activeProjectId);
    setCopiedProjectId(true);
    onCopyText?.(activeProjectId, 'Project ID copied to clipboard');
    setTimeout(() => setCopiedProjectId(false), 1800);
  };

  const handleCopyGeneratedKey = () => {
    if (!newKeyData?.apiKey) return;
    navigator.clipboard.writeText(newKeyData.apiKey);
    setCopiedKey(true);
    onCopyText?.(newKeyData.apiKey, 'API Key copied to clipboard');
    setTimeout(() => setCopiedKey(false), 1800);
  };

  return (
    <div className="dashboard-card">
      {/* Header Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
          paddingBottom: '16px',
          borderBottom: '1px solid var(--border-card-subtle)',
        }}
      >
        <div>
          <h2 className="card-title">PROJECT &amp; API KEYS</h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Credentials required by <code className="code-text" style={{ color: 'var(--primary)', fontWeight: 600 }}>@hookpal/sdk</code> to authenticate and capture incoming webhooks.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {projects.length > 1 && (
            <select
              className="status-select"
              value={activeProjectId}
              onChange={handleProjectChange}
              aria-label="Select Project"
            >
              {projects.map((proj) => (
                <option key={proj.id} value={proj.publicId || proj.id}>
                  {proj.name}
                </option>
              ))}
            </select>
          )}

          {selectedProject && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: 'var(--bg-card-secondary)',
                border: '1px solid var(--border-card)',
                padding: '6px 10px 6px 12px',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>
                Project ID:
              </span>
              <code className="code-text" style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-black)' }}>
                {activeProjectId}
              </code>
              <button
                type="button"
                onClick={handleCopyProjectId}
                className="copy-icon-btn"
                title="Copy Project ID"
              >
                <HugeiconsIcon icon={copiedProjectId ? CheckIcon : Copy01Icon} size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Error Alert */}
      {keyError && (
        <div
          style={{
            marginTop: '16px',
            padding: '10px 14px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--danger-bg)',
            border: '1px solid var(--danger-border)',
            color: 'var(--danger-text)',
            fontSize: '12.5px',
            fontWeight: 500,
          }}
        >
          {keyError}
        </div>
      )}

      {/* Generate Key Toolbar */}
      <form onSubmit={handleGenerateKey} className="table-toolbar" style={{ justifyContent: 'flex-start' }}>
        <input
          type="text"
          className="form-input"
          placeholder="Key label (e.g. Production Backend)"
          value={keyName}
          onChange={(e) => setKeyName(e.target.value)}
          style={{ width: '300px', maxWidth: '100%' }}
        />
        <button
          type="submit"
          className="btn-primary"
          disabled={generatingKey || !selectedProject}
          style={{
            height: '38px',
            opacity: generatingKey || !selectedProject ? 0.65 : 1,
            cursor: generatingKey || !selectedProject ? 'not-allowed' : 'pointer',
          }}
        >
          {generatingKey ? 'Generating...' : '+ Generate New API Key'}
        </button>
      </form>

      {/* Newly Generated Key Banner */}
      {newKeyData && (
        <div
          style={{
            backgroundColor: 'var(--bg-code)',
            border: '1px solid var(--primary)',
            borderRadius: 'var(--radius-md)',
            padding: '14px 16px',
            marginBottom: '16px',
            boxShadow: '0 0 0 2px var(--primary-light)',
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 600, color: '#FFFFFF', marginBottom: '4px' }}>
            Secret API Key Generated — Copy it now
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-inverse-muted)', marginBottom: '10px' }}>
            This secret key is displayed only once. Save it in your <code className="code-text" style={{ color: '#D8B4FE' }}>.env</code> as <code className="code-text" style={{ color: '#D8B4FE' }}>HOOKPAL_API_KEY</code>.
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              backgroundColor: 'var(--bg-code-dark)',
              border: '1px solid var(--border-dark)',
              borderRadius: 'var(--radius-sm)',
              padding: '8px 12px',
            }}
          >
            <code className="code-text" style={{ fontSize: '12.5px', color: '#FFFFFF', wordBreak: 'break-all' }}>
              {newKeyData.apiKey}
            </code>
            <button
              type="button"
              onClick={handleCopyGeneratedKey}
              className="btn-primary"
              style={{ padding: '6px 12px', fontSize: '12px', flexShrink: 0 }}
            >
              <HugeiconsIcon icon={copiedKey ? CheckIcon : Copy01Icon} size={13} />
              <span>{copiedKey ? 'Copied' : 'Copy Key'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Keys Data Table */}
      <div className="table-responsive" style={{ border: '1px solid var(--border-card-subtle)', borderRadius: 'var(--radius-md)' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Key Prefix</th>
              <th>Status</th>
              <th>Last Used</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {apiKeys.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '24px 14px', color: 'var(--text-subtle)' }}>
                  {loadingKeys ? 'Loading API keys...' : 'No API keys yet. Click "+ Generate New API Key" above.'}
                </td>
              </tr>
            ) : (
              apiKeys.map((k) => (
                <tr key={k.id} className="table-row" style={{ cursor: 'default' }}>
                  <td style={{ fontWeight: 600, color: 'var(--text-black)' }}>{k.name}</td>
                  <td>
                    <code className="code-text" style={{ color: 'var(--primary-text)', fontWeight: 600 }}>
                      {k.keyPrefix}
                    </code>
                  </td>
                  <td>
                    <span className={k.isActive ? 'badge-completed' : 'badge-failed'}>
                      {k.isActive ? 'Active' : 'Revoked'}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>
                    {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="actions-cell">
                    {k.isActive && (
                      <button
                        type="button"
                        onClick={() => handleRevokeKey(k.id)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--danger-border)',
                          backgroundColor: 'var(--danger-bg)',
                          color: 'var(--danger-text)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
