const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: "sandbox.smtp.mailtrap.io", 
  port: 587,                      
  auth: {
    //user: "24c57089f31279",         
    //pass: "8c366b1cbd64f8"  
      user: process.env.SMTP_USER,
     pass: process.env.SMTP_PASS        
  }
});

exports.sendInvitation = async (toEmail, registrationLink) => {
  console.log(`Invitation Email to: ${toEmail}`);
  console.log(`Registration link: ${registrationLink}`);
  return true;
};

//  Add sendNotification method
exports.sendNotification = async (toEmail, message) => {
  console.log(`Notification Email to: ${toEmail}`);
  console.log(`Message: ${message}`);
  return true;  // For testing; replace with actual send if needed
};

