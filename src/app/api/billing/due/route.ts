import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import ClientService from '@/models/ClientService';
import Client from '@/models/Client'; // Ensure model is registered

export async function GET() {
  await dbConnect();
  try {
    const now = new Date();
    
    // Find all active services where nextBillingDate <= now or is null (first time)
    // We also want to include those due soon? e.g. next 7 days?
    // Let's say "Due or Upcoming in 7 days"
    const upcomingDate = new Date();
    upcomingDate.setDate(upcomingDate.getDate() + 15); // Look ahead 15 days

    const dueServices = await ClientService.find({
        isActive: true,
        $or: [
            { nextBillingDate: { $lte: upcomingDate } },
            { nextBillingDate: null } // Never billed
        ]
    })
    .populate('client', 'name email')
    .populate('service', 'name defaultPrice')
    .sort({ nextBillingDate: 1 });

    return NextResponse.json(dueServices);
  } catch (error) {
    console.error('Fetch Due Services Error:', error);
    return NextResponse.json({ error: 'Failed to fetch billing data' }, { status: 500 });
  }
}
