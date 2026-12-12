const router = require('express').Router();
const c = require('../controllers/projectController');
const { requireAuth, allowRoles } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

function handleDeliverableUpload(req, res, next) {
  upload.single('deliverable')(req, res, err => {
    if (err) {
      req.flash('error', err.message || 'File upload failed.');
      return res.redirect(`/projects/${req.params.id}#final-work`);
    }
    next();
  });
}

router.get('/dashboard', requireAuth, c.dashboard);
router.get('/projects', requireAuth, c.list);
router.get('/projects/new', requireAuth, allowRoles('Student'), c.newPage);
router.post('/projects', requireAuth, allowRoles('Student'), c.create);
router.get('/projects/:id', requireAuth, c.show);
router.get('/projects/:id/edit', requireAuth, allowRoles('Student'), c.editPage);
router.post('/projects/:id/edit', requireAuth, allowRoles('Student'), c.update);
router.post('/projects/:id/delete', requireAuth, allowRoles('Student', 'Admin'), c.deleteProject);
router.post('/projects/:id/check-similarity', requireAuth, allowRoles('Program Coordinator', 'Supervisor'), c.recheckSimilarity);
router.post('/projects/:id/assign', requireAuth, allowRoles('Program Coordinator'), c.assignSupervisor);
router.post('/projects/:id/review', requireAuth, allowRoles('Program Coordinator', 'Supervisor'), c.review);
router.post('/projects/:id/messages', requireAuth, c.sendMessage);
router.post('/projects/:id/files', requireAuth, allowRoles('Student'), handleDeliverableUpload, c.uploadFile);
router.get('/projects/:id/files/:fileId/download', requireAuth, c.downloadFile);
router.post('/projects/:id/files/:fileId/delete', requireAuth, allowRoles('Student', 'Admin'), c.deleteFile);

module.exports = router;
