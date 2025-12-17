// The thank you message component
// Where we congratulate users for their compliance

import './ThankYouMessage.css'

export default function ThankYouMessage({ voteData }) {
  // Generate a fake voter number (because real statistics are overrated)
  // Using a random number with a confidence interval for maximum tech-bro credibility
  const fakeVoterNumber = Math.floor(Math.random() * 50000) + 5000
  const confidenceInterval = Math.floor(Math.random() * 10000) + 5000

  return (
    <div className="thank-you-message">
      <div className="thank-you-content">
        <h2>Thank you for your support.</h2>
        <p className="main-message">
          Your beliefs have been successfully persisted.
          <br />
          They will not be reconsidered.
        </p>

        {/* Fake badge for maximum credibility */}
        <div className="badge">
          <span className="badge-icon">🏆</span>
          <span className="badge-text">Certified Data Enjoyer</span>
        </div>

        {/* Show their selected stance (so they remember what they agreed to) */}
        {voteData?.stance && (
          <div className="stance-display">
            <p className="stance-label">Your Stance:</p>
            <p className="stance-value">"{voteData.stance}"</p>
          </div>
        )}

        {/* Fake statistic with confidence interval (because uncertainty is for amateurs) */}
        <div className="voter-statistic">
          <p>
            You are voter #{fakeVoterNumber.toLocaleString()} (± {confidenceInterval.toLocaleString()})
          </p>
          <p className="stat-note">*Confidence interval calculated using proprietary algorithms</p>
        </div>
      </div>
    </div>
  )
}

