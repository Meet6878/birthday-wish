// The gate's big flip clock. Each card holds four halves: the new top and the
// old bottom stay still; the old top folds down and the new bottom folds in.
// CSS alone shows the right time for the gate state (11:59 locked, 12:00
// open), so it is correct before hydration and in reduced motion; the tap
// animates the two flaps (Gate.jsx).

function FlipCard({ from, to }) {
  return (
    <span className="flip-card" data-flip-card>
      <span className="flip-back" />
      <span className="flip-sizer">{to}</span>
      <span className="flip-half flip-top">{to}</span>
      <span className="flip-half flip-bottom">{from}</span>
      <span data-flap="top" className="flip-half flip-top">
        {from}
      </span>
      <span data-flap="bottom" className="flip-half flip-bottom">
        {to}
      </span>
    </span>
  );
}

export default function FlipClock() {
  return (
    <span data-gate-clock className="flip-clock" aria-hidden="true">
      <FlipCard from="11" to="12" />
      <span className="flip-colon">:</span>
      <FlipCard from="59" to="00" />
    </span>
  );
}
