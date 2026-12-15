const express = require('express');
const {
  getProfile,
  updateProfile,
  uploadProfilePhoto,
  changePassword,
} = require('../controllers/profileController');
const { protect } = require('../middleware/auth');
const { uploadAvatar } = require('../middleware/upload');

const router = express.Router();

router.use(protect);
router.get('/', getProfile);
router.put('/', updateProfile);
router.post('/photo', uploadAvatar.single('photo'), uploadProfilePhoto);
router.put('/password', changePassword);

module.exports = router;
