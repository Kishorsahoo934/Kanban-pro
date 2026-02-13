const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");

// 1. Correct .env path (Looking up from /src to /server)
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const connectDB = require("./config/db");

const app = express();
const server = http.createServer(app);

// 2. Database Connection
connectDB();

// 3. Socket.io setup
const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' ? true : "http://localhost:5173",
    credentials: true
  }
});

// 4. Middleware
app.use(cors());
app.use(express.json());

// 5. API Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/boards", require("./routes/boardRoutes"));
app.use("/api/tasks", require("./routes/taskRoutes"));

// 6. Production Setup (Serve React)
if (process.env.NODE_ENV === "production") {
  // Path goes up from server/src to root, then to client/dist
  const publicPath = path.join(__dirname, "../../client/dist");
  
  app.use(express.static(publicPath));

  // Regex fix for Express 5: Matches everything EXCEPT /api
  app.get(/^((?!\/api).)*$/, (req, res) => {
    res.sendFile(path.join(publicPath, "index.html"));
  });
}

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));