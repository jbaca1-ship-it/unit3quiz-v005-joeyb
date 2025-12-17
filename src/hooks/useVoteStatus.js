// Hook to check if a user has already "voted"
// Prevents the tragedy of double-voting (or at least tries to)

import { useState, useEffect } from 'react'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase/config'

export function useVoteStatus(user) {
  const [hasVoted, setHasVoted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [voteData, setVoteData] = useState(null)

  useEffect(() => {
    // Can't check vote status without a user (obviously)
    if (!user) {
      setHasVoted(false)
      setLoading(false)
      setVoteData(null)
      return
    }

    // Check Firestore for existing vote document
    // Using UID as document ID because we're organized like that
    const checkVoteStatus = async () => {
      try {
        const voteDocRef = doc(db, 'votes', user.uid)
        const voteDocSnap = await getDoc(voteDocRef)

        if (voteDocSnap.exists()) {
          // User has already voted (their beliefs are now immutable)
          setHasVoted(true)
          setVoteData(voteDocSnap.data())
        } else {
          // User hasn't voted yet (freedom awaits)
          setHasVoted(false)
          setVoteData(null)
        }
      } catch (error) {
        // If Firestore fails, assume they haven't voted
        // This is optimistic, but what else can we do?
        console.error('Error checking vote status:', error)
        setHasVoted(false)
        setVoteData(null)
      } finally {
        setLoading(false)
      }
    }

    checkVoteStatus()
  }, [user]) // Re-check when user changes

  return {
    hasVoted,
    loading,
    voteData
  }
}

