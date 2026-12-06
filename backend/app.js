const express = require('express');
const app = express();
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'bookings.json');
const CLOSING_HOUR = 22;
const ROOMS = { // must match the <option> values in roombooking.html
  'Study Room 1': 2,
  'Study Room 2': 4,
  'Study Room 3': 4,
  'Study Room 4': 6,
  'Study Room 5': 8,
};

// ---------- helpers ----------
function readBookings() {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      if (content) return JSON.parse(content);
    }
  } catch (err) {
    console.error('Could not read bookings.json:', err.message);
  }
  return [];
}

function formatHour(h) {
  return `${h % 12 || 12}:00 ${h >= 12 ? 'PM' : 'AM'}`;
}

function escapeHtml(s = '') {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );
}

// true when no confirmed booking overlaps the requested slot
function isAvailable(room, date, start, duration, bookings) {
  return !bookings.some(
    (e) =>
      e.room === room &&
      e.date === date &&
      start < e.start + e.duration &&
      start + duration > e.start
  );
}

// returns an error message, or null when the fields are valid
function validateFields(b) {
  if (!b.name || b.name.length < 2) return 'Enter your full name.';
  if (!/^[^\s@]+@(cougarnet\.)?uh\.edu$/i.test(b.email || '')) return 'Enter a valid UH email.';
  if (!(b.room in ROOMS)) return 'Choose a valid study room.';
  if (!Number.isInteger(b.guests) || b.guests < 1) return 'Enter how many people will use the room.';
  if (b.guests > ROOMS[b.room]) return `${b.room} holds up to ${ROOMS[b.room]} people.`;

  const picked = new Date(b.date + 'T00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + 14);
  if (isNaN(picked) || picked < today) return 'Choose today or a later date.';
  if (picked > maxDate) return 'Rooms can be booked up to 14 days ahead.';

  if (!Number.isInteger(b.start) || b.start < 8 || b.start >= CLOSING_HOUR) return 'Choose a valid start time.';
  if (![1, 2, 3].includes(b.duration)) return 'Choose 1, 2, or 3 hours.';
  if (b.start + b.duration > CLOSING_HOUR) return `The room must be free by ${formatHour(CLOSING_HOUR)}.`;
  return null;
}

// shared page layout for server-generated pages
function page(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} | Cougar Commons</title>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bitter:wght@500;700&family=Public+Sans:wght@400;600&display=swap">
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <header id="site-header" class="topnav"></header>
  <main class="wrap">
    <section class="feature single" style="border-top:0"><div>${body}</div></section>
  </main>
  <footer><div class="wrap"><p>&copy; 2026 Cougar Commons. A student center for a class project.</p></div></footer>
  <script src="/script.js"></script>
</body>
</html>`;
}

function declinedPage(status, reason) {
  return page('Booking declined', `
    <h1>Booking declined</h1>
    <p>Sorry, we couldn't book that room.</p>
    <p><strong>Reason:</strong> ${escapeHtml(reason)}</p>
    <a class="btn" href="/roombooking.html">Try again</a>`);
}

// ---------- middleware ----------
app.use(express.static(path.join(__dirname, '../frontend')));
app.use(express.urlencoded({ extended: true })); // parses the form body into req.body

// 1) turn raw form strings into a clean booking object
function parseBooking(req, res, next) {
  req.booking = {
    name: (req.body.name || '').trim(),
    email: (req.body.email || '').trim(),
    room: req.body.room,
    guests: Number(req.body.guests),
    date: req.body.date,
    start: Number(req.body.start),
    duration: Number(req.body.duration),
  };
  next();
}

// 2) reject invalid input with 400 Bad Request
function validateBooking(req, res, next) {
  const reason = validateFields(req.booking);
  if (reason) return res.status(400).send(declinedPage(400, reason));
  next();
}

// 3) reject a double-booking with 409 Conflict
function checkAvailability(req, res, next) {
  const { room, date, start, duration } = req.booking;
  if (!isAvailable(room, date, start, duration, readBookings())) {
    return res.status(409).send(declinedPage(409, 'That room is already booked for the selected time.'));
  }
  next();
}

// ---------- routes ----------

// POST: receive and process the booking form
app.post('/book', parseBooking, validateBooking, checkAvailability, (req, res) => {
  const bookings = readBookings();
  const entry = { id: Date.now(), ...req.booking };
  bookings.push(entry);
  fs.writeFileSync(filePath, JSON.stringify(bookings, null, 2));
  res.redirect(303, `/confirmation?id=${entry.id}`); // Post/Redirect/Get
});

// GET: confirmation page for an accepted booking
app.get('/confirmation', (req, res) => {
  const b = readBookings().find((x) => x.id === Number(req.query.id));
  if (!b) return res.status(404).send(page('Not found', '<h1>Booking not found</h1><a href="/">Home</a>'));

  const dateText = new Date(b.date + 'T00:00').toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });
  res.send(page('Booking confirmed', `
    <h1>Booking confirmed</h1>
    <div class="confirm">
      <p>${escapeHtml(b.name)}, you have ${escapeHtml(b.room)} for ${b.guests}
      ${b.guests === 1 ? 'person' : 'people'} on ${dateText},
      ${formatHour(b.start)} to ${formatHour(b.start + b.duration)}.</p>
    </div>
    <a class="btn" href="/roombooking.html">Book another room</a>`));
});

// GET: is a room available?
//   /availability?room=Study Room 2&date=2026-12-08&start=14&duration=2  -> { available: true/false }
//   /availability?room=Study Room 2&date=2026-12-08                      -> list of booked time slots
app.get('/availability', (req, res) => {
  const { room, date } = req.query;
  if (!(room in ROOMS) || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    return res.status(400).json({ error: 'Provide a valid room and a date (yyyy-mm-dd).' });
  }
  const bookings = readBookings();

  if (req.query.start === undefined || req.query.duration === undefined) {
    const booked = bookings
      .filter((e) => e.room === room && e.date === date)
      .map((e) => ({ start: e.start, end: e.start + e.duration }));
    return res.json({ room, date, booked });
  }

  const start = Number(req.query.start);
  const duration = Number(req.query.duration);
  if (!Number.isInteger(start) || !Number.isInteger(duration) || duration < 1 || start < 8 || start + duration > CLOSING_HOUR) {
    return res.status(400).json({ error: 'Provide a valid start hour and duration.' });
  }
  const available = isAvailable(room, date, start, duration, bookings);
  res.json({ room, date, start, duration, available });
});

// 404 for anything else
app.use((req, res) => {
  res.status(404).send(page('Not found', '<h1>Page not found</h1><a href="/">Home</a>'));
});

// error-handling middleware (4 arguments): catches crashes in any route
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send(page('Error', '<h1>Something went wrong</h1><p>Please try again.</p><a href="/">Home</a>'));
});

const port = process.env.PORT || 8080;
app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});