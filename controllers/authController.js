const bcrypt=require('bcryptjs');
const jwt=require('jsonwebtoken');
const nodemailer=require('nodemailer');
const crypto=require('crypto');
const User=require('../models/userModel');
require("dotenv").config();
exports.register=async(req,res)=>{
    try{
        const{name,email,password}=req.body;
        const userExists=await User.findOne({email});
        if(userExists){
            return res.status(400).json({message:"User already exists"});
        }
        const hashedPassword=await bcrypt.hash(password,10);
        const user=await User.create({
            name,
            email,
            password:hashedPassword
        });
        res.status(201).json({message:"User registered Successfully",userId:user._id});
    }catch(err){
        res.status(500).json({error:err.message});
    }
};

exports.login=async(req,res)=>{
    try{
        const {email,password}=req.body;
        const user=await User.findOne({email});
        if(!user){
            return res.status(400).json({message:"Invalid Credentials"});
        }
        const isMatched=await bcrypt.compare(password,user.password);
        if(!isMatched){
            return res.status(400).json({message:"Invalid Credentials"});
        }
        const token=jwt.sign(
            {id:user._id},
            process.env.JWT_SECRET,
            {expiresIn:"1d"}
        )
        res.cookie("token", token, {
            httpOnly: true, // JS cannot access this cookie
            secure: process.env.NODE_ENV === "production", // HTTPS only in prod
            sameSite: "lax", // prevents CSRF in many cases
            maxAge: 24 * 60 * 60 * 1000, // 1 day
        });

        res.json({ message: "Logged in successfully",token });
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
exports.logout=async(req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
  res.json({ message: "Logged out successfully" });
};

exports.forgotPassword=async(req,res)=>{
    const {email}=req.body;
    try{
        const user=await User.findOne({email});
        if(!user)return res.status(404).json({message:"User not found"});

        const token=crypto.randomBytes(20).toString('hex');
        user.resetPasswordToken=token;
        user.resetPasswordExpires=Date.now()+60*60*1000;//1hr
        await user.save();
        console.log("TOKEN SAVED IN DB:", user.resetPasswordToken);
console.log("EXPIRES AT:", user.resetPasswordExpires, "NOW:", Date.now());
        const transporter=nodemailer.createTransport({
            service:"Gmail",
            auth:{
                user:process.env.USER_MAIL,
                pass:process.env.USER_PASS,
            },
        });
        const resetLink=`http://localhost:5173/reset-password/${token}`;
        const mailOptions={
            from:process.env.USER_MAIL,
            to:user.email,
            subject: "Reset your password",
            text:`Click this link to reset your password ${resetLink}`
        }
        try {
            await transporter.sendMail(mailOptions); // wait here
            res.json({ message: "Reset link sent to your email" }); // only send after success
        } catch (err) {
            console.log("Error sending email:", err);
            res.status(500).json({ message: "Failed to send email" });
        }

    }catch(err){
        console.log(err);
        res.status(500).json({message:"Server Error"});
    }
};

exports.resetPassword=async(req,res)=>{
    const {token}=req.params;
    const{password}=req.body;
    console.log("RESET PASSWORD HIT"); // 👈 add this
        console.log("TOKEN:", req.params.token);
    try{
        
        const user=await User.findOne({
            resetPasswordToken:token,
            resetPasswordExpires:{$gt:Date.now()}
        })
        if(!user)return res.status(400).json({message:"invalid token or expires"});
        console.log("EXPIRES AT:", user.resetPasswordExpires, "NOW:", Date.now());

        if (user.resetPasswordExpires < Date.now()) {
            return res.status(400).json({ message: "Token expired" });
         }
        const hashedPassword=await bcrypt.hash(password,10);

        user.password=hashedPassword;
        user.resetPasswordToken=undefined;
        user.resetPasswordExpires=undefined;

        await user.save();
        res.json({ message: "Password has been reset successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
  }
};
