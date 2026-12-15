import { useEffect, useState } from 'react';
import { AlertBanner } from '../components/AlertBanner';
import { StatusMessage } from '../components/StatusMessage';
import { useAuth } from '../hooks/useAuth';
import { apiFetch, resolveAssetUrl } from '../utils/api';

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);

export function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;
    apiFetch('/profile')
      .then((data) => {
        if (!cancelled && data.user) {
          updateUser(data.user);
          setName(data.user.name || '');
          setEmail(data.user.email || '');
          setPhone(data.user.phone || '');
          setBio(data.user.bio || '');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load profile');
      });

    return () => {
      cancelled = true;
    };
  }, [updateUser]);

  async function handleProfileUpdate(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSavingProfile(true);
    try {
      const data = await apiFetch('/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          bio: bio.trim(),
        }),
      });
      updateUser(data.user);
      setSuccess(data.message || 'Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  }

  function handleFileChange(e) {
    setError('');
    setSuccess('');
    const file = e.target.files && e.target.files[0];
    if (!file) {
      setSelectedFile(null);
      setPreviewUrl('');
      return;
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      setError('Only JPG and PNG image files are allowed.');
      e.target.value = '';
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('Profile photo must be 2 MB or smaller.');
      e.target.value = '';
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handlePhotoUpload(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedFile) {
      setError('Please choose a JPG or PNG file first.');
      return;
    }

    const formData = new FormData();
    formData.append('photo', selectedFile);

    setUploadingPhoto(true);
    try {
      const data = await apiFetch('/profile/photo', {
        method: 'POST',
        body: formData,
      });
      updateUser(data.user);
      setSelectedFile(null);
      setPreviewUrl('');
      setSuccess(data.message || 'Profile photo uploaded.');
    } catch (err) {
      setError(err.message || 'Failed to upload profile photo');
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const data = await apiFetch('/profile/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess(data.message || 'Password updated successfully.');
    } catch (err) {
      setError(err.message || 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  }

  const displayedAvatar = previewUrl || resolveAssetUrl(user?.avatar);
  const initials = (user?.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="module-stack">
      <div className="page-header-row">
        <div>
          <h1 className="page-heading">User Profile</h1>
          <p className="page-subheading">
            Manage your account information, profile photo (JPG/PNG up to 2 MB), and password.
          </p>
        </div>
        <span className={`role-chip role-chip--${user?.role || 'user'}`}>
          Role: {user?.role}
        </span>
      </div>

      <AlertBanner message={error} onDismiss={() => setError('')} />
      <StatusMessage message={success} onDismiss={() => setSuccess('')} />

      <div className="two-col-grid">
        <form className="panel" onSubmit={handlePhotoUpload}>
          <h2 className="panel__title">Profile Photo</h2>
          <div className="avatar-upload-box">
            {displayedAvatar ? (
              <img
                src={displayedAvatar}
                alt={user?.name}
                className="profile-avatar-lg"
              />
            ) : (
              <div className="profile-avatar-placeholder">{initials}</div>
            )}
            <div className="field">
              <label htmlFor="profile-photo-input" className="field__label">
                Choose JPG or PNG (max 2 MB)
              </label>
              <input
                id="profile-photo-input"
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handleFileChange}
                disabled={uploadingPhoto}
              />
            </div>
          </div>
          <div className="panel__actions">
            <button
              type="submit"
              className="btn btn--primary"
              disabled={uploadingPhoto || !selectedFile}
            >
              {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
            </button>
          </div>
        </form>

        <form className="panel" onSubmit={handleProfileUpdate} noValidate>
          <h2 className="panel__title">Account Details</h2>
          <div className="module-stack-sm">
            <div className="field">
              <label htmlFor="prof-name" className="field__label">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                className="field__input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={savingProfile}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="prof-email" className="field__label">
                Email
              </label>
              <input
                id="prof-email"
                type="email"
                className="field__input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={savingProfile}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="prof-phone" className="field__label">
                Phone
              </label>
              <input
                id="prof-phone"
                type="tel"
                className="field__input"
                placeholder="Optional phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={savingProfile}
              />
            </div>
            <div className="field">
              <label htmlFor="prof-bio" className="field__label">
                Bio
              </label>
              <textarea
                id="prof-bio"
                className="field__textarea"
                rows={3}
                placeholder="Tell us a little about yourself..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                disabled={savingProfile}
              />
            </div>
          </div>
          <div className="panel__actions">
            <button
              type="submit"
              className="btn btn--primary"
              disabled={savingProfile}
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>

      <form className="panel" onSubmit={handleChangePassword} noValidate>
        <h2 className="panel__title">Change Password</h2>
        <div className="form-grid-3">
          <div className="field">
            <label htmlFor="curr-pass" className="field__label">
              Current Password
            </label>
            <input
              id="curr-pass"
              type="password"
              className="field__input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={savingPassword}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="new-pass" className="field__label">
              New Password
            </label>
            <input
              id="new-pass"
              type="password"
              className="field__input"
              placeholder="Minimum 6 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={savingPassword}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="conf-pass" className="field__label">
              Confirm New Password
            </label>
            <input
              id="conf-pass"
              type="password"
              className="field__input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={savingPassword}
              required
            />
          </div>
        </div>
        <div className="panel__actions">
          <button
            type="submit"
            className="btn btn--primary"
            disabled={savingPassword}
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
