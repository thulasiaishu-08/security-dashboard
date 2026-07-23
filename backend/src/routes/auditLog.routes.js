const express = require('express');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../utils/asyncHandler');
const { bulkUploadSchema, listQuerySchema } = require('../validators/auditLog.validators');
const { bulkUpload, listLogs, getLogById, getFilterFacets } = require('../controllers/auditLog.controller');

const router = express.Router();

router.post('/bulk', validate(bulkUploadSchema, 'body'), asyncHandler(bulkUpload));
router.get('/facets', asyncHandler(getFilterFacets));
router.get('/:id', asyncHandler(getLogById));
router.get('/', validate(listQuerySchema, 'query'), asyncHandler(listLogs));

module.exports = router;
