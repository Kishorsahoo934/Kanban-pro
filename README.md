# 🚀 Kanban Pro: Full-Stack Project Management Tool

**Kanban Pro** is a high-performance, real-time project management application built with the **MERN stack**. It features a monolithic architecture where a single **Docker** container serves both the high-speed **Express 5** backend and the **React** frontend. 

**Live Demo:** [https://kanban-pro-tzm3.onrender.com](https://kanban-pro-tzm3.onrender.com)

---

## 🛠️ Key Technical Features

* **Express 5 Engine**: Built using the latest **Express 5.2.1**, utilizing advanced routing and named parameters for optimized performance.
* **Real-Time Sync**: Integrated with **Socket.io** for instantaneous updates across boards and tasks.
* **Secure Authentication**: Implements **JWT (JSON Web Tokens)** and **BcryptJS** for encrypted password hashing and protected API routes.
* **Dockerized Architecture**: Simplified deployment using a **multi-stage Docker build**, ensuring consistent environments between development and production.
* **Responsive UI**: A modern, drag-and-drop interface built with **React** and **Tailwind CSS**.



---

## 🏗️ Project Architecture

The project follows a clean, modular folder structure designed for scalability:

```text
kanban-pro/
├── client/              # React (Vite) Frontend
├── server/              # Express Backend
│   ├── src/             # Source code (Controllers, Routes, Models)
│   └── .env             # Environment variables (Ignored by Git)
├── Dockerfile           # Multi-stage Docker configuration
└── .gitignore           # Git ignore rules
