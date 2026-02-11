import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import ClientService from '@/models/ClientService';
import Client from '@/models/Client';
import jwt from 'jsonwebtoken';

const SECRET = process.env.APP_SECRET || 'changeme_for_iframe_signing';

export async function GET(req: Request) {
  await dbConnect();
  
  // Extract token from header or query
  const { searchParams } = new URL(req.url);
  const token = searchParams.get('token');

  if (!token) {
    return NextResponse.json({ error: 'Token required' }, { status: 401 });
  }

  try {
    const decoded: any = jwt.verify(token, SECRET);
    const clientId = decoded.clientId;

    if (!clientId) throw new Error('Invalid token');

    // Fetch active services due for billing
    // Same logic as admin billing but scoped to this client
    const now = new Date();
    // Show services due in next 30 days so they can renew early?
    // User said "EXPIRING SERVICES".
    const upcomingDate = new Date();
    upcomingDate.setDate(upcomingDate.getDate() + 15); // Look ahead 15 days as requested

    const services = await ClientService.find({ 
      client: clientId, 
      isActive: true,
      $or: [
          { nextBillingDate: { $lte: upcomingDate } },
          { nextBillingDate: null } 
      ]
    }).populate('service', 'name defaultPrice description');

    return NextResponse.json(services);

  } catch (error) {
    return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 });
  }
}
