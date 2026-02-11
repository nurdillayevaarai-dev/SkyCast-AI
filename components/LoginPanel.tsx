import React, { useState, useEffect } from 'react';
import { Cloud, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPanel() {
  const { login, register, logout, isLoggedIn, email } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [formEmail, setFormEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const savedTheme = localStorage.getItem('skycast_theme') as 'light' | 'dark' | null;
    if (savedTheme) setTheme(savedTheme);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setLoading(true);
    try {
      if (isLogin) {
        await login(formEmail, password);
        setMsg('✅ Logged in successfully');
      } else {
        await register(formEmail, password, name);
        setMsg('✅ Registered successfully');
      }
      setFormEmail('');
      setPassword('');
      setName('');
    } catch (e: any) {
      setMsg(`❌ ${e?.message || 'Error'}`);
    } finally {
      setLoading(false);
    }
  };

  const bgColor = theme === 'dark' ? '#1e293b' : '#ffffff';
  const textColor = theme === 'dark' ? '#f1f5f9' : '#1e293b';
  const inputBg = theme === 'dark' ? '#334155' : '#ffffff';
  const inputBorder = theme === 'dark' ? '#475569' : '#cbd5e1';
  const labelColor = theme === 'dark' ? '#cbd5e1' : '#374151';

  if (isLoggedIn) {
    return null; // Don't show LoginPanel when logged in (AccountPanel will show account settings)
  }

  return (
    <div style={{
      backgroundColor: bgColor,
      borderRadius: '1rem',
      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
      padding: '2rem',
      border: `1px solid ${inputBorder}`
    }}>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1.5rem', textAlign: 'center', color: textColor }}>
        {isLogin ? 'Login' : 'Create Account'}
      </h2>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <label style={{ fontSize: '0.875rem', fontWeight: '600', color: labelColor, display: 'block' }}>
          Email
          <input
            type="email"
            value={formEmail}
            onChange={e => setFormEmail(e.target.value)}
            style={{
              marginTop: '0.25rem',
              width: '100%',
              border: `1px solid ${inputBorder}`,
              borderRadius: '0.5rem',
              padding: '0.5rem',
              backgroundColor: inputBg,
              color: textColor,
              fontSize: '0.875rem',
              boxSizing: 'border-box'
            }}
            placeholder="user@example.com"
            required
          />
        </label>

        <label style={{ fontSize: '0.875rem', fontWeight: '600', color: labelColor, display: 'block' }}>
          Password
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={{
              marginTop: '0.25rem',
              width: '100%',
              border: `1px solid ${inputBorder}`,
              borderRadius: '0.5rem',
              padding: '0.5rem',
              backgroundColor: inputBg,
              color: textColor,
              fontSize: '0.875rem',
              boxSizing: 'border-box'
            }}
            placeholder="••••••••"
            required
          />
        </label>

        {!isLogin && (
          <label style={{ fontSize: '0.875rem', fontWeight: '600', color: labelColor, display: 'block' }}>
            Name
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              style={{
                marginTop: '0.25rem',
                width: '100%',
                border: `1px solid ${inputBorder}`,
                borderRadius: '0.5rem',
                padding: '0.5rem',
                backgroundColor: inputBg,
                color: textColor,
                fontSize: '0.875rem',
                boxSizing: 'border-box'
              }}
              placeholder="Your name"
              required
            />
          </label>
        )}

        {msg && <div style={{ fontSize: '0.875rem', padding: '0.75rem', borderRadius: '0.5rem', backgroundColor: theme === 'dark' ? '#334155' : '#f1f5f9', color: textColor }}>{msg}</div>}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '0.5rem',
            borderRadius: '0.5rem',
            backgroundColor: '#2563eb',
            color: 'white',
            fontWeight: '600',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.5 : 1,
            transition: 'background-color 0.2s',
            fontSize: '0.875rem'
          }}
          onMouseOver={(e) => !loading && (e.currentTarget.style.backgroundColor = '#1d4ed8')}
          onMouseOut={(e) => !loading && (e.currentTarget.style.backgroundColor = '#2563eb')}
        >
          {loading ? 'Processing...' : isLogin ? 'Login' : 'Register'}
        </button>
      </form>

      <button
        onClick={() => {
          setIsLogin(!isLogin);
          setMsg('');
        }}
        style={{
          width: '100%',
          marginTop: '1rem',
          fontSize: '0.875rem',
          color: '#2563eb',
          fontWeight: '600',
          border: 'none',
          backgroundColor: 'transparent',
          cursor: 'pointer',
          padding: '0.5rem'
        }}
        onMouseOver={(e) => (e.currentTarget.style.color = '#1d4ed8')}
        onMouseOut={(e) => (e.currentTarget.style.color = '#2563eb')}
      >
        {isLogin ? "Don't have account? Register" : 'Already have account? Login'}
      </button>
    </div>
  );
}
