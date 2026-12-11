import { Router } from 'express';
import {
  addIncidentUpdate,
  createIncident,
  listIncidents,
  resolveIncident
} from '../controllers/incidentController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import {
  validateIncidentCreate,
  validateIncidentResolve,
  validateIncidentUpdate,
  validateObjectId
} from '../middleware/validateRequest.js';

const router = Router();

router.get('/', asyncHandler(listIncidents));
router.post('/', validateIncidentCreate, asyncHandler(createIncident));
router.post(
  '/:id/updates',
  validateObjectId(),
  validateIncidentUpdate,
  asyncHandler(addIncidentUpdate)
);
router.patch(
  '/:id/resolve',
  validateObjectId(),
  validateIncidentResolve,
  asyncHandler(resolveIncident)
);

export default router;
