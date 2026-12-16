// The Christmas greeting in the welcome card: a gold star rule, the greeting
// in script, and a velvet bow on the card's bottom edge.
export const HeroGreeting = () => (
  <div className="christmas-greeting">
    <svg aria-hidden="true" viewBox="0 0 260 28">
      <path d="M0 14h92M168 14h92" stroke="currentColor" strokeWidth="1.2" />
      <path
        d="M130 0l2.6 9.2 6.4-4-4 6.4 9.2 2.4-9.2 2.4 4 6.4-6.4-4L130 28l-2.6-9.2-6.4 4 4-6.4-9.2-2.4 9.2-2.4-4-6.4 6.4 4z"
        fill="currentColor"
      />
    </svg>
    <p>Noheli Nziza from Kinigi</p>
    <div aria-hidden="true" className="christmas-bow" />
  </div>
);
