// Print OTP codes directly in the terminal
const printOtpBox = (label, email, code) => {
  console.log(`\n==============================`);
  console.log(`${label} (${email}): ${code}`);
  console.log(`==============================\n`);
};

// Print Registration OTP
const sendOTP = (email, otp) => {
  printOtpBox('REGISTRATION OTP', email, otp);
};

// Print Collection Token OTP
const sendCollectionToken = (email, token) => {
  printOtpBox('COLLECTION OTP', email, token);
};

module.exports = {
  sendOTP,
  sendCollectionToken
};
