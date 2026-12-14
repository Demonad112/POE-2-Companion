/**
 * E1: the still astrolabe ring behind the home hero (DESIGN.md › Home hero). Decorative and static: no animation, so
 * reduced motion and the effects tiers need nothing. Sits behind every block on the page (home.css) and is hidden
 * with the rest of the hero extras once a character is saved.
 */
export function HeroRing() {
  return (
    <svg aria-hidden className="hero-ring hero-extra" viewBox="0 0 620 620" fill="none">
      <circle cx="310" cy="310" r="300" strokeOpacity=".35" />
      <circle cx="310" cy="310" r="262" strokeOpacity=".25" strokeDasharray="2 9" />
      <circle cx="310" cy="310" r="190" strokeOpacity=".18" />
      <path d="M310 10v40M310 570v40M10 310h40M570 310h40" strokeOpacity=".5" />
    </svg>
  )
}
