const express=require('express');
const router=express.Router();
const User=require('../models/userModel');
const authMiddleware=require('../middleware/authMiddleware');
const upload=require('../middleware/multerMiddleware');
const {uploadAvatar}=require('../controllers/userController');
router.get('/profile',authMiddleware,async(req,res)=>{
    const user=await User.findById(req.user).select("-password");
    res.json(user);
});
router.post("/avatar", authMiddleware, upload.single("avatar"), uploadAvatar);
router.put('/profile',authMiddleware,async(req,res)=>{
    const user=await User.findById(req.user);
    if(!user){
        return res.status(404).json({message:"User not found"});
    }
   const { name, email, password } = req.body;
  if (name) user.name = name;
  if (email) user.email = email;
  if (password) {
    const bcrypt = require('bcryptjs');
    user.password = await bcrypt.hash(password, 10);
  }
  await user.save();
  res.json({message: "Profile updated", user});
});

module.exports=router;

