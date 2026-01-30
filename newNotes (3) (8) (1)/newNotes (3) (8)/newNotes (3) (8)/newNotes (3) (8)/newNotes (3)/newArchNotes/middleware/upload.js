const multer = require("multer"); // Import multer for file uploads
const path = require("path");
const fs = require("fs"); // Import fs to handle file system operations
// Ensure upload directory exists
const uploadDir = "uploads/profile";
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext); 
  },
});

const upload = multer({ storage });

module.exports = upload; 