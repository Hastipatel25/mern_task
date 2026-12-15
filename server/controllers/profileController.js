const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const { AVATAR_DIR } = require('../middleware/upload');
const { createHttpError } = require('../utils/httpError');

function removeOldAvatar(avatarUrl) {
  if (!avatarUrl || !avatarUrl.startsWith('/uploads/avatars/')) return;
  const filename = path.basename(avatarUrl);
  const fullPath = path.join(AVATAR_DIR, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

// GET /api/profile
async function getProfile(req, res) {
  res.json({ user: req.user.toSafeJSON() });
}

// PUT /api/profile
async function updateProfile(req, res, next) {
  try {
    const { name, email, bio = '', phone = '' } = req.body || {};

    if (typeof name !== 'string' || name.trim().length < 2) {
      throw createHttpError(400, 'Name must be at least 2 characters');
    }
    if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      throw createHttpError(400, 'Please enter a valid email address');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user._id },
    });
    if (existing) {
      throw createHttpError(409, 'This email is already used by another account');
    }

    req.user.name = name.trim();
    req.user.email = normalizedEmail;
    req.user.bio = typeof bio === 'string' ? bio.trim() : '';
    req.user.phone = typeof phone === 'string' ? phone.trim() : '';

    await req.user.save();
    res.json({
      message: 'Profile updated successfully',
      user: req.user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/profile/photo
async function uploadProfilePhoto(req, res, next) {
  try {
    if (!req.file) {
      throw createHttpError(400, 'Please select a JPG or PNG image file to upload');
    }

    removeOldAvatar(req.user.avatar);
    req.user.avatar = `/uploads/avatars/${req.file.filename}`;
    await req.user.save();

    res.json({
      message: 'Profile photo updated successfully',
      user: req.user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/profile/password
async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (typeof currentPassword !== 'string' || !currentPassword) {
      throw createHttpError(400, 'Current password is required');
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      throw createHttpError(400, 'New password must be at least 6 characters');
    }

    const userWithPassword = await User.findById(req.user._id).select('+password');
    if (!userWithPassword) {
      throw createHttpError(404, 'User not found');
    }

    const isMatch = await userWithPassword.comparePassword(currentPassword);
    if (!isMatch) {
      throw createHttpError(400, 'Current password is incorrect');
    }

    userWithPassword.password = newPassword;
    await userWithPassword.save();

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProfile,
  updateProfile,
  uploadProfilePhoto,
  changePassword,
};
