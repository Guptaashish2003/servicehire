import jwt from 'jsonwebtoken';
import { NextApiRequest } from 'next';
import User from '@/models/User';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
}

export async function getUserFromRequest(req: NextApiRequest): Promise<AuthUser | null> {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.substring(7);
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = await User.findById(decoded.userId);
    
    if (!user) return null;
    
    return {
      _id: user._id.toString(),
      name: user.name,
      email: user.email
    };
  } catch (error) {
    return null;
  }
}

export function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}