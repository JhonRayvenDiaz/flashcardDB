import { useState } from 'react';
import { UserRound, Mail, ShieldCheck, LockKeyhole, Save, Sparkles } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage';
import SuccessMessage from '../components/SuccessMessage';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });
  const [savingPassword, setSavingPassword] = useState(false);
  const initial = (user.fullName || 'S').trim().charAt(0).toUpperCase();

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileMsg({ type: '', text: '' });
    setSavingProfile(true);
    try {
      const response = await api.put('/users/profile', { fullName, email });
      updateUser(response.data);
      setProfileMsg({ type: 'success', text: 'Your profile has been updated.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: getErrorMessage(err) });
    } finally { setSavingProfile(false); }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setPasswordMsg({ type: '', text: '' });
    if (newPassword.length < 8) return setPasswordMsg({ type: 'error', text: 'New password must be at least 8 characters.' });
    if (newPassword !== confirmPassword) return setPasswordMsg({ type: 'error', text: 'New passwords do not match.' });
    setSavingPassword(true);
    try {
      await api.put('/users/password', { currentPassword, newPassword });
      setPasswordMsg({ type: 'success', text: 'Your password has been updated.' });
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (err) {
      setPasswordMsg({ type: 'error', text: getErrorMessage(err) });
    } finally { setSavingPassword(false); }
  };

  return (
    <div className="page-stack">
      <section className="page-heading-row"><div><span className="eyebrow">YOUR ACCOUNT</span><h1>My Profile</h1><p>Manage your personal information and account security.</p></div></section>
      <section className="profile-hero panel">
        <div className="profile-avatar-large">{initial}</div>
        <div className="profile-hero-copy"><span className="eyebrow">FLASHLEARN STUDENT</span><h2>{user.fullName}</h2><span>{user.email}</span></div>
        <div className="profile-member-badge"><ShieldCheck size={15} /> Account active</div>
      </section>
      <div className="profile-grid">
        <form className="panel profile-form" onSubmit={saveProfile}>
          <div className="panel-heading"><div><h2>Personal information</h2><p>Keep your account details up to date.</p></div><span className="settings-title-icon"><UserRound size={18} /></span></div>
          {profileMsg.type === 'error' && <ErrorMessage message={profileMsg.text} />}
          {profileMsg.type === 'success' && <SuccessMessage message={profileMsg.text} />}
          <label className="field-label" htmlFor="profileName">Full name</label><div className="field-control"><UserRound size={17} /><input id="profileName" value={fullName} onChange={(event) => setFullName(event.target.value)} required maxLength={60} /></div>
          <label className="field-label" htmlFor="profileEmail">Email address</label><div className="field-control"><Mail size={17} /><input id="profileEmail" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
          <button className="button button-primary" type="submit" disabled={savingProfile}>{savingProfile ? 'Saving...' : 'Save changes'} <Save size={15} /></button>
        </form>

        <form className="panel profile-form" onSubmit={savePassword}>
          <div className="panel-heading"><div><h2>Account security</h2><p>Choose a strong password you do not use elsewhere.</p></div><span className="settings-title-icon"><LockKeyhole size={18} /></span></div>
          {passwordMsg.type === 'error' && <ErrorMessage message={passwordMsg.text} />}
          {passwordMsg.type === 'success' && <SuccessMessage message={passwordMsg.text} />}
          <label className="field-label" htmlFor="currentPassword">Current password</label><div className="field-control"><LockKeyhole size={17} /><input id="currentPassword" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required autoComplete="current-password" /></div>
          <label className="field-label" htmlFor="newPassword">New password</label><div className="field-control"><LockKeyhole size={17} /><input id="newPassword" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} minLength={8} required autoComplete="new-password" /></div>
          <label className="field-label" htmlFor="confirmPassword">Confirm new password</label><div className="field-control"><LockKeyhole size={17} /><input id="confirmPassword" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required autoComplete="new-password" /></div>
          <button className="button button-primary" type="submit" disabled={savingPassword}>{savingPassword ? 'Updating...' : 'Update password'} <ShieldCheck size={15} /></button>
        </form>
      </div>
      <div className="profile-note"><Sparkles size={17} /><span>Every card is a step forward. Keep showing up for yourself.</span></div>
    </div>
  );
}
