// Add leading zeros to numbers
function addZero(x, n) {
  while (x.toString().length < n) {
    x = "0" + x;
  }
  return x;
}

// Generate unique ID for records
exports.transform = () => {
  const days = new Date();
  const years = new Date().getFullYear();
  const month = addZero(days.getMonth() + 1, 2); // +1 because getMonth() is 0-based
  const hours = addZero(days.getHours(), 2);
  const mins = addZero(days.getMinutes(), 2);
  const seconds = addZero(days.getSeconds(), 2);
  const mseconds = addZero(days.getMilliseconds(), 3);

  return `${years}${month}${days.getDate()}${hours}${mins}${seconds}${mseconds}${parseInt(
    Math.random() * 100
  )}`;
};

// Remove first two digits of the year
const removeYearPrefix = (year) => {
  return `${year}`.substring(2);
};

// Generate certificate number like YYMMDDHHMMSS
exports.generateCertificateNumber = () => {
  const days = new Date();
  const years = new Date().getFullYear();
  const month = addZero(days.getMonth() + 1, 2);
  const day = addZero(days.getDate(), 2);
  const hours = addZero(days.getHours(), 2);
  const mins = addZero(days.getMinutes(), 2);
  const seconds = addZero(days.getSeconds(), 2);
  const y = removeYearPrefix(years);

  return `${y}${month}${day}${hours}${mins}${seconds}`;
};

// Generate random 8-character verification code
exports.getv_code = () => {
  const chars =
    "qwertyuiopasdfghjklzxcvbnmQWRERTYUIOPASDFGHJKLMNBVCXZ@#$%^&*+123456789";
  let v_code = "";
  for (let i = 0; i < 8; i++) {
    v_code += chars[parseInt(Math.random() * chars.length)];
  }
  return v_code;
};

// Generate random 8-digit numeric ticket
exports.get_ticket = () => {
  const chars = "123456789";
  let ticket = "";
  for (let i = 0; i < 8; i++) {
    ticket += chars[parseInt(Math.random() * chars.length)];
  }
  return ticket;
};
