require('dotenv').config();  // Load environment variables from .env

const http = require('http'); // Import http module
const app = require("./app"); // Import the Express app

const PORT = process.env.PORT || 3000; // Use PORT from environment or default to 3000
const server = http.createServer(app); // Create HTTP server with the Express app
// Start the server
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
