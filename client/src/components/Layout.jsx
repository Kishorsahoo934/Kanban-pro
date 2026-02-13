import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

function Layout({ children }) {
  const { logout } = useContext(AuthContext);

  return (
    <div className="flex h-screen bg-gray-100">

      {/* Sidebar */}
      <div className="w-64 bg-gray-900 text-white p-6">
        <h2 className="text-xl font-bold mb-8">KanbanPro</h2>

        <nav className="space-y-4">
          <p className="hover:text-blue-400 cursor-pointer">Dashboard</p>
          <p className="hover:text-blue-400 cursor-pointer">Boards</p>
        </nav>

        <button
          onClick={logout}
          className="mt-10 bg-red-600 px-3 py-1 rounded hover:bg-red-700"
        >
          Logout
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-8 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}

export default Layout;
