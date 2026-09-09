import express from 'express';
const router = express.Router();
import * as visaController from '../controllers/visaController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { upload } from '../config/cloudinary.js';

// Public route (No auth required)
router.get('/grant/:grantNumber', visaController.getVisaByGrantNumber);
router.post('/search', visaController.searchVisa);

// All other visa routes require authentication
router.use(authenticate);

// Protected routes for Admin and Employe (Create, Update, Delete)
router.post('/', authorize(['admin', 'employe']), upload.single('document'), visaController.createVisa);
router.patch('/:id', authorize(['admin', 'employe']), upload.single('document'), visaController.updateVisa);
router.delete('/:id', authorize(['admin', 'employe']), visaController.deleteVisa);

// GET routes (Accessible by users for their own visas, or by admin/employe)
router.get('/user/:userId', visaController.getVisasByUser);
router.get('/application-type/:applicationType', visaController.getVisasByApplicationType);
router.get('/type/:applicationType', visaController.getVisasByApplicationType);
router.get('/visa', (req, res, next) => { req.params.applicationType = 'visa'; next(); }, visaController.getVisasByApplicationType);
router.get('/sponsorship', (req, res, next) => { req.params.applicationType = 'sponsorship'; next(); }, visaController.getVisasByApplicationType);
router.get('/aewv', (req, res, next) => { req.params.applicationType = 'aewv'; next(); }, visaController.getVisasByApplicationType);
router.get('/', authorize(['admin', 'employe']), visaController.getAllVisas);

export default router;
