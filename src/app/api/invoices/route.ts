import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Invoice from '@/models/Invoice';
import Client from '@/models/Client';
import ClientService from '@/models/ClientService';
import { generateInvoice } from '@/lib/billing';

export async function GET() {
  await dbConnect();
  try {
    const invoices = await Invoice.find({})
      .populate('client', 'name email')
      .sort({ createdAt: -1 });
    return NextResponse.json(invoices);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch invoices' }, { status: 500 });
  }
}

// Manual Invoice Generation
export async function POST(req: Request) {
  await dbConnect();
  try {
    const { clientId, date } = await req.json();

    if (!clientId) {
      return NextResponse.json({ error: 'Client ID required' }, { status: 400 });
    }

    const client = await Client.findById(clientId);
    if (!client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }

    // Fetch active services for this client
    const allServices = await ClientService.find({ 
      client: clientId, 
      isActive: true 
    }).populate('service');

    if (allServices.length === 0) {
      return NextResponse.json({ error: 'No active services found for this client' }, { status: 400 });
    }

    // FILTER FOR EXPIRED / DUE SERVICES (Allow 15 days lookahead for renewal)
    const now = new Date();
    const renewalWindow = new Date();
    renewalWindow.setDate(renewalWindow.getDate() + 15);

    const dueServices = allServices.filter((s: any) => {
        // If nextBillingDate is present, verify it is <= renewalWindow (15 days from now)
        if (s.nextBillingDate) {
            return new Date(s.nextBillingDate) <= renewalWindow;
        }
        // If no nextBillingDate (first time), assume it's due
        return true;
    });

    if (dueServices.length === 0) {
         return NextResponse.json({ error: 'No services are due for billing yet' }, { status: 400 });
    }

    const dueDate = date ? new Date(date) : new Date();
    dueDate.setDate(dueDate.getDate() + 7); 

    const invoice = await generateInvoice({
      client,
      clientServices: dueServices, // Only pass due services
      dueDate
    });

    // DO NOT Update nextBillingDate here. 
    // It will be updated when the invoice is PAID in /api/payments/verify.

    return NextResponse.json(invoice, { status: 201 });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || 'Failed to generate invoice' }, { status: 500 });
  }
}
