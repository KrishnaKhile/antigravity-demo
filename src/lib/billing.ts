import { IClient } from '@/models/Client';
import { IClientService } from '@/models/ClientService';
import Invoice, { IInvoice } from '@/models/Invoice';
import { calculateGst } from './gst';
import Transaction from '@/models/Transaction';
import dbConnect from './db';

interface GenerateInvoiceParams {
  client: IClient;
  clientServices: IClientService[];
  dueDate: Date;
}

export async function generateInvoice(params: GenerateInvoiceParams): Promise<IInvoice> {
  const { client, clientServices, dueDate } = params;
  await dbConnect();

  // 1. Generate Invoice Number (Simple Auto-increment or Format)
  // Format: INV-YYYYMM-{Count}
  const dateStr = new Date().toISOString().slice(0, 7).replace('-', '');
  const count = await Invoice.countDocuments({ 
    invoiceNumber: { $regex: `^INV-${dateStr}` } 
  });
  const invoiceNumber = `INV-${dateStr}-${(count + 1).toString().padStart(4, '0')}`;

  // 2. Calculate Items
  let totalBase = 0;
  let totalGst = 0;
  let total = 0;

  const items = clientServices.map(cs => {
    // Need to populate or fetch service name if not available, usually cs.service is ObjectId
    // Assuming populated or we fetch service details separately. 
    // For now assuming we passed fully populated objects or handled it.
    // Ideally clientServices should have the service details populated.
    // We'll trust the caller to pass populated objects or we fetch names here if needed.
    // Simplification: using 'Service Fee' if name missing or handling it upstream.
    const serviceName = (cs.service as any).name || 'Service Fee'; 
    const base = cs.customPrice;
    
    // Check client GST setting
    const rate = client.gstEnabled ? (client.gstRate || 18) : 0;
    const calc = calculateGst(base, rate);

    totalBase += calc.baseAmount;
    totalGst += calc.gstAmount;
    total += calc.totalAmount;

    return {
      relatedClientService: cs._id, // Store ID to update later
      serviceName,
      baseAmount: calc.baseAmount,
      gstAmount: calc.gstAmount,
      totalAmount: calc.totalAmount
    };
  });

  // 3. Create Invoice Record
  const invoice = await Invoice.create({
    invoiceNumber,
    client: client._id,
    items,
    totalBaseAmount: parseFloat(totalBase.toFixed(2)),
    totalGstAmount: parseFloat(totalGst.toFixed(2)),
    totalAmount: parseFloat(total.toFixed(2)),
    status: 'PENDING',
    dueDate,
  });

  // 4. Create Ledger Entries (Accrual Basis)
  // DEBIT: Client Receivable (Total)
  await Transaction.create({
    description: `Invoice Generated ${invoiceNumber}`,
    type: 'DEBIT',
    category: 'CLIENT_RECEIVABLE',
    amount: invoice.totalAmount,
    invoice: invoice._id,
    client: client._id
  });

  // CREDIT: Service Income (Base)
  await Transaction.create({
    description: `Service Revenue - ${invoiceNumber}`,
    type: 'CREDIT',
    category: 'SERVICE_INCOME',
    amount: invoice.totalBaseAmount,
    invoice: invoice._id,
    client: client._id
  });

  // CREDIT: GST Payable (GST) - Only if > 0
  if (invoice.totalGstAmount > 0) {
    await Transaction.create({
      description: `GST Liability - ${invoiceNumber}`,
      type: 'CREDIT',
      category: 'GST_PAYABLE',
      amount: invoice.totalGstAmount,
      invoice: invoice._id,
      client: client._id
    });
  }

  return invoice;
}
