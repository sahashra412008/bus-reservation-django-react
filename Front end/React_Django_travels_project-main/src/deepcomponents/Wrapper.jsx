import React from 'react'
import { Link, useNavigate } from 'react-router-dom'

const Wrapper = ({ children, token, handleLogout }) => {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-transparent text-neutral-200 flex flex-col">
      {/* Top Navbar changed from white to deep dark charcoal with an elegant bottom gold border */}
      <nav className="bg-neutral-900 border-b border-amber-500/15 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            
            {/* Logo Area changed to Royal Wings */}
            <div className="flex-shrink-0 flex items-center space-x-2 cursor-pointer" onClick={() => navigate('/')}>
              <svg className="h-6 w-6 text-amber-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              <span className="font-bold text-xl text-amber-500 tracking-wide">Royal Wings - Tours and Travels</span>
            </div>

            {/* Navigation Links updated to elegant gold elements */}
            <div className="flex items-center space-x-4">
              {token ? (
                <>
                  <Link to="/my-bookings" className="text-neutral-300 hover:text-amber-400 font-medium px-3 py-2 rounded-md text-sm transition-colors">
                    My Bookings
                  </Link>
                  <button onClick={handleLogout} className="bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold px-4 py-2 rounded-md text-sm transition-colors cursor-pointer">
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/register" className="text-neutral-300 hover:text-amber-400 font-medium px-3 py-2 rounded-md text-sm transition-colors">
                    Register
                  </Link>
                  <Link to="/login" className="bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold px-4 py-2 rounded-md text-sm transition-colors">
                    Login
                  </Link>
                </>
              )}
            </div>

          </div>
        </div>
      </nav>

      {/* Main Container Area */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {children}
      </main>
    </div>
  )
}

export default Wrapper;