const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.render('calendar/index', { title: 'Delivery Calendar' });
});

module.exports = router;
