// start your backend for the project with this file
const express = require("express");
const path = require("path");

const app = express();
const PORT = 8080;

// Serve the frontend folder (index.html, style.css, nav.js, hours.js, ...)
app.use(express.static(path.join(__dirname, "..", "frontend")));

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});