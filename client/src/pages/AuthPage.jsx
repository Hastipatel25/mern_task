import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { AlertBanner } from '../components/AlertBanner';

export function AuthPage({ mode = 'login' }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isRegister = mode === 'register';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (user) {
    const target = location.state?.from?.pathname || '/';
    return <Navigate to={target} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (isRegister && name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: name.trim(), email: trimmedEmail, password, role });
      } else {
        await login({ email: trimmedEmail, password });
      }
      const target = location.state?.from?.pathname || '/';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-card__header">
          <span className="brand-mark brand-mark--lg">M</span>
          <h1>{isRegister ? 'Create an Account' : 'Welcome Back'}</h1>
          <p>
            {isRegister
              ? 'Register once to access all 10 integrated MERN modules.'
              : 'Sign in to access your private notes, contacts, and workspace.'}
          </p>
        </div>

        <AlertBanner message={error} onDismiss={() => setError('')} />

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isRegister && (
            <div className="field">
              <label htmlFor="auth-name" className="field__label">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                className="field__input"
                placeholder="e.g., Alex Morgan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={submitting}
                required
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email" className="field__label">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              className="field__input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password" className="field__label">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="field__input"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          {isRegister && (
            <div className="field">
              <label htmlFor="auth-role" className="field__label">
                Account Role
              </label>
              <select
                id="auth-role"
                className="field__input"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={submitting}
              >
                <option value="user">User (Standard access)</option>
                <option value="admin">Admin (Can manage students &amp; quiz bank)</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            className="btn btn--primary btn--full"
            disabled={submitting}
          >
            {submitting
              ? isRegister
                ? 'Creating account...'
                : 'Signing in...'
              : isRegister
              ? 'Register'
              : 'Log In'}
          </button>
        </form>

        <p className="auth-card__switch">
          {isRegister ? (
            <>
              Already have an account? <Link to="/login">Log in</Link>
            </>
          ) : (
            <>
              Need an account? <Link to="/register">Register here</Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
