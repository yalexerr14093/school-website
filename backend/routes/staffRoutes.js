const express = require('express');
const router = express.Router();
const staffController = require('../controllers/staffController');

router.get('/public', staffController.listPublic);

module.exports = router;
