import jwt from 'jsonwebtoken';

const SECRET = process.env.APP_SECRET || 'changeme_for_iframe_signing';

export function generateIframeToken(clientId: string): string {
  // Token valid for 1 hour by default, or maybe longer depending on use case?
  // Requirements said "secure signed iframe link".
  // usually these might be long-lived or short-lived. Let's make it 24h for now.
  return jwt.sign({ clientId }, SECRET, { expiresIn: '24h' });
}

export function verifyIframeToken(token: string): { clientId: string } | null {
  try {
    const decoded = jwt.verify(token, SECRET) as { clientId: string };
    return decoded;
  } catch (error) {
    return null;
  }
}
