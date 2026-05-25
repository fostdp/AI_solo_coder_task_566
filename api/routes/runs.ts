import express from 'express';
import { runsController } from '../controllers';

const router = express.Router();

router.post('/', runsController.createRun);
router.post('/chunk', runsController.uploadChunk);
router.post('/finalize', runsController.finalizeUpload);
router.get('/', runsController.getRuns);
router.get('/demo', runsController.analyzeDemo);
router.get('/:id', runsController.getRunById);
router.delete('/:id', runsController.deleteRun);

export default router;
