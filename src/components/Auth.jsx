// Authentication component
// Where users prove they exist (or at least have an email)

import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import './Auth.css'

export default function Auth() {
  const { login, signUp } = useAuth()
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (isSignUp) {
        await signUp(email, password)
      } else {
        await login(email, password)
      }
      // Success is handled by auth state change
    } catch (error) {
      // Handle auth errors with appropriate snark
      let errorMessage = 'Authentication failed. Please try again.'
      
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already registered. Try logging in instead.'
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'That email address is invalid. Try harder.'
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Your password is too weak. Make it stronger.'
      } else if (error.code === 'auth/user-not-found') {
        errorMessage = 'User not found. Maybe try signing up first?'
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Wrong password. Try again (or reset it if you forgot).'
      }
      
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>You must authenticate to hold an opinion.</h2>
        <p className="auth-subtitle">Your beliefs require verification.</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">Email:</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="your.email@example.com"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password:</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              disabled={loading}
              minLength={6}
            />
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="auth-button"
          >
            {loading 
              ? (isSignUp ? 'Creating Account...' : 'Logging In...') 
              : (isSignUp ? 'Sign Up' : 'Log In')
            }
          </button>
        </form>

        <div className="auth-toggle">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(!isSignUp)
              setError('')
            }}
            className="toggle-button"
            disabled={loading}
          >
            {isSignUp 
              ? 'Already have an account? Log in' 
              : "Don't have an account? Sign up"
            }
          </button>
        </div>
      </div>
    </div>
  )
}

