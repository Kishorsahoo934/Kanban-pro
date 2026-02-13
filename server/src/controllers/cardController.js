const Card = require("../models/Task");

// CREATE CARD
exports.createCard = async (req, res) => {
  try {
    const { title, columnId } = req.body;

    if (!title || !columnId) {
      return res.status(400).json({ message: "Title and columnId required" });
    }

    // Get last card order in that column
    const lastCard = await Card.findOne({ column: columnId })
      .sort({ order: -1 });

    const newOrder = lastCard ? lastCard.order + 1 : 0;

    const card = await Card.create({
      title,
      column: columnId,
      order: newOrder,
      createdBy: req.user.id,
    });

    res.status(201).json(card);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET CARDS BY BOARD
exports.getCardsByBoard = async (req, res) => {
  try {
    const cards = await Card.find({ board: req.params.boardId })
      .sort({ order: 1 });

    res.json(cards);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
