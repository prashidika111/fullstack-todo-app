import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";
import prisma from "../lib/prisma.js";
const JWT_SECRET = process.env.JWT_SECRET || "secret123";
const SALT_ROUNDS = 10;
export const register = async (req, res) => 
{
  try {
    const { username, password } = req.body;
    if (!username || !password) 
    {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: "Username and password are required." });
    }
    if (username.trim().length < 3) 
    {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: "Username must be at least 3 characters." });
    }
    if (password.length < 6) 
    {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: "Password must be at least 6 characters." });
    }
    const existingUser = await prisma.user.findUnique({where: { username: username.trim() }});
    if (existingUser) 
    {
      return res.status(StatusCodes.CONFLICT).json({ error: "Username already taken. Please choose another." });
    }
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    await prisma.user.create({
      data: 
      {
        username: username.trim(),
        password: hashedPassword,
      },
    });
    return res.status(StatusCodes.CREATED).json({ message: "Account created successfully! You can now log in." });
  } 
  catch (err) 
  {
    console.error(err);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "Server error. Please try again." });
  }
}; 
export const login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) 
    {
      return res.status(StatusCodes.BAD_REQUEST).json({ error: "Username and password are required." });
    }
    const user = await prisma.user.findUnique({where: { username: username.trim()},});
    if (!user) 
    {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: "Invalid username or password." });
    }
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) 
    {
      return res.status(StatusCodes.UNAUTHORIZED).json({ error: "Invalid username or password." });
    }
    const token = jwt.sign({ userId: user.userId, username: user.username },JWT_SECRET,{expiresIn: "7d"});
    return res.status(StatusCodes.OK).json({message: "Login successful!",token,user: { username: user.username },});
  } 
  catch (err) 
  {
    console.error(err);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "Server error. Please try again." });
  }
};
export const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: {userId: req.user.userId},
      select: {userId: true, username: true, createdAt: true},});
    if (!user) 
    {
      return res.status(StatusCodes.NOT_FOUND).json({ error: "User not found." });
    }
    return res.status(StatusCodes.OK).json({ user });
  } 
  catch (err) 
  {
    console.error(err);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: "Server error." });
  }
};
