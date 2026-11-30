const express = require('express');
const { authenticate }  = require('../middleware/auth');
const { requireRole }   = require('../middleware/requireRole');
const {
  getPatients, addPatient, removePatient,
  getPatientReport, getPatientInfo,
} = require('../controllers/doctorController');

const router = express.Router();

// All doctor routes require a valid JWT + doctor role
router.use(authenticate);
router.use(requireRole('doctor'));

router.get('/',                              (req, res) => res.json({ role: 'doctor' }));
router.get('/patients',                      getPatients);
router.post('/patients',                     addPatient);
router.get('/patients/:patientId',           getPatientInfo);
router.delete('/patients/:patientId',        removePatient);
router.get('/patients/:patientId/reports',   getPatientReport);

module.exports = router;

