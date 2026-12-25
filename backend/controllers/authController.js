import User from "../models/User.js";
import Otp from "../models/Otp.js";
import validator from "validator";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto"
import { sendEmailOTP, sendEmail } from "../services/emailService.js";


// otp genrate krne ke liye 
const generateOTP = () =>
  crypto.randomInt(100000, 1000000).toString();

// const generateSlug = (name) =>
//   name.toLowerCase().replace(/\s+/g, "-") 



// signup krne ke liye
export const signup = async (req, res) => {
  try {
    let { name, email, password, phone } = req.body;

    email = validator.normalizeEmail(email || "");
    name = typeof name === "string" ? name.trim() : "";
    phone = typeof phone === "string" ? phone.trim() : "";


    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: "All fields required" });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ message: "Invalid email" });
    }

    if (name.length < 2 || name.length > 80 || typeof password !== "string" || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: "Name must be 2–80 characters and password 8–128 characters" });
    }

    if (!validator.isMobilePhone(phone, "any")) {
      return res.status(400).json({ message: "Invalid phone number" });
    }


    const exist = await User.findOne({ email });
    if (exist) {
      return res.status(400).json({ message: "User already exists" });
    }

    const otp = generateOTP();

    // otp delete krne ke liye
    await Otp.deleteMany({ email });

    // photo wala logic 
    let photo = ""

    if (req.file) {
      photo = req.file.path
    }
    // verify se pehle temp. data store krne ke liye
    await Otp.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      phone,
      photo,

      otp: crypto.createHash("sha256").update(otp).digest("hex"),
      attempts: 0,
      expiresAt: Date.now() + 5 * 60 * 1000
    });

    // otp bhjene ke liye
    try {
      await sendEmailOTP(email, otp);
    } catch (err) {
      await Otp.deleteMany({ email });
      return res.status(502).json({ message: "OTP email could not be sent. Please try again." });
    }

    res.json({
      success: true,
      message: "OTP sent to email"
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// otp verify krne ke liey 

export const verifyOtp = async (req, res) => {
  try {
    let { email, otp } = req.body;

    email = validator.normalizeEmail(email || "");

    if (!validator.isEmail(email) || !/^\d{6}$/.test(String(otp || ""))) {
      return res.status(400).json({ message: "Email & OTP required" });
    }


    const record = await Otp.findOne({ email }).select("+otp").sort({ createdAt: -1 });

    if (!record) {
      return res.status(400).json({ message: "OTP not found" });
    }

    if (record.attempts >= 5) {
      return res.status(429).json({ message: "Too many attempts. Request a new OTP." });
    }

    const otpHash = crypto.createHash("sha256").update(String(otp)).digest("hex");
    if (record.otp !== otpHash) {
      await Otp.updateOne(
        { _id: record._id, attempts: { $lt: 5 } },
        { $inc: { attempts: 1 } }
      );
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (record.expiresAt < Date.now()) {
      return res.status(400).json({ message: "OTP expired" });
    }

    if (!record.password) {
      return res.status(400).json({
        message: "Signup data missing. Please signup again"
      });
    }


    const claimedOtp = await Otp.findOneAndUpdate(
      {
        _id: record._id,
        consumedAt: { $exists: false },
        attempts: { $lt: 5 },
        expiresAt: { $gt: new Date() }
      },
      { $set: { consumedAt: new Date() } },
      { new: true }
    );

    if (!claimedOtp) {
      return res.status(409).json({ message: "OTP was already used or expired. Request a new OTP." });
    }

    const user = await User.create({
      name: claimedOtp.name,
      email: claimedOtp.email,
      password: claimedOtp.password,
      role: "visitor",
      phone: claimedOtp.phone,
      photo: claimedOtp.photo
    });


    await Otp.deleteMany({ email });

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d"
      }
    )

    res.json({
      success: true,
      message: "Account created successfully",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token
      }
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// login krne ke liye
export const login = async (req, res) => {
  try {
    let { email, password } = req.body;

    email = validator.normalizeEmail(email || "");


    if (!validator.isEmail(email) || validator.isEmpty(password || "")) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "Account is deactivated" })
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      success: true,
      message: "Login successful",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token
      }
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


export const forgotPassword = async (req, res) => {
  try {

    const email = validator.normalizeEmail(req.body.email || "")

    if (!email) {
      return res.status(400).json({ message: "Email is required" })
    }

    const user = await User.findOne({ email })

    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    const resetToken = crypto.randomBytes(32).toString("hex")

    const hashedToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex")

    user.resetPasswordToken = hashedToken

    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000

    await user.save()

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173"
    const resetUrl = `${frontendUrl.replace(/\/$/, "")}/reset-password/${resetToken}`

    await sendEmail({

      to: user.email,

      subject: "Reset Your Password",

      html: `

    <div
      style="
        font-family: Arial;
        padding: 20px;
      "
    >

      <h2>
        Password Reset
      </h2>

      <p>
        Click below to reset
        your password
      </p>

      <a
        href="${resetUrl}"

        style="
          display:inline-block;
          padding:12px 20px;
          background:#4f46e5;
          color:white;
          text-decoration:none;
          border-radius:8px;
        "
      >

        Reset Password

      </a>

      <p>
        Link expires in
        15 minutes
      </p>

    </div>

  `

    });

    res.json({
      success: true,
      message: "password reset link generated",

    })



  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}


export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params

    const { password } = req.body

    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: "Password must be 8–128 characters" })
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex")


    const user = await User.findOne({
      resetPasswordToken: hashedToken,

      resetPasswordExpire: {
        $gt: Date.now()
      }
    })

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired token" })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    user.password = hashedPassword

    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined

    await user.save()

    res.json({
      success: true,
      message: "Password reset successful"
    })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
