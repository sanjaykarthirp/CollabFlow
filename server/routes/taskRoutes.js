const express = require('express');
const router = express.Router();
const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  restoreTask,
  addComment,
  getComments,
  deleteComment
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, createTask)
  .get(protect, getTasks);

router.route('/:id')
  .get(protect, getTaskById)
  .put(protect, updateTask)
  .delete(protect, deleteTask);

router.route('/:id/restore')
  .patch(protect, restoreTask);

router.route('/:id/comments')
  .post(protect, addComment)
  .get(protect, getComments);

router.route('/:id/comments/:commentId')
  .delete(protect, deleteComment);

module.exports = router;
