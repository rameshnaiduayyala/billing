import React, { useId } from 'react'

const inkSpecks = [
  [28, 36, 0.7], [46, 20, 0.9], [92, 22, 0.8], [112, 42, 0.7],
  [20, 88, 0.8], [38, 114, 0.9], [98, 116, 0.7], [118, 94, 0.8],
  [54, 58, 0.6], [84, 58, 0.7], [42, 74, 0.6], [102, 72, 0.7],
  [64, 83, 0.6], [78, 82, 0.8], [60, 14, 0.7], [80, 125, 0.7],
]

export default function RubberStamp({ businessName = '', number = '' }) {
  const uid = useId().replace(/:/g, '')
  const topArcId = `stamp-top-${uid}`
  const bottomArcId = `stamp-bottom-${uid}`
  const cleanName = (businessName || 'Your Business').trim().toUpperCase()
  const arcLabel = cleanName.length > 26 ? `${cleanName.slice(0, 25)}…` : cleanName
  const centerLabel = cleanName.length > 18 ? `${cleanName.slice(0, 17)}…` : cleanName
  const centerFontSize = centerLabel.length > 14 ? 7.6 : centerLabel.length > 10 ? 8.6 : 9.6

  return (
    <div className="rubber-stamp" aria-label={`Official rubber stamp for ${businessName || 'Business'}`}>
      <svg viewBox="0 0 140 140" width="118" height="118">
        <defs>
          <path id={topArcId} d="M 22,70 A 48,48 0 1,1 118,70" />
          <path id={bottomArcId} d="M 21,72 A 49,49 0 0,0 119,72" />
        </defs>

        {/* Outer double rubber ring */}
        <circle cx="70" cy="70" r="64" fill="none" stroke="currentColor" strokeWidth="3.4" />
        <circle cx="70" cy="70" r="59.5" fill="none" stroke="currentColor" strokeWidth="1" />

        {/* Inner dashed ring */}
        <circle cx="70" cy="70" r="37" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2.5 2.5" />

        {/* Curved business name & seal text */}
        <text fill="currentColor" fontSize={arcLabel.length > 18 ? '7.4' : '8.4'} fontWeight="800" letterSpacing="1.5">
          <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
            {arcLabel}
          </textPath>
        </text>
        <text fill="currentColor" fontSize="6.7" fontWeight="700" letterSpacing="1.3">
          <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
            AUTHORIZED SIGNATORY
          </textPath>
        </text>

        {/* Side stars */}
        <text x="18.5" y="73" fill="currentColor" fontSize="7" textAnchor="middle">★</text>
        <text x="121.5" y="73" fill="currentColor" fontSize="7" textAnchor="middle">★</text>

        {/* Center company stamp banner */}
        <rect x="13" y="54" width="114" height="32" rx="3" fill="#ffffff" fillOpacity="0.94" stroke="currentColor" strokeWidth="2.1" />
        <line x1="16" y1="57" x2="124" y2="57" stroke="currentColor" strokeWidth="0.6" opacity="0.65" />
        <line x1="16" y1="83" x2="124" y2="83" stroke="currentColor" strokeWidth="0.6" opacity="0.65" />

        <text x="70" y="69.5" fill="currentColor" fontSize={centerFontSize} fontWeight="900" letterSpacing="0.9" textAnchor="middle">
          FOR {centerLabel}
        </text>
        <text x="70" y="79.5" fill="currentColor" fontSize="6.2" fontWeight="700" letterSpacing="1" textAnchor="middle" opacity="0.85">
          {number ? `OFFICIAL SEAL · ${number}` : 'OFFICIAL SEAL'}
        </text>

        {/* Subtle ink-grain speckles for authentic rubber-stamp feel */}
        {inkSpecks.map(([cx, cy, r], index) => (
          <circle key={index} cx={cx} cy={cy} r={r} fill="#ffffff" fillOpacity="0.55" />
        ))}
      </svg>
    </div>
  )
}
