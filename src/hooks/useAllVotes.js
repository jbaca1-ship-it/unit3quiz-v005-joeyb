// Hook to fetch all votes from Firestore
// Because transparency is important (or something like that)

import { useState, useEffect } from 'react'
import { collection, getDocs, query, orderBy } from 'firebase/firestore'
import { db } from '../firebase/config'

export function useAllVotes() {
  const [votes, setVotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchVotes = async () => {
      try {
        // Query all votes, ordered by timestamp (newest first)
        const votesRef = collection(db, 'votes')
        const q = query(votesRef, orderBy('timestamp', 'desc'))
        const querySnapshot = await getDocs(q)
        
        const votesData = []
        querySnapshot.forEach((doc) => {
          votesData.push({
            id: doc.id,
            ...doc.data()
          })
        })
        
        setVotes(votesData)
        setError(null)
      } catch (error) {
        console.error('Error fetching votes:', error)
        setError('Failed to load votes. Democracy is hard.')
      } finally {
        setLoading(false)
      }
    }

    fetchVotes()
  }, [])

  return {
    votes,
    loading,
    error
  }
}

