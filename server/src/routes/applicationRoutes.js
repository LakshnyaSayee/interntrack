import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as applications from '../controllers/applicationController.js';

const router = Router();
router.use(requireAuth);

router.get('/', applications.list);
router.get('/stats', applications.stats);
router.post('/', applications.create);
router.put('/:id', applications.update);
router.delete('/:id', applications.remove);

export default router;
