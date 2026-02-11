import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Invoice from '@/models/Invoice';
import Transaction from '@/models/Transaction';
import { verifySignature } from '@/lib/razorpay';

export async function POST(req: Request) {
  await dbConnect();
  try {
    const { 
      razorpay_order_id, 
      razorpay_payment_id, 
      razorpay_signature,
      invoiceIds // Pass this for faster lookup or derive from order_id search if needed
    } = await req.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: 'Missing payment details' }, { status: 400 });
    }

    // 1. Verify Signature locally
    const isValid = verifySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
    }

    // 2. Find Invoices associated with this Order
    // (We stored orderId in invoices during create-order)
    const invoices = await Invoice.find({ razorpayOrderId: razorpay_order_id });
    
    if (invoices.length === 0) {
       // Could happen if DB write failed earlier or wrong order ID.
       return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // 3. Update Status and Ledger
    // Similar logic to webhook, but triggered from frontend success
    let updatedCount = 0;

    for (const inv of invoices) {
        if (inv.status !== 'PAID') {
            inv.status = 'PAID';
            inv.paymentDate = new Date();
            inv.razorpayPaymentId = razorpay_payment_id;
            inv.paymentMode = 'RAZORPAY';
            await inv.save();
            updatedCount++;

            // --- AUTO RENEW SERVICES ---
            for (const item of inv.items) {
                if (item.relatedClientService) {
                    const cs = await import('@/models/ClientService').then(m => m.default.findById(item.relatedClientService));
                    if (cs) {
                        let nextDate = new Date(); // Ideally calculate from old due date, but today is safer for 'Renewal'
                        
                        if (cs.billingCycle === 'YEARLY') {
                            nextDate.setFullYear(nextDate.getFullYear() + 1);
                        } else if (cs.billingCycle === 'MONTHLY') {
                            nextDate.setMonth(nextDate.getMonth() + 1);
                        } else {
                             // One time
                             nextDate.setFullYear(nextDate.getFullYear() + 100);
                        }

                        // Update
                        cs.nextBillingDate = nextDate;
                        // Reactivate just in case it was inactive
                        if (!cs.isActive) cs.isActive = true;
                        
                        await cs.save();
                    }
                }
            }

             // Create Transaction
            await Transaction.create({
                description: `Payment Verified (Razorpay: ${razorpay_payment_id})`,
                type: 'CREDIT',
                category: 'CLIENT_RECEIVABLE',
                amount: inv.totalAmount, 
                invoice: inv._id,
                client: inv.client,
                reference: razorpay_payment_id
            });
        }
    }

    return NextResponse.json({ 
        success: true, 
        message: `Payment verified. ${updatedCount} invoices marked as PAID.` 
    });

  } catch (error: any) {
    console.error('Verification Error:', error);
    return NextResponse.json({ error: error.message || 'Verification failed' }, { status: 500 });
  }
}
