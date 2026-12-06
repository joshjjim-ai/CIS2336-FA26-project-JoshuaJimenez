# Cougar Commons

A student center website for UH Sugar Land with a study room booking system.
Built as an individual project for CIS 2336 (Fall 2026) at the University of Houston.

## Description

Cougar Commons features a booking form for study rooms in addition to pages for the main page, FAQ, transportation, and references. The form is verified both in the browser and on an Express server, which prevents double bookings and stores reservations to a JSON file.


**Features**
- Live "open right now" hours board
- Booking form with client-side validation
- `POST /book` processes the form and checks input and availability
- `GET /confirmation` shows the booking confirmation
- `GET /availability` shows whether a room is free
- Clear error pages: 400 for invalid input, 409 for a double-booking

**Built with:** HTML, CSS, JavaScript, Node.js, Express

## How to install and run

Requires [Node.js](https://nodejs.org/).

1. Download or clone this repository.
2. Open a terminal in the `backend` folder:

3. Open http://localhost:8080 in your browser.

## How to use

1. Click **Book a room** in the navigation.
2. Fill out the form (UH email, room, date within 14 days, start time, length up to 3 hours).
3. Submit to see a confirmation or a decline with the reason.

Check whether a room is free:
`http://localhost:8080/availability?room=Study Room 1&date=2026-12-10&start=10&duration=1`

## Project structure

    backend/   Express server (app.js) and bookings.json (created on first booking)
    frontend/  HTML pages, style.css, script.js, images

## Credits

- Map: OpenStreetMap contributors
- Fonts: Google Fonts (Bitter, Public Sans)
- Café photo: Michael Garlick, CC BY-SA 2.0, via Wikimedia Commons
- AI assistance: Claude (Anthropic). See `reference.html` for details.

# UH Sugar Land Student Center Web App

## Project structure

```text
project-folder/
├── frontend/
│   ├── index.html  (Homepage)
    ├── FAQ.html
    ├── roombooking.html
    ├── reference.html
│   └── script.js
├── backend/
│   └── app.js
├── package.json
└── README.md
```

## Below is an example of instruction on how to test/run the app (first-time setup). 
## You need to update it to reflect how to test/use your app.

In VS code, open a terminal in the project root (the folder containing both `frontend` and `backend`) and run:

```bash
npm init -y
npm install express path
node backend/app.js

```
Open http://localhost:8080  in a browser and test the interactive web app.

