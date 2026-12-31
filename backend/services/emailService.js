import fs from "node:fs/promises"
import nodemailer from "nodemailer"

const createEmailTransport = () => {
  const user = process.env.EMAIL_USER
  const pass = process.env.EMAIL_PASS
  if (!user || !pass) {
    throw new Error("Email delivery requires EMAIL_USER and EMAIL_PASS.")
  }

  const auth = { user, pass }
  const host = process.env.SMTP_HOST
  if (host) {
    const port = Number.parseInt(process.env.SMTP_PORT || "587", 10)
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error("SMTP_PORT must be a valid port number.")
    }
    const secure = process.env.SMTP_SECURE === undefined
      ? port === 465
      : process.env.SMTP_SECURE.toLowerCase() === "true"
    return nodemailer.createTransport({ host, port, secure, auth })
  }

  return nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || "gmail",
    auth,
  })
}

const sendEmailMessage = async ({ to, subject, html, attachments = [] }) => {
  const transporter = createEmailTransport()
  try {
    return await transporter.sendMail({
      from: {
        name: process.env.EMAIL_SENDER_NAME || "Visitor Pass",
        address: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      },
      to,
      subject,
      html,
      attachments,
    })
  } catch {
    throw new Error("Email delivery failed. Check the SMTP configuration.")
  }
}

export const sendEmailOTP = (email, otp) => sendEmailMessage({
  to: email,
  subject: "OTP Verification",
  html: `<div><h2>Your verification code</h2><p>${otp}</p></div>`,
})

export const sendEmail = ({ to, subject, html, attachments = [] }) =>
  sendEmailMessage({ to, subject, html, attachments })

export const sendPassEmail = async ({ to, pdfPath }) => {
  const pdfContent = await fs.readFile(pdfPath)
  return sendEmail({
    to,
    subject: "Visitor Pass",
    html: "<h2>Your Visitor Pass</h2>",
    attachments: [{
      filename: "visitor-pass.pdf",
      content: pdfContent,
      contentType: "application/pdf",
    }],
  })
}
