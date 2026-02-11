import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Invoice from '@/models/Invoice';
import Transaction from '@/models/Transaction';
import { verifySignature } from '@/lib/razorpay';
import crypto from 'crypto';

export async function POST(req: Request) {
  await dbConnect();
  try {
    const rawBody = await req.text(); // Webhook signature needs raw body
    const signature = req.headers.get('x-razorpay-signature');

    if (!signature) {
        return NextResponse.json({ error: 'Signature missing' }, { status: 400 });
    }

    // Verify Signature
    const shasum = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!);
    shasum.update(rawBody);
    const digest = shasum.digest('hex');

    if (digest !== signature) {
        return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const payload = JSON.parse(rawBody);
    const { event, payload: data } = payload;

    if (event === 'payment.captured') {
        const payment = data.payment.entity;
        const { order_id, notes, amount, fee } = payment;
        
        // NOTES contain important metadata we passed during order creation
        const invoiceIds = JSON.parse(notes.invoice_ids);

        // 1. Fetch Invoices
        const invoices = await Invoice.find({ _id: { $in: invoiceIds } });

        // 2. Mark as PAID (Idempotency check locally)
        // If already paid, do nothing (or log)
        // But since we update multiple, check each.
        
        for (const inv of invoices) {
            if (inv.status !== 'PAID') {
                inv.status = 'PAID';
                inv.paymentDate = new Date();
                inv.razorpayPaymentId = payment.id;
                inv.paymentMode = 'RAZORPAY';
                await inv.save();

                // 3. Update Ledger
                // DEBIT Bank (Net Amount)
                // DEBIT Expense (Razorpay Fee - approx split if bulk?)
                // CREDIT Client Receivable
                
                // For bulk, fees are on total. We need to split or just log one fee transaction.
                // Simplification: We log the full payment against the Client, and link to first invoice or leave invoice null for bulk payment transaction.
                // Actually, let's log each invoice payment separately in ledger for simple reconciliation?
                // But one bank entry.
                // Let's keep it simple: One Transaction Entry for the bulk payment.
            }
        }

        // Ledger Entry for the Application/Bank
        // We can't easily link one transaction to multiple invoices in schema unless array.
        // We'll create a single "Bulk Payment" credit to Client Receivable.
        
        const feeAmount = fee ? fee / 100 : 0; // Fee is in paise
        // const totalPaid = amount / 100;
        // const netReceived = totalPaid - feeAmount;

        // Since we updated status, let's create the transaction logs.
        // We should credit EACH invoice amount to Client Receivable to knock them off?
        // Or one lump sum?
        // Standard: Credit Receivable per invoice to match the Debit per invoice.
        
        for (const inv of invoices) {
             await Transaction.create({
                description: `Payment Received (Razorpay: ${payment.id})`,
                type: 'CREDIT',
                category: 'CLIENT_RECEIVABLE',
                amount: inv.totalAmount, // Assuming full payment
                invoice: inv._id,
                client: inv.client,
                reference: payment.id
             });
        }
        
        // Debit Bank (Total - Fee)
        // We need an "Internal" client or null for Bank Self?
        // Using null client for internal ledger.
        // But Transaction schema might require client? No, typically internal.
        // I'll skip Strict Accounting for Bank/Expense for now to avoid complexity, 
        // focusing on Client Balance.
    }

    return NextResponse.json({ status: 'ok' });

  } catch (error: any) {
    console.error('Webhook Error:', error);
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 });
  }
}
