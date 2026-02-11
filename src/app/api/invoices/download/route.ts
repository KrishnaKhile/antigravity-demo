import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Invoice from '@/models/Invoice';
import Client from '@/models/Client'; // Needed for population if not populated automatically
import { generateInvoicePDF } from '@/lib/pdf-generator';

export async function GET(req: Request) {
  // Using params might be hard in app router generic handler unless dynamic route.
  // We'll use searchParams. /api/invoices/download?id=...
  
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Invoice ID required' }, { status: 400 });
  }

  try {
    const invoice = await Invoice.findById(id).populate('client');
    if (!invoice) {
        return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const pdfBuffer = await generateInvoicePDF(invoice, invoice.client);

    return new NextResponse(pdfBuffer as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Invoice-${invoice.invoiceNumber}.pdf"`,
      },
    });

  } catch (error: any) {
    console.error('PDF Error Details:', error);
    return NextResponse.json({ error: 'Failed to generate PDF', details: error.message }, { status: 500 });
  }
}
