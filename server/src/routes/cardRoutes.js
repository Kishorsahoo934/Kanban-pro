const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const { createCard, getCardsByBoard } = require("../controllers/cardController");

router.post("/", auth, createCard);
router.get("/", auth, getCardsByBoard);

module.exports = router;
