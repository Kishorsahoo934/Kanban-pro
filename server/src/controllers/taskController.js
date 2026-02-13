const Task = require("../models/Task");
const Column = require("../models/Column");

exports.createTask = async (req, res) => {
  try {
    const { title } = req.body;
    const columnId = req.params.columnId;

    if (!title) {
      return res.status(400).json({ message: "Title required" });
    }

    // Get current last order
    const lastTask = await Task.findOne({ column: columnId })
      .sort({ order: -1 });

    const newOrder = lastTask ? lastTask.order + 1 : 0;

    const task = await Task.create({
      title,
      column: columnId,
      board: req.params.boardId,
      order: newOrder,
      createdBy: req.user._id,
    });

    res.status(201).json(task);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
