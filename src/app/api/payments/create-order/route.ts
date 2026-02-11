import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Invoice from '@/models/Invoice';
import { razorpay } from '@/lib/razorpay';
import { verifyIframeToken } from '@/lib/auth-token';

export async function POST(req: Request) {
  await dbConnect();
  try {
    const { invoiceIds, token } = await req.json();

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const decoded = verifyIframeToken(token);
    if (!decoded) return NextResponse.json({ error: 'Invalid Token' }, { status: 403 });

    if (!invoiceIds || !Array.isArray(invoiceIds) || invoiceIds.length === 0) {
      return NextResponse.json({ error: 'No invoices selected' }, { status: 400 });
    }

    // 1. Fetch Invoices and Validate
    const invoices = await Invoice.find({
      _id: { $in: invoiceIds },
      client: decoded.clientId, // Ensure belongs to client
    });

    if (invoices.length !== invoiceIds.length) {
      return NextResponse.json({ error: 'Invalid invoice selection' }, { status: 400 });
    }

    let totalAmount = 0;
    const invNumbers: string[] = [];

    for (const inv of invoices) {
      if (inv.status === 'PAID') {
        return NextResponse.json({ error: `Invoice ${inv.invoiceNumber} is already paid` }, { status: 400 });
      }
      totalAmount += inv.totalAmount;
      invNumbers.push(inv.invoiceNumber);
    }

    // 2. Razorpay Fee (2%)
    const feePercentage = 0.02; // 2%
    const feeAmount = Math.ceil(totalAmount * feePercentage * 100) / 100; // Round to 2 decimals
    const finalAmount = totalAmount + feeAmount;

    // Razorpay expects amount in paise (integers)
    const amountInPaise = Math.round(finalAmount * 100);

    // 3. Create Razorpay Order
    const options = {
      amount: amountInPaise,
      currency: "INR",
      receipt: `RCPT_${Date.now()}`,
      notes: {
        client_id: decoded.clientId,
        invoice_ids: JSON.stringify(invoiceIds),
        fee_amount: feeAmount
      }
    };

    const order = await razorpay.orders.create(options);

    // 4. Update Invoices with Order ID (Locking mechanism effectively)
    await Invoice.updateMany(
      { _id: { $in: invoiceIds } },
      { $set: { razorpayOrderId: order.id } }
    );

    return NextResponse.json({
      orderId: order.id,
      amount: amountInPaise,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID,
      prefill: {
          // fetch client details if needed, but usually frontend has them
      }
    });

  } catch (error: any) {
    console.error('Razorpay Error:', error);
    return NextResponse.json({ error: error.message || 'Payment initiation failed' }, { status: 500 });
  }
}
