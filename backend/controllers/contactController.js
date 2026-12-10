import asyncHandler from '../utils/asyncHandler.js';
import sendEmail from '../utils/sendEmail.js';

// @desc    Send a contact-form message to the store owner
// @route   POST /api/contact
// @access  Public
export const sendContactMessage = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;

  const to = process.env.CONTACT_EMAIL || process.env.ADMIN_EMAIL;
  if (!to) {
    res.status(500);
    throw new Error('Contact email is not configured');
  }

  // Plain text only: user input is never placed inside HTML
  await sendEmail({
    to,
    subject: `[Contact] ${subject}`,
    text: `From: ${name} <${email}>\n\n${message}`,
  });

  res.json({ success: true, message: 'Thanks! Your message has been sent.' });
});