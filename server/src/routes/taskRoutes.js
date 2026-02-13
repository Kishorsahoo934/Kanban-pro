const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const { createTask } = require("../controllers/taskController");

// POST /api/boards/:boardId/columns/:columnId/tasks
router.post(
  "/:boardId/columns/:columnId/tasks",
  protect,
  createTask
);

module.exports = router;
