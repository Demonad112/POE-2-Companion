const TICKS = Array.from({ length: 24 }, (_, i) => i * 15)

/** Stands where the card would be for a step that has none: a brass compass rose. Colour: `.step-compass` in styles/home.css. */
export function StepCompass() {
  return (
    <svg className="step-compass" viewBox="0 0 240 240" fill="none" aria-hidden="true">
      <g transform="translate(0 -30)" stroke="currentColor">
        <circle cx="120" cy="150" r="104" strokeOpacity=".5" />
        <circle cx="120" cy="150" r="96" strokeOpacity=".25" />
        <circle cx="120" cy="150" r="62" strokeOpacity=".3" />
        <path d="M120 30v240M0 150h240M46 76l148 148M194 76 46 224" strokeOpacity=".16" />
        {TICKS.map((a) => (
          <path key={a} d="M120 46v8" transform={`rotate(${a} 120 150)`} strokeOpacity=".6" />
        ))}
        <path d="M120 78l13 59 59 13-59 13-13 59-13-59-59-13 59-13z" fill="currentColor" fillOpacity=".85" stroke="none" />
        <path className="sc-shade" d="M120 78v72l13-13zM192 150h-72l13 13zM120 222v-72l-13 13zM48 150h72l-13-13z" stroke="none" />
        <path d="M36 83q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9ZM204 83q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9Z" fill="currentColor" stroke="none" />
        <path d="M36 92 120 150 204 92" strokeOpacity=".6" strokeDasharray="3 5" />
      </g>
    </svg>
  )
}
