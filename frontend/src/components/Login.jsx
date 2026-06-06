import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

export const Login = () => {
  const { login, signup } = useApp();
  
  const [isSignup, setIsSignup] = useState(false);
  
  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Signup fields
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  const [errorMsg, setErrorMsg] = useState('');

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) return;

    try {
      await login(loginEmail.trim(), loginPassword);
    } catch (err) {
      setErrorMsg(err.message || 'Invalid email or password');
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    if (!signupName.trim() || !signupEmail.trim() || !signupPassword) return;

    try {
      await signup(
        signupName.trim(), 
        signupEmail.trim(), 
        signupPassword
      );
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed');
    }
  };

  const toggleMode = () => {
    setIsSignup(!isSignup);
    setErrorMsg('');
    setLoginEmail('');
    setLoginPassword('');
    setSignupName('');
    setSignupEmail('');
    setSignupPassword('');
  };

  return (
    <div style={styles.container}>
      <div style={styles.loginCard}>
        {/* Brand */}
        <div style={styles.brandRow}>
          <div style={styles.brandIcon}>✓</div>
          <span style={styles.brandName}>PMS</span>
        </div>

        <h2 style={styles.title}>{isSignup ? 'Create your account' : 'Sign in to your workspace'}</h2>
        <p style={styles.subtitle}>
          {isSignup ? 'Register to start managing your projects' : 'Enter your email and password to log in'}
        </p>

        {errorMsg && <div style={styles.errorBanner}>⚠️ {errorMsg}</div>}

        {/* Render Login Mode */}
        {!isSignup ? (
          <form onSubmit={handleLoginSubmit} style={styles.form}>
            <div className="form-group">
              <label style={styles.label}>Email Address</label>
              <input 
                type="email" 
                placeholder="e.g. gokul@example.com"
                value={loginEmail}
                onChange={e => {
                  setLoginEmail(e.target.value);
                  setErrorMsg('');
                }}
                className="form-control"
                style={styles.input}
                required
              />
            </div>

            <div className="form-group">
              <label style={styles.label}>Password</label>
              <input 
                type="password" 
                placeholder="••••••••"
                value={loginPassword}
                onChange={e => {
                  setLoginPassword(e.target.value);
                  setErrorMsg('');
                }}
                className="form-control"
                style={styles.input}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={styles.submitBtn}>
              Sign In
            </button>

            <p style={styles.toggleText}>
              Don't have an account?{' '}
              <button type="button" onClick={toggleMode} style={styles.linkBtn}>
                Sign Up
              </button>
            </p>
          </form>
        ) : (
          /* Render Signup Mode */
          <form onSubmit={handleSignupSubmit} style={styles.form}>
            <div className="form-group">
              <label style={styles.label}>Full Name *</label>
              <input 
                type="text" 
                placeholder="e.g. Gokul Sujan"
                value={signupName}
                onChange={e => setSignupName(e.target.value)}
                className="form-control"
                style={styles.input}
                required
              />
            </div>

            <div className="form-group">
              <label style={styles.label}>Email Address *</label>
              <input 
                type="email" 
                placeholder="e.g. gokul@example.com"
                value={signupEmail}
                onChange={e => setSignupEmail(e.target.value)}
                className="form-control"
                style={styles.input}
                required
              />
            </div>

            <div className="form-group">
              <label style={styles.label}>Password *</label>
              <input 
                type="password" 
                placeholder="Choose a strong password"
                value={signupPassword}
                onChange={e => setSignupPassword(e.target.value)}
                className="form-control"
                style={styles.input}
                required
              />
            </div>



            <button type="submit" className="btn btn-primary" style={styles.submitBtn}>
              Register & Sign In
            </button>

            <p style={styles.toggleText}>
              Already have an account?{' '}
              <button type="button" onClick={toggleMode} style={styles.linkBtn}>
                Sign In
              </button>
            </p>
          </form>
        )}


      </div>
    </div>
  );
};

const styles = {
  container: {
    height: '100vh',
    width: '100vw',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'var(--bg-primary)',
    fontFamily: 'Inter, sans-serif'
  },
  loginCard: {
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-lg)',
    boxShadow: 'var(--shadow-lg)',
    padding: '40px',
    width: '440px',
    display: 'flex',
    flexDirection: 'column'
  },
  brandRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '28px'
  },
  brandIcon: {
    width: '28px',
    height: '28px',
    borderRadius: '6px',
    backgroundColor: 'var(--color-accent)',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '16px'
  },
  brandName: {
    fontWeight: 800,
    fontSize: '18px',
    letterSpacing: '0.05em',
    color: 'var(--text-primary)'
  },
  title: {
    fontSize: '20px',
    fontWeight: 700,
    color: 'var(--text-primary)',
    marginBottom: '8px'
  },
  subtitle: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    marginBottom: '24px'
  },
  errorBanner: {
    backgroundColor: 'var(--color-danger-light)',
    color: 'var(--color-danger)',
    border: '1px solid #fee2e2',
    borderRadius: 'var(--radius-sm)',
    padding: '10px 14px',
    fontSize: '12px',
    fontWeight: 500,
    marginBottom: '20px'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px'
  },
  label: {
    fontSize: '12px',
    fontWeight: 500,
    color: 'var(--text-secondary)',
    marginBottom: '4px'
  },
  input: {
    padding: '10px 14px',
    fontSize: '14px',
    borderRadius: 'var(--radius-sm)'
  },
  submitBtn: {
    padding: '10px 14px',
    fontSize: '14px',
    fontWeight: 600,
    width: '100%',
    cursor: 'pointer',
    marginTop: '6px'
  },
  toggleText: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    textAlign: 'center',
    marginTop: '12px'
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--color-accent)',
    fontWeight: 600,
    cursor: 'pointer',
    padding: 0,
    textDecoration: 'underline'
  },

};
export default Login;
