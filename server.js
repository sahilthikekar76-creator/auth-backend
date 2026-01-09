const express=require('express');
const cors=require('cors');
const path=require('path');
require("dotenv").config();
const cookieParser = require("cookie-parser");
const connectDB=require("./config/db");
const authRoutes=require("./routes/authRoute")
const userRoutes=require("./routes/userRoute")
const app=express();
app.use(cors({
     origin: "http://localhost:5173",
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());
app.use("/uplods", express.static(path.join(__dirname, "uplods")));

connectDB();
app.use("/api/auth",authRoutes);
app.use("/api/users",userRoutes);
const PORT=process.env.PORT||5000;
app.listen(PORT,()=>{
    console.log(`Server running on port ${PORT}`)
});