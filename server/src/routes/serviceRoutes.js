import { Router } from 'express';
import {
  createService,
  deleteService,
  getService,
  listServices,
  pingAll,
  pingService,
  updateService
} from '../controllers/serviceController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import {
  validateObjectId,
  validateServicePayload
} from '../middleware/validateRequest.js';

const router = Router();

router.get('/', asyncHandler(listServices));
router.post('/', validateServicePayload, asyncHandler(createService));
router.post('/ping-all', asyncHandler(pingAll));
router.get('/:id', validateObjectId(), asyncHandler(getService));
router.put('/:id', validateObjectId(), validateServicePayload, asyncHandler(updateService));
router.delete('/:id', validateObjectId(), asyncHandler(deleteService));
router.post('/:id/ping', validateObjectId(), asyncHandler(pingService));

export default router;
