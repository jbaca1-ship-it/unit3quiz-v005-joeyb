// The voter registration component
// Where users surrender their beliefs to the data

import { useState } from 'react'
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import './VoterRegistration.css'

const STANCES = [
  'I Believe Whatever the Regression Says',
  'Warehouses Should Vote, Not People',
  'Correlation Is Destiny',
  'Cursor Wrote My Beliefs'
]

export default function VoterRegistration({ user, onVoteSubmitted }) {
  const [selectedStance, setSelectedStance] = useState('')
  const [acknowledgedAbsurdity, setAcknowledgedAbsurdity] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Check if form is valid (because we have standards, sort of)
  const isFormValid = user && selectedStance && acknowledgedAbsurdity

  // Submit vote to Firestore (where beliefs go to die)
  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!isFormValid) {
      return // Button should be disabled anyway, but just in case
    }

    setSubmitting(true)
    setError('')

    try {
      // Write vote to Firestore
      // Using UID as document ID prevents double-voting (in theory)
      const voteDocRef = doc(db, 'votes', user.uid)
      const voteData = {
        uid: user.uid,
        stance: selectedStance,
        timestamp: serverTimestamp(),
        acknowledgedAbsurdity: true
      }
      await setDoc(voteDocRef, voteData)

      // Success! Notify parent component with vote data
      // We pass the data immediately (timestamp will be set by server)
      onVoteSubmitted({
        uid: user.uid,
        stance: selectedStance,
        acknowledgedAbsurdity: true
      })
    } catch (error) {
      // Firestore failed (democracy is hard)
      console.error('Error submitting vote:', error)
      setError('Democracy has encountered a transient error. Please retry.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="voter-registration">
      <div className="voter-registration-header">
        <h2>Unofficial Data-Driven Voter Registration Portal</h2>
        <p className="subtitle">Your beliefs are about to become data points.</p>
      </div>

      <form onSubmit={handleSubmit} className="voter-registration-form">
        {/* The absurdity checkbox - required for participation */}
        <div className="form-group checkbox-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={acknowledgedAbsurdity}
              onChange={(e) => setAcknowledgedAbsurdity(e.target.checked)}
              className="absurdity-checkbox"
            />
            <span>I have reviewed the chart and allow it to overwrite my prior beliefs.</span>
          </label>
        </div>

        {/* Stance selection - pick your poison */}
        <div className="form-group">
          <label className="stance-label">Select Your Stance (Required):</label>
          <div className="stance-options">
            {STANCES.map((stance) => (
              <label key={stance} className="stance-option">
                <input
                  type="radio"
                  name="stance"
                  value={stance}
                  checked={selectedStance === stance}
                  onChange={(e) => setSelectedStance(e.target.value)}
                />
                <span>{stance}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Error message (because things go wrong) */}
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {/* Submit button - disabled until user meets our arbitrary requirements */}
        <button
          type="submit"
          disabled={!isFormValid || submitting}
          className="register-button"
        >
          {submitting ? 'Persisting Your Beliefs...' : 'Register to Vote'}
        </button>
      </form>
    </div>
  )
}

