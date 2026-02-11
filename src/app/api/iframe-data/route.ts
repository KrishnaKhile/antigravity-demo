import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Invoice from '@/models/Invoice';
import Client from '@/models/Client';
import { verifyIframeToken } from '@/lib/auth-token';

export async function GET(req: Request) {
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const token = searchParams.get('token');

  if (!token) return NextResponse.json({ error: 'Token required' }, { status: 400 });

  const decoded = verifyIframeToken(token);
  if (!decoded || !decoded.clientId) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 403 });
  }

  try {
      // Fetch invoices for this client
      // Only show PENDING or OVERDUE for payment? Or all?
      // Usually show all, but pay only pending.
      const invoices = await Invoice.find({ 
          client: decoded.clientId,
          status: { $in: ['PENDING', 'OVERDUE', 'PAID'] } 
      }).sort({ createdAt: -1 });

      return NextResponse.json({ invoices });
  } catch (error) {
      return NextResponse.json({ error: 'Data fetch failed' }, { status: 500 });
  }
}
