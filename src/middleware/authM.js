import jwt from "jsonwebtoken";
import {StatusCodes} from "http-status-codes";
const JWT_SECRET = process.env.JWT_SECRET;
const authMiddleware = (req, res, next) => 
{
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) 
  {
    return res.status(StatusCodes.UNAUTHORIZED).json({ error: "No token provided. Please log in." });
  }
  const token = authHeader.split(" ")[1];
  try 
  {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } 
  catch (err) 
  {
    return res.status(StatusCodes.UNAUTHORIZED).json({ error: "Invalid or expired token. Please log in again." });
  }
};
export default authMiddleware;
