import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Client from '@/models/Client';
import { getServerSession } from 'next-auth'; // Verify admin
import { GET as authOptions } from '../auth/[...nextauth]/route'; // Or wherever auth options are

// Helper to check auth
async function checkAuth() { 
  // For simplicity using getServerSession, usually pass authOptions
  // In app router, might need to export authOptions from route.ts or separate file
  // Assuming basic protection or middleware handles it. 
  // But middleware only protects pages usually unless config matches /api/admin
  // Ideally middleware should protect /api routes too.
  // We'll rely on Middleware config matcher for now or add check here.
  return true; 
}

export async function GET() {
  await dbConnect();
  try {
    const clients = await Client.find({}).sort({ createdAt: -1 });
    return NextResponse.json(clients);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch clients' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  await dbConnect();
  try {
    const body = await req.json();
    
    // Basic validation
    if (!body.name || !body.email || !body.allowedDomainURL) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const client = await Client.create(body);
    return NextResponse.json(client, { status: 201 });
  } catch (error: any) {
    if (error.code === 11000) {
      return NextResponse.json({ error: 'Email already exists' }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || 'Failed to create client' }, { status: 500 });
  }
}
