const { transporter, isMailEnabled } = require('../config/mail');

const sendBookingConfirmationEmail = async ({
  toEmail,
  memberName,
  classTitle,
  startTime,
  location,
}) => {
  if (!isMailEnabled) {
    return;
  }

  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.MAIL_USER,
    to: toEmail,
    subject: 'IronCore Fitness Class Booking Confirmation',
    text: `Hi ${memberName}, your booking is confirmed for ${classTitle} on ${startTime} at ${location}.`,
  });
};

module.exports = {
  sendBookingConfirmationEmail,
};
