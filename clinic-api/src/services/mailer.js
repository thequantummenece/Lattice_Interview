const nodemailer = require('nodemailer');

let transporterPromise = null;

function getTransporter() {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      if (process.env.SMTP_HOST) {
        return nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT) || 587,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        });
      }
      const test = await nodemailer.createTestAccount();
      console.log('No SMTP set, using Ethereal test inbox:', test.user);
      return nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        auth: { user: test.user, pass: test.pass },
      });
    })();
  }
  return transporterPromise;
}

async function sendMail(to, subject, text) {
  try {
    const transporter = await getTransporter();
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM || 'Clinic <no-reply@clinic.local>',
      to, subject, text,
    });
    const preview = nodemailer.getTestMessageUrl(info);
    if (preview) console.log('Email preview:', preview);
  } catch (err) {
    transporterPromise = null;
    console.error('Email failed:', err.message);
  }
}

module.exports = { sendMail };