// Component to display all votes from Firestore
// Because seeing what others believe is both enlightening and depressing

import { useAllVotes } from '../hooks/useAllVotes'
import './VoteResults.css'

export default function VoteResults() {
  const { votes, loading, error } = useAllVotes()

  // Calculate stance breakdown (because statistics are fun)
  const stanceCounts = votes.reduce((acc, vote) => {
    const stance = vote.stance || 'Unknown'
    acc[stance] = (acc[stance] || 0) + 1
    return acc
  }, {})

  // Sort stances by count (most popular first)
  const sortedStances = Object.entries(stanceCounts)
    .map(([stance, count]) => ({ stance, count }))
    .sort((a, b) => b.count - a.count)

  if (loading) {
    return (
      <div className="vote-results">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading democratic consensus...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="vote-results">
        <div className="error-message">
          {error}
        </div>
      </div>
    )
  }

  const totalVotes = votes.length

  return (
    <div className="vote-results">
      <div className="vote-results-header">
        <h2>Democratic Consensus Dashboard</h2>
        <p className="subtitle">See what everyone else believes (or claims to believe)</p>
        <div className="total-votes-badge">
          <span className="total-number">{totalVotes}</span>
          <span className="total-label">Total Votes</span>
        </div>
      </div>

      {/* Stance Breakdown */}
      <div className="stance-breakdown">
        <h3>Stance Distribution</h3>
        <div className="stance-list">
          {sortedStances.length > 0 ? (
            sortedStances.map(({ stance, count }) => {
              const percentage = ((count / totalVotes) * 100).toFixed(1)
              return (
                <div key={stance} className="stance-item">
                  <div className="stance-header">
                    <span className="stance-name">"{stance}"</span>
                    <span className="stance-count">{count} vote{count !== 1 ? 's' : ''} ({percentage}%)</span>
                  </div>
                  <div className="stance-bar-container">
                    <div 
                      className="stance-bar" 
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              )
            })
          ) : (
            <p className="no-votes">No votes yet. Be the first to surrender your beliefs!</p>
          )}
        </div>
      </div>

      {/* Recent Votes List */}
      {votes.length > 0 && (
        <div className="recent-votes">
          <h3>Recent Votes</h3>
          <div className="votes-list">
            {votes.slice(0, 10).map((vote, index) => (
              <div key={vote.id} className="vote-item">
                <div className="vote-number">#{index + 1}</div>
                <div className="vote-details">
                  <div className="vote-stance">"{vote.stance}"</div>
                  {vote.timestamp && (
                    <div className="vote-time">
                      {vote.timestamp.toDate ? 
                        new Date(vote.timestamp.toDate()).toLocaleString() : 
                        'Recently'
                      }
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          {votes.length > 10 && (
            <p className="more-votes">...and {votes.length - 10} more believers</p>
          )}
        </div>
      )}
    </div>
  )
}

