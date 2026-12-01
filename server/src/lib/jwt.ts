import jwt, { SignOptions } from 'jsonwebtoken';

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set');
  }
  return secret;
}

export function signToken(userId: string): string {
  return jwt.sign({ userId }, getSecret(), {
    expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as SignOptions['expiresIn'],
  });
}

/** Returns the userId from a valid token; throws if the token is invalid or expired. */
export function verifyToken(token: string): string {
  const decoded = jwt.verify(token, getSecret()) as { userId: string };
  return decoded.userId;
}
