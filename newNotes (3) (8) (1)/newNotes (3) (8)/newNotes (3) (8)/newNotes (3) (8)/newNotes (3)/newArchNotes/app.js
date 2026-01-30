const express = require("express"); // Import Express
const app = express();  // Create an Express application
// Middleware to parse JSON request bodies
app.use(express.json());
 // allows frontend requests
const cors = require("cors");

app.use(
  cors({
    origin: "http://localhost:4200", // Angular's default port
    methods: ["GET", "POST", "PUT", "DELETE","OPTIONS"],
    allowedHeaders: ["Content-Type","Authorization"],
  })
); 
// Import route handlers
const userRoutes = require("./routers/user"); // User routes
const noteRoutes = require("./routers/notes"); // Note routes

app.use("/api/v1/user", userRoutes); // Mount user routes
app.use("/api/v1/note", noteRoutes); // Mount note routes
// Serve static files from the "uploads" directory
const path = require("path"); // Import path module
app.use("/uploads", express.static(path.join(__dirname, "uploads"))); // Serve profile images and other uploads
module.exports = app; // Export the Express app
