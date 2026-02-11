import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Client from '@/models/Client';
import { generateIframeToken } from '@/lib/auth-token';

export async function POST(req: Request) {
  await dbConnect();
  try {
    const { clientId } = await req.json();

    if (!clientId) {
      return NextResponse.json({ error: 'Client ID required' }, { status: 400 });
    }

    const client = await Client.findById(clientId);
    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }

    const token = generateIframeToken(clientId);
    
    // In production, you might return the full URL
    // const url = `${process.env.NEXTAUTH_URL}/iframe/client/${token}`;
    
    return NextResponse.json({ token });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to generate token' }, { status: 500 });
  }
}
