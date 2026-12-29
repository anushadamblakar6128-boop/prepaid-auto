# Smart Auto Shivamogga: progress

## Phase 1: accounts and roles (demo level)
Done:
- Passenger and driver registration, login, logout
- Super Administrator first-time setup; creates Police and Staff 1, 2, 3 accounts
- Separate dashboard per role, account disable and enable
- Salted PBKDF2 password hashes
- Driver verification, night pass, editable fares, complaint inspection and challan request

Limits:
- No backend: accounts and rides stay in one browser
- Role checks run in the browser and can be bypassed with developer tools
- New screens are in English only

## Phase 2: name, KA numbers, night check
Done:
- App renamed to Smart Auto Shivamogga
- Sample auto numbers use KA 14
- Night fare and night pass apply automatically from 10 pm to 6 am (device clock)

## Phase 3: photos and document expiry
- Driver and auto photos; a new photo needs verification again
- Expired and expiring-soon warnings; Staff 1 renews licence expiry

## Phase 4: fares, permits, destinations
- Staff 2 adds and removes destinations and records permits
- An expired permit stops rides

## Phase 5: complaints
- Inspection note, challan requested, challan issued or closed; passenger sees status

## Phase 6: safety and history
- SOS calls 112 and records a demo alert for the police screen
- Ride history for passengers and drivers

## Phase 7: languages
- English, Telugu, Hindi, Kannada on app screens (needs review by native speakers)

## Phase 8: backend on your own laptop (no API keys)
- Run `npm run server`; phones on the same Wi-Fi share accounts and rides
- Data is kept in server-data.json (never uploaded to GitHub)

## Phase 9: security
- Server checks every role and limits what each role receives
- scrypt password hashes, login try limit, signed QR verification

## Limits
- Works while the laptop runs; the GitHub Pages link still keeps data per browser
- Plain HTTP on local Wi-Fi: use made-up details; phone location sharing needs HTTPS
- Payment is a demo; no OTP

## Maps, fare by distance and ride OTP
- OpenStreetMap pickup and destination, fare per km of road distance (estimate if the route service fails)
- Passenger's 4-digit OTP is needed to start a ride
- Live passenger and driver location during a ride; police see live rides
- Server uses HTTPS when key.pem and cert.pem exist (needed for GPS on phones)

## Safety, nearest driver and two-way ratings
- Drivers can share location while waiting; the nearest free driver is chosen
- Fare: ₹40 per km, no extra by day, 1.25 times from 10 pm to 6 am
- Women's safety: send trip and location to a trusted contact, call 181, SOS 112
- Passengers and drivers rate each other; drivers can report a problem
