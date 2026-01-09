
const User = require("../models/userModel");

exports.uploadAvatar=async(req,res)=>{
    try {
    const user = await User.findById(req.user);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Save file path in DB
    user.avatar = req.file.path;
    await user.save();

    res.json({ message: "Avatar uploaded", user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}