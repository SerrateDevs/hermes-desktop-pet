/**
 * Settings panel — opens as a separate route (#/settings).
 *
 * Lets the user configure the Hermes API server connection.
 */

import { useState, useEffect } from 'react';
import type { AppSettings } from '../../../shared/types';

export default function SettingsPanel() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    window.pet.getSettings().then(setSettings);
  }, []);

  if (!settings) {
    return <div style={loadingStyle}>Loading...</div>;
  }

  const handleSave = async () => {
    await window.pet.setSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div style={containerStyle}>
      <h1 style={titleStyle}>Desktop Pet — Settings</h1>

      <section style={sectionStyle}>
        <h2 style={sectionTitleStyle}>Hermes Agent Connection</h2>
        <p style={descStyle}>
          Configure the Hermes Agent API server. The pet will send chat
          requests to this endpoint.
        </p>

        <label style={labelStyle}>API Server URL</label>
        <input
          style={inputStyle}
          type="text"
          value={settings.hermes.baseUrl}
          onChange={(e) =>
            setSettings({
              ...settings,
              hermes: { ...settings.hermes, baseUrl: e.target.value },
            })
          }
          placeholder="http://127.0.0.1:8642"
        />

        <label style={labelStyle}>API Key (optional if server has none)</label>
        <input
          style={inputStyle}
          type="password"
          value={settings.hermes.apiKey}
          onChange={(e) =>
            setSettings({
              ...settings,
              hermes: { ...settings.hermes, apiKey: e.target.value },
            })
          }
          placeholder="Leave empty if no key set"
        />

        <label style={labelStyle}>Model Name</label>
        <input
          style={inputStyle}
          type="text"
          value={settings.hermes.model}
          onChange={(e) =>
            setSettings({
              ...settings,
              hermes: { ...settings.hermes, model: e.target.value },
            })
          }
          placeholder="hermes-agent"
        />
      </section>

      <section style={sectionStyle}>
        <h2 style={sectionTitleStyle}>Pet Behavior</h2>

        <label style={labelStyle}>Walk Speed (px/sec)</label>
        <input
          style={inputStyle}
          type="number"
          min="10"
          max="120"
          value={settings.petSpeed}
          onChange={(e) =>
            setSettings({ ...settings, petSpeed: Number(e.target.value) || 30 })
          }
        />
      </section>

      <div style={buttonRowStyle}>
        {saved && <span style={savedStyle}>✓ Saved!</span>}
        <button style={saveButtonStyle} onClick={handleSave}>
          Save Settings
        </button>
      </div>

      <div style={helpStyle}>
        <h3 style={{ fontSize: '12px', marginBottom: '8px', color: '#94a3b8' }}>
          How to enable the Hermes API server
        </h3>
        <p>
          Add this to your <code style={codeStyle}>~/.hermes/config.yaml</code>:
        </p>
        <pre style={preStyle}>{`gateway:
  api_server:
    enabled: true
    port: 8642
    host: 127.0.0.1
    key: your-secret-key`}</pre>
        <p style={{ marginTop: '8px' }}>
          Then run <code style={codeStyle}>hermes gateway start</code>.
        </p>
      </div>
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────

const containerStyle: React.CSSProperties = {
  padding: '24px',
  fontFamily: "'Segoe UI', system-ui, sans-serif",
  background: '#0f172a',
  color: '#e2e8f0',
  height: '100vh',
  overflowY: 'auto',
  scrollbarWidth: 'thin',
  scrollbarColor: 'rgba(255,255,255,0.15) transparent',
  boxSizing: 'border-box',
};

const titleStyle: React.CSSProperties = {
  fontSize: '20px',
  marginBottom: '20px',
};

const sectionStyle: React.CSSProperties = {
  marginBottom: '24px',
  padding: '16px',
  background: 'rgba(255,255,255,0.03)',
  borderRadius: '8px',
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: '15px',
  marginBottom: '8px',
};

const descStyle: React.CSSProperties = {
  fontSize: '12px',
  color: '#94a3b8',
  marginBottom: '12px',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '12px',
  color: '#cbd5e1',
  marginBottom: '4px',
  marginTop: '10px',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 10px',
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '6px',
  color: '#e2e8f0',
  fontSize: '13px',
  outline: 'none',
};

const buttonRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  marginTop: '16px',
};

const saveButtonStyle: React.CSSProperties = {
  padding: '8px 20px',
  background: 'rgba(52, 211, 153, 0.15)',
  border: '1px solid rgba(52, 211, 153, 0.3)',
  borderRadius: '6px',
  color: '#34d399',
  fontSize: '13px',
  cursor: 'pointer',
};

const savedStyle: React.CSSProperties = {
  color: '#34d399',
  fontSize: '12px',
};

const helpStyle: React.CSSProperties = {
  marginTop: '24px',
  padding: '16px',
  background: 'rgba(255,255,255,0.02)',
  borderRadius: '8px',
  fontSize: '12px',
  color: '#64748b',
  lineHeight: 1.5,
};

const codeStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.08)',
  padding: '1px 4px',
  borderRadius: '3px',
  fontSize: '11px',
  color: '#6ee7b7',
};

const preStyle: React.CSSProperties = {
  background: 'rgba(0,0,0,0.3)',
  padding: '12px',
  borderRadius: '6px',
  fontSize: '12px',
  overflow: 'auto',
  color: '#94a3b8',
  marginTop: '8px',
};

const loadingStyle: React.CSSProperties = {
  padding: '40px',
  textAlign: 'center',
  color: '#64748b',
  fontFamily: "'Segoe UI', sans-serif",
};
