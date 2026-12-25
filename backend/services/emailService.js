import axios from "axios"
import fs from "fs"

const sendProviderEmail = async ({ to, subject, html, attachments = [] }) => {
  const apiKey = process.env.BREVO_API_KEY
  const senderEmail = process.env.BREVO_SENDER_EMAIL

  if (!apiKey || !senderEmail) {
    throw new Error("Email provider is not configured")
  }

  try {
    const response = await axios.post(
      "https://api.brevo.com/v3/smtp/email",
      {
        sender: {
          name: process.env.BREVO_SENDER_NAME || "Visitor Pass",
          email: senderEmail
        },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        ...(attachments.length ? { attachment: attachments } : {})
      },
      {
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json"
        },
        timeout: 10000
      }
    )

    return response.data
  } catch {
    throw new Error("Email provider request failed")
  }
}

export const sendEmailOTP = (email, otp) => sendProviderEmail({
  to: email,
  subject: "OTP Verification",
  html: `<div><h2>Your verification code</h2><p>${otp}</p></div>`
})

export const sendEmail = ({ to, subject, html, attachments = [] }) =>
  sendProviderEmail({ to, subject, html, attachments })

export const sendPassEmail = async ({ to, pdfPath }) => {
  const pdfContent = await fs.promises.readFile(pdfPath, { encoding: "base64" })
  return sendEmail({
    to,
    subject: "Visitor Pass",
    html: "<h2>Your Visitor Pass</h2>",
    attachments: [{ name: "visitor-pass.pdf", content: pdfContent }]
  })
}
