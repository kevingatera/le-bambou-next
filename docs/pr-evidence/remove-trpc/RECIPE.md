# Reproducing the before/after form captures

Local only: never production credentials, a production database, or real sends.

## Local services

```bash
docker run -d --name lbgl-pg -e POSTGRES_PASSWORD=pw -e POSTGRES_DB=le_bambou -p 55432:5432 postgres:16-alpine
docker run -d --name lbgl-mailpit -p 11025:1025 -p 18025:8025 axllent/mailpit
DATABASE_URL=postgres://postgres:pw@localhost:55432/le_bambou pnpm db:push
```

Mail in `src/server/utils/emailDelivery.ts` goes to Resend in production and to Zoho
in development, so neither can be pointed at the capture server from outside. For the
captures only, the transporter was temporarily patched to use
`nodemailer.createTransport(process.env.SMTP_URL)` when `SMTP_URL` is set, built, run,
and reverted before committing. The patch touches transport only: subjects, bodies and
reply-to values are the code under test. Reset between runs with
`TRUNCATE "le-bambou-next_booking" RESTART IDENTITY` in Postgres and
`DELETE http://localhost:18025/api/v1/messages` for Mailpit.

Note on the before build: at the before revision the booking schema used
`z.record(serviceIdEnum, ...)` for service counts, which in Zod 4 requires a count for
every service, while the form sends counts for the chosen services only, so no booking
could complete. The before capture used `z.partialRecord` in place of `z.record` (a
one-word temporary change, transport-patch style) so the same booking could be driven
through on both builds. This branch ships that correction in the server action.

## Builds and runs

```bash
SKIP_ENV_VALIDATION=1 NEXT_PUBLIC_GALLERY_BASE_URL=https://assets.lebambougorillalodge.com pnpm build
DATABASE_URL=postgres://postgres:pw@localhost:55432/le_bambou SMTP_URL=smtp://localhost:11025 \
  EMAIL_FROM="Le Bambou Gorilla Lodge <noreply@lebambougorillalodge.com>" \
  EMAIL_TO="info@lebambougorillalodge.com" pnpm exec next start -p 3101   # before
# same on another port for after
```

Use the production build, not `next dev`: the booking draft in localStorage misbehaves
under dev's double effects.

## Driving the forms

`pnpm dlx agent-browser` with a session per run: `set viewport 1440 900` or `390 844`,
open the page, `snapshot -i -c`, then `fill`/`click` by ref (refs change after every
snapshot). Test data, identical on both builds and both viewports:

- Contact: name `Jane Tester`, email `jane.tester@gmail.com`, message
  `Hello, we would like to visit in January.` The guest address needs a domain with MX
  records because booking validates that way (contact does not).
- Booking: clear `localStorage["bookingFormData"]` first, pick the check-in and
  check-out days from the calendar, keep the default Double full-board room and the
  auto-selected full-day transport, message `Please arrange a packed lunch.`, guest
  `Jane Tester` / `jane.tester@gmail.com`, then Confirm Booking. The committed
  screenshots are the contact success message and the booking confirmation overlay.
- Invalid guest email: at the Guest Details step, `not-an-email` still shows
  "Invalid email format" before the review step on both builds.

Captured mail comes from `GET http://localhost:18025/api/v1/messages` and
`GET http://localhost:18025/api/v1/message/<ID>`. Compare subjects, recipients,
reply-to and bodies after removing Mailpit's own ID, date and size fields: identical
apart from the reply-to change (lodge notification now replies to the guest) and, for
the markup probe below, escaping. Booking rows compare field for field apart from
`created_at`/`updated_at`.

Markup probe: send the contact message `<b>bold</b> <img src=x>`. Before, the captured
HTML contains that markup raw; after, it contains
`&lt;b&gt;bold&lt;/b&gt; &lt;img src=x&gt;`, which mail clients show as visible text.

## Server-side rejection probes

Before (tRPC batch endpoint):

```bash
curl -s "http://localhost:3101/api/trpc/booking.create?batch=1" -H 'content-type: application/json' \
  -d '{"0":{"json":{...booking with checkOut before checkIn...}}}'
```

After (server action): the action IDs are in the built client chunks
(`grep -o 'createServerReference("[a-f0-9]*"' .next/static/chunks/*.js`, named
`createBooking` and `sendContactEmail` in the chunk). A direct POST sends the arguments
as a JSON array in form field `0`, with the `Next-Action` header:

```bash
curl -s -X POST http://localhost:3102/booking -H "Next-Action: <createBooking id>" \
  -H "Origin: http://localhost:3102" -F '0=[{...booking object...}]'
```

Both reject bad email, missing fields, past check-in and check-out on or before
check-in with the same Zod messages, and no database row is written.

## Sizes and pixels

Client JavaScript per page, in a fresh browser session after load:
`performance.getEntriesByType('resource').filter(r => r.name.includes('.js'))`, summing
`transferSize` over the entries.

Pixels: `node scripts/compare-pages.mjs <before-url> <after-url>` against the two
running builds (all pages, phone and desktop, Christmas off and on).
