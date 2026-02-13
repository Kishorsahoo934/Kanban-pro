const axios = require("axios");

exports.suggestSubtasks = async (req, res) => {
  try {
    const { taskTitle } = req.body;

    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: process.env.AI_MODEL || "google/gemini-2.0-flash-001",
        messages: [
          {
            role: "system",
            content: "Return ONLY a JSON array of 3-5 strings representing sub-tasks. Example: [\"Subtask 1\", \"Subtask 2\"]"
          },
          {
            role: "user",
            content: `Task: ${taskTitle}`
          }
        ]
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json"
        }
      }
    );

    let content = response.data.choices[0].message.content;
    // Clean potential markdown and parse
    const cleanJson = content.replace(/```json|```/g, "").trim();
    const subtasks = JSON.parse(cleanJson);

    res.json({ subtasks: Array.isArray(subtasks) ? subtasks : [] });
  } catch (error) {
    console.error("AI Error:", error.response?.data || error.message);
    res.status(500).json({ message: "AI suggestion failed" });
  }
};