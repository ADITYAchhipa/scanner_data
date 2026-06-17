import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import GenerateQR from './pages/GenerateQR.jsx';
import ScanQR from './pages/ScanQR.jsx';

/**
 * App shell with navigation and routing for Generate and Scan pages.
 */
export default function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gray-900 shadow-sm">
        <div className="mx-auto max-w-2xl px-4 py-4">
          <h1 className="text-center text-xl font-bold text-white">
            Secret QR Messenger
          </h1>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 shadow-sm">
        <div className="mx-auto max-w-2xl px-4">
          <div className="flex">
            <NavLink
              to="/generate"
              className={({ isActive }) =>
                `flex-1 py-3 text-center text-sm font-medium border-b-2 transition-colors ${
                  isActive
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`
              }
            >
              Generate
            </NavLink>
            <NavLink
              to="/scan"
              className={({ isActive }) =>
                `flex-1 py-3 text-center text-sm font-medium border-b-2 transition-colors ${
                  isActive
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`
              }
            >
              Scan
            </NavLink>
          </div>
        </div>
      </nav>

      {/* Main content */}
      <main className="mx-auto max-w-2xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Navigate to="/generate" replace />} />
          <Route path="/generate" element={<GenerateQR />} />
          <Route path="/scan" element={<ScanQR />} />
        </Routes>
      </main>
    </div>
  );
}
