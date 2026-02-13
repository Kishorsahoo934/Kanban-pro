const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const { suggestSubtasks } = require("../controllers/aiController");
const {
  createBoard,
  getBoards,
  getBoardById,
  addColumn,
  addTask,
  moveTask, 
  deleteCard,
  inviteUser,
  deleteColumn, // 1. Added this import
  updateTaskDetails,
  getBoardActivity,
  updateBoard,
  deleteBoard,
  
} = require("../controllers/boardController");

// --- Routes ---

// Board Basics
router.post("/", protect, createBoard);
router.get("/", protect, getBoards);
router.get("/:id", protect, getBoardById);

// Columns & Tasks
router.post("/:id/columns", protect, addColumn);
// 2. Added this line below to handle Column Deletion
router.delete("/:id/columns/:columnId", protect, deleteColumn); 

router.post("/:boardId/columns/:columnId/tasks", protect, addTask);

// Drag and Drop
router.patch('/:boardId/move-task', protect, moveTask);

// Tasks
router.delete('/:boardId/tasks/:taskId', protect, deleteCard);

// Invitations
router.post('/:id/invite', protect, inviteUser);
router.patch('/tasks/:taskId', protect, updateTaskDetails);
router.get("/:id/activity", protect, getBoardActivity);
router.patch("/:id", protect, updateBoard);
router.delete("/:id", protect, deleteBoard);
router.post("/ai/suggest-subtasks", protect, suggestSubtasks);

module.exports = router;