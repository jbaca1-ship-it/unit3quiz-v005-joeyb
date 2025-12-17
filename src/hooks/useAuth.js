// Custom hook for Firebase Authentication
// Handles the existential crisis of user authentication

import { useState, useEffect } from 'react'
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth'
import { auth } from '../firebase/config'

export function useAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Watch for auth state changes (because users are fickle)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user)
      setLoading(false)
    })

    // Cleanup: stop watching when component unmounts
    return () => unsubscribe()
  }, [])

  // Sign up with email/password (the traditional way)
  const signUp = async (email, password) => {
    try {
      await createUserWithEmailAndPassword(auth, email, password)
      // Success is handled by onAuthStateChanged
    } catch (error) {
      // Return error so component can handle it with appropriate snark
      throw error
    }
  }

  // Login with email/password (because remembering passwords is a feature)
  const login = async (email, password) => {
    try {
      await signInWithEmailAndPassword(auth, email, password)
      // Success is handled by onAuthStateChanged
    } catch (error) {
      // Return error so component can handle it with appropriate snark
      throw error
    }
  }

  // Google sign-in (optional, for the lazy)
  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider()
      await signInWithPopup(auth, provider)
      // Success is handled by onAuthStateChanged
    } catch (error) {
      throw error
    }
  }

  // Logout (because sometimes you need to escape)
  const logout = async () => {
    try {
      await signOut(auth)
      // Success is handled by onAuthStateChanged
    } catch (error) {
      throw error
    }
  }

  return {
    user,
    loading,
    signUp,
    login,
    loginWithGoogle,
    logout
  }
}

