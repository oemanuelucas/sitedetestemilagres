import { Router } from 'express';
import { login, forgotPassword, resetPassword } from '../controllers/authController';

const router = Router();

router.post('/login', login);
router.post('/forgot', forgotPassword);
router.post('/reset', resetPassword);

export default router;