import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, UserRound, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import AuthLayout from '../components/AuthLayout';
import ErrorMessage from '../components/ErrorMessage';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirm) return setError('Passwords do not match.');

    setSubmitting(true);
    try {
      await register(fullName, email, password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout mode="register" title="Create your account" subtitle="Start building better study habits today.">
      <form onSubmit={handleSubmit} className="auth-form auth-form-register">
        <ErrorMessage message={error} />
        <label className="field-label" htmlFor="fullName">Full name</label>
        <div className="field-control">
          <UserRound size={18} />
          <input id="fullName" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your full name" autoComplete="name" minLength={2} maxLength={60} required />
        </div>

        <label className="field-label" htmlFor="email">Email address</label>
        <div className="field-control">
          <Mail size={18} />
          <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required />
        </div>

        <label className="field-label" htmlFor="password">Password</label>
        <div className="field-control">
          <Lock size={18} />
          <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" autoComplete="new-password" minLength={8} required />
          <button type="button" className="field-icon-button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div>
        <p className="field-hint">Use at least 8 characters.</p>

        <label className="field-label" htmlFor="confirm">Confirm password</label>
        <div className="field-control">
          <Lock size={18} />
          <input id="confirm" type={showConfirm ? 'text' : 'password'} value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Re-enter your password" autoComplete="new-password" required />
          <button type="button" className="field-icon-button" onClick={() => setShowConfirm((value) => !value)} aria-label={showConfirm ? 'Hide password' : 'Show password'}>{showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div>

        <button type="submit" className="button button-primary auth-submit" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Create account'} <ArrowRight size={17} />
        </button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthLayout>
  );
}
