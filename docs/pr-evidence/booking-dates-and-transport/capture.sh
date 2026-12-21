#!/bin/bash
# PR screenshots. Usage: capture.sh before|after
# before = main build on :3124 (native date inputs), after = branch build on :3123.
# Same stay on both: 10-13 Jan 2027, 2 adults, full-day transport and a boat tour.
export PATH=/root/.local/share/fnm/node-versions/v22.22.0/installation/bin:$PATH
WHICH=$1
OUT=/root/sources/lbgl-projects/le-bambou-next/docs/pr-evidence/booking-dates-and-transport
mkdir -p "$OUT"
cd /tmp
AB="pnpm dlx agent-browser --session lbcap-$WHICH"
ab() { $AB "$@" 2>&1 | tail -1; }
if [ "$WHICH" = before ]; then U=http://localhost:3124; else U=http://localhost:3123; fi

pick_dates() {
  if [ "$WHICH" = before ]; then
    ab fill '#checkIn' 2027-01-10
    ab fill '#checkOut' 2027-01-13
    ab fill '#adults' 2
  else
    ab click '#checkIn'
    for i in 1; do ab click '[aria-label="Next month"]'; done
    ab click '[data-day="2027-01-10"]'
    sleep 0.3
    ab click '[data-day="2027-01-13"]'
    ab click '[aria-label="One more: adults"]'
  fi
}

ab set viewport 390 844 3
ab open $U/booking
ab eval 'localStorage.clear(); "x"'
ab reload
sleep 2
if [ "$WHICH" = after ]; then
  ab click '#checkIn'
  sleep 0.4
  ab screenshot "$OUT/$WHICH-phone-calendar.png"
  ab press Escape
else
  ab screenshot "$OUT/$WHICH-phone-calendar.png"
fi
pick_dates
sleep 0.4
ab screenshot "$OUT/$WHICH-phone-dates.png"
ab find role button click --name "Next"
ab find role button click --name "Next"
sleep 0.4
ab click '#boatTour'
sleep 0.4
ab screenshot "$OUT/$WHICH-phone-services.png"

ab set viewport 390 844 3
ab open $U/
sleep 3
ab scrollintoview '#booking-call-to-action-with-reservation-section'
sleep 0.5
ab screenshot "$OUT/$WHICH-phone-home-bar.png"
ab close
