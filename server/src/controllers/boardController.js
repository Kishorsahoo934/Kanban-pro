const Board = require("../models/Board");
const Card = require("../models/Task");
const Column = require("../models/Column");
const User = require("../models/User");
const Activity = require("../models/Activity");

// --- Activity Logger Helper ---
const logActivity = async (boardId, userId, text) => {
  try {
    await Activity.create({ board: boardId, user: userId, text });
  } catch (err) {
    console.error("Activity Log Error:", err);
  }
};

// --- BOARD CONTROLLERS ---

exports.createBoard = async (req, res) => {
  try {
    const { title } = req.body;
    const board = await Board.create({
      title,
      owner: req.user._id,
      members: [req.user._id],
    });
    // Log initial creation
    await logActivity(board._id, req.user._id, `created the board: "${title}"`);
    res.status(201).json(board);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getBoards = async (req, res) => {
  try {
    const boards = await Board.find({ members: req.user._id });
    res.json(boards);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getBoardById = async (req, res) => {
  try {
    const board = await Board.findById(req.params.id).populate("members", "name email");
    if (!board) return res.status(404).json({ message: "Board not found" });

    const columns = await Column.find({ board: board._id }).sort({ order: 1 });
    const columnsWithTasks = await Promise.all(
      columns.map(async (col) => {
        const tasks = await Card.find({ column: col._id }).sort({ order: 1 });
        return { ...col.toObject(), tasks };
      })
    );

    res.json({ ...board.toObject(), columns: columnsWithTasks });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- COLUMN CONTROLLERS ---

exports.addColumn = async (req, res) => {
  try {
    const { title } = req.body;
    const boardId = req.params.id;
    
    const lastColumn = await Column.findOne({ board: boardId }).sort({ order: -1 });
    const newOrder = lastColumn ? lastColumn.order + 1 : 0;

    const column = await Column.create({ title, board: boardId, order: newOrder });
    
    await logActivity(boardId, req.user._id, `added column: "${title}"`);
    res.status(201).json(column);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteColumn = async (req, res) => {
  try {
    const { id, columnId } = req.params; // id is the boardId from route
    const column = await Column.findByIdAndDelete(columnId);
    if (!column) return res.status(404).json({ message: "Column not found" });

    await Card.deleteMany({ column: columnId });
    await logActivity(id, req.user._id, `deleted column: "${column.title}"`);

    const io = req.app.get('socketio');
    if (io) io.to(id).emit("boardUpdated");

    res.json({ message: "Column deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- TASK CONTROLLERS ---

exports.addTask = async (req, res) => {
  try {
    const { boardId, columnId } = req.params;
    const { content } = req.body;

    const task = await Card.create({
      title: content,
      board: boardId,
      column: columnId,
      createdBy: req.user._id,
      order: 0,
    });

    await logActivity(boardId, req.user._id, `added task: "${content}"`);
    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateTaskDetails = async (req, res) => {
  try {
    const { taskId } = req.params;
    const updatedTask = await Card.findByIdAndUpdate(taskId, req.body, { new: true });
    
    await logActivity(updatedTask.board, req.user._id, `updated details for: "${updatedTask.title}"`);

    const io = req.app.get('socketio');
    if (io) io.to(updatedTask.board.toString()).emit("boardUpdated");

    res.json(updatedTask);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.moveTask = async (req, res) => {
  const { boardId } = req.params;
  const { droppableIdStart, droppableIdEnd, droppableIndexStart, droppableIndexEnd } = req.body;

  try {
    const tasksInSource = await Card.find({ column: droppableIdStart }).sort({ order: 1 });

    if (droppableIdStart === droppableIdEnd) {
      const [task] = tasksInSource.splice(droppableIndexStart, 1);
      tasksInSource.splice(droppableIndexEnd, 0, task);
      await Promise.all(tasksInSource.map((t, idx) => Card.findByIdAndUpdate(t._id, { order: idx })));
    } else {
      const tasksInDest = await Card.find({ column: droppableIdEnd }).sort({ order: 1 });
      const [task] = tasksInSource.splice(droppableIndexStart, 1);
      task.column = droppableIdEnd;
      tasksInDest.splice(droppableIndexEnd, 0, task);

      await Promise.all([
        ...tasksInSource.map((t, idx) => Card.findByIdAndUpdate(t._id, { order: idx })),
        ...tasksInDest.map((t, idx) => Card.findByIdAndUpdate(t._id, { order: idx, column: droppableIdEnd }))
      ]);
    }

    const actionText = droppableIdStart === droppableIdEnd ? "reordered a task" : "moved a task to another column";
    await logActivity(boardId, req.user._id, actionText);

    const io = req.app.get('socketio');
    if (io) io.to(boardId).emit("boardUpdated");

    res.status(200).json({ message: "Move successful" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteCard = async (req, res) => {
  const { boardId, taskId } = req.params;
  try {
    const task = await Card.findByIdAndDelete(taskId);
    if (!task) return res.status(404).json({ message: "Task not found" });

    await logActivity(boardId, req.user._id, `deleted task: "${task.title}"`);

    const io = req.app.get('socketio');
    if (io) io.to(boardId).emit("boardUpdated");

    res.status(200).json({ message: "Task deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// --- COLLABORATION & ACTIVITY ---

exports.inviteUser = async (req, res) => {
  const { email } = req.body;
  const { id } = req.params;

  try {
    const userToInvite = await User.findOne({ email });
    if (!userToInvite) return res.status(404).json({ message: "User not found" });

    const board = await Board.findById(id);
    const isAlreadyMember = board.members.some(m => m.toString() === userToInvite._id.toString());
    if (isAlreadyMember) return res.status(400).json({ message: "User already a member" });

    board.members.push(userToInvite._id);
    await board.save();

    await logActivity(id, req.user._id, `invited ${userToInvite.name} to the board`);
    res.status(200).json({ message: "User invited successfully", board });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getBoardActivity = async (req, res) => {
  try {
    const activities = await Activity.find({ board: req.params.id })
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(activities);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
exports.updateBoard = async (req, res) => {
  try {
    const board = await Board.findById(req.params.id);
    if (!board) return res.status(404).json({ message: "Board not found" });

    // Only the owner can change board settings
    if (board.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Access denied" });
    }

    const updatedBoard = await Board.findByIdAndUpdate(req.params.id, req.body, { new: true });
    
    await logActivity(req.params.id, req.user._id, `renamed the board to "${req.body.title}"`);
    
    const io = req.app.get('socketio');
    if (io) io.to(req.params.id).emit("boardUpdated");

    res.json(updatedBoard);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteBoard = async (req, res) => {
  try {
    const board = await Board.findById(req.params.id);
    if (board.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Only owners can delete boards" });
    }

    await Board.findByIdAndDelete(req.params.id);
    // Cleanup everything
    await Column.deleteMany({ board: req.params.id });
    await Card.deleteMany({ board: req.params.id });
    await Activity.deleteMany({ board: req.params.id });

    res.json({ message: "Board permanently deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};