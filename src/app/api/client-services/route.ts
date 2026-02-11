import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import ClientService from '@/models/ClientService';
import Client from '@/models/Client';
import Service from '@/models/Service';

export async function GET(req: Request) {
  await dbConnect();
  try {
    const { searchParams } = new URL(req.url);
    const clientId = searchParams.get('clientId');

    const query = clientId ? { client: clientId } : {};
    
    // Populate client and service details
    const assignments = await ClientService.find(query)
      .populate('client', 'name email')
      .populate('service', 'name defaultPrice')
      .sort({ createdAt: -1 });
      
    return NextResponse.json(assignments);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch assignments' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  await dbConnect();
  try {
    const body = await req.json();
    const { clientId, serviceId, customPrice, billingCycle, startDate, endDate } = body;

    if (!clientId || !serviceId || customPrice === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Check availability
    const client = await Client.findById(clientId);
    const service = await Service.findById(serviceId);

    if (!client || !service) {
      return NextResponse.json({ error: 'Client or Service not found' }, { status: 404 });
    }

    // Check if already assigned
    const existing = await ClientService.findOne({ client: clientId, service: serviceId });
    if (existing) {
        return NextResponse.json({ error: 'Service already assigned to this client' }, { status: 400 });
    }

    // Determine initial nextBillingDate
    // Default is startDate (Bill immediately upon start)
    const start = startDate ? new Date(startDate) : new Date();
    
    // Create
    const assignment = await ClientService.create({
      client: clientId,
      service: serviceId,
      customPrice: parseFloat(customPrice),
      billingCycle: billingCycle || 'MONTHLY',
      startDate: start,
      nextBillingDate: start, // First bill is due on start date
      endDate: endDate ? new Date(endDate) : undefined
    });

    return NextResponse.json(assignment, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to assign service' }, { status: 500 });
  }
}
