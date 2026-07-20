import React, { useState } from 'react'
import axios from 'axios'
import { useNavigate, useLocation } from 'react-router-dom'

const LoginForm = ({ onLogin }) => {
    const [form, setForm] = useState({
        username: '', password: ''
    })
    const [message, setMessage] = useState('')
    const [isLoading, setIsLoading] = useState(false)

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value })
    }

    const navigate = useNavigate()
    const location = useLocation();
    const from = location.state?.from?.pathname || '/';

    const handleSubmit = async (e) => {
        e.preventDefault()
        setIsLoading(true)
        try {
            const response = await axios.post('http://localhost:8000/api/login/', form)
            setMessage('Login Success')
            if (onLogin) {
                onLogin(response.data.token, response.data.user_id)
            }
            navigate("/")
        } catch (error) {
            setMessage("Login Failed: " + (error.response?.data?.message || 'Invalid credentials'))
        } finally {
            setIsLoading(false)
        }
    }

    return (
        /* Outer background updated to match global black, ignoring old gray-50 */
        <div className="flex items-center justify-center bg-neutral-950 py-12 px-4 sm:px-6 lg:px-8">
            
            {/* Main card panel changed from white to a premium dark grey, plus a thin elegant gold frame */}
            <div className="max-w-md w-full space-y-8 bg-neutral-900 border border-amber-500/15 p-8 rounded-xl shadow-2xl">
                <div>
                    {/* Header text transitioned from dark grey to a vivid metallic gold */}
                    <h2 className="mt-6 text-center text-3xl font-extrabold text-amber-500 tracking-tight">
                        Sign in to your account
                    </h2>
                </div>
                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    <div className="rounded-md shadow-sm space-y-4">
                        <div>
                            {/* Input labels transitioned to professional soft neutral grey */}
                            <label htmlFor="username" className="block text-sm font-medium text-neutral-400">
                                Username
                            </label>
                            <input
                                id="username"
                                name="username"
                                type="text"
                                required
                                /* Input field styling updated to integrate smoothly with the dark panel */
                                className="mt-1 appearance-none block w-full px-3 py-2 bg-neutral-800 border border-neutral-700 text-neutral-100 rounded-md shadow-sm placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 sm:text-sm"
                                placeholder="Enter your username"
                                value={form.username}
                                onChange={handleChange}
                            />
                        </div>
                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-neutral-400">
                                Password
                            </label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                required
                                className="mt-1 appearance-none block w-full px-3 py-2 bg-neutral-800 border border-neutral-700 text-neutral-100 rounded-md shadow-sm placeholder-neutral-500 focus:outline-none focus:ring-1 focus:ring-amber-500 focus:border-amber-500 sm:text-sm"
                                placeholder="••••••••"
                                value={form.password}
                                onChange={handleChange}
                            />
                        </div>
                    </div>

                    {message && (
                        /* System response alerts adjusted to avoid blinding neon screens on a dark theme */
                        <div className={`rounded-md p-4 ${message.includes('Success') ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-400' : 'bg-rose-950/40 border border-rose-500/30 text-rose-400'}`}>
                            <p className="text-sm font-medium">{message}</p>
                        </div>
                    )}

                    <div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            /* Primary button completely converted from indigo-600 to stunning gold layout with dark typography */
                            className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-bold rounded-md text-neutral-950 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-neutral-900 focus:ring-amber-500 disabled:opacity-50 transition-all cursor-pointer"
                        >
                            {isLoading ? (
                                <>
                                    {/* Swapped the spinner indicator color to match dark contrast text */}
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-neutral-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Signing in...
                                </>
                            ) : 'Sign in'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default LoginForm