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

## Pending
- Phase 8: backend and database shared between phones
- Phase 9: signed QR, server-side security, final testing
