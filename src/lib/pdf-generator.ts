import PDFDocument from 'pdfkit';
import path from 'path';
import { IInvoice } from '@/models/Invoice';
import { IClient } from '@/models/Client';

export async function generateInvoicePDF(invoice: any, client: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    // Path to font - use process.cwd() to ensure it works in Next.js serverless/node
    const fontRegular = path.join(process.cwd(), 'public', 'fonts', 'Roboto-Regular.ttf');
    const fontBold = path.join(process.cwd(), 'public', 'fonts', 'Roboto-Bold.ttf');

    const doc = new PDFDocument({ 
        margin: 50, 
        size: 'A4',
        font: fontRegular // Default font
    });
    
    // Register Bold Variant
    try {
        doc.registerFont('Roboto-Bold', fontBold);
    } catch (e) {
        console.warn("Could not register bold font", e);
    }
    
    const chunks: Buffer[] = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    // --- HEADER ---
    // Company Logo / Name
    doc.fillColor('#2563EB') // Blue
       .fontSize(24)
       .font('Roboto-Bold') // Use registered name
       .text('TransPro', 50, 50)
       .fontSize(16)
       .font(fontRegular) // Switch back
       .text('Software Solution', 50, 75);

    // Invoice Label
    doc.fillColor('#94A3B8') // Slate 400
       .fontSize(30)
       .text('INVOICE', 400, 50, { align: 'right' });

    doc.fontSize(10)
       .text(`#${invoice.invoiceNumber}`, 400, 85, { align: 'right' });

    // Company Contact
    doc.fillColor('#334155') // Slate 700
       .fontSize(9)
       .text('Pune, Maharashtra, India', 50, 100)
       .text('Email: info@transpro.in', 50, 115)
       .text('Phone: +91 98765 43210', 50, 130);
       
    // Divider
    doc.moveTo(50, 150).lineTo(550, 150).strokeColor('#E2E8F0').stroke();

    // --- DETAILS ---
    let y = 170;
    
    // Bill To Column
    doc.fillColor('#64748B').fontSize(10).text('BILL TO', 50, y);
    doc.fillColor('#0F172A').fontSize(12).font('Roboto-Bold').text(client.name, 50, y + 15);
    doc.font(fontRegular).fontSize(10).fillColor('#334155');
    doc.text(client.email, 50, y + 30);
    doc.text(client.phone, 50, y + 45);
    if (client.gstEnabled && client.gstNumber) {
        doc.text(`GSTIN: ${client.gstNumber}`, 50, y + 60);
    }

    // Invoice Metrics Column
    doc.fillColor('#64748B').fontSize(10).text('STATUS', 300, y);
    doc.fillColor(invoice.status === 'PAID' ? '#16A34A' : '#DC2626')
       .fontSize(12).font('Roboto-Bold').text(invoice.status, 300, y + 15);

    doc.fillColor('#64748B').fontSize(10).font(fontRegular).text('DATE', 400, y);
    doc.fillColor('#0F172A').fontSize(12).text(new Date(invoice.createdAt).toLocaleDateString(), 400, y + 15);

    doc.fillColor('#64748B').fontSize(10).text('DUE DATE', 500, y);
    doc.fillColor('#0F172A').fontSize(12).text(new Date(invoice.dueDate).toLocaleDateString(), 500, y + 15);


    // --- TABLE ---
    y = 260;
    
    // Header Row
    doc.rect(50, y, 500, 25).fill('#F1F5F9');
    doc.fillColor('#475569').fontSize(9).font('Roboto-Bold');
    doc.text('DESCRIPTION', 60, y + 8);
    doc.text('BASE AMT', 300, y + 8, { width: 60, align: 'right' });
    doc.text('GST', 380, y + 8, { width: 60, align: 'right' });
    doc.text('TOTAL', 460, y + 8, { width: 80, align: 'right' });

    // Items
    y += 35;
    doc.font(fontRegular).fontSize(10).fillColor('#1E293B');

    invoice.items.forEach((item: any) => {
        doc.text(item.serviceName, 60, y);
        doc.text(item.baseAmount.toFixed(2), 300, y, { width: 60, align: 'right' });
        doc.text(item.gstAmount.toFixed(2), 380, y, { width: 60, align: 'right' }); 
        doc.font('Roboto-Bold').text(item.totalAmount.toFixed(2), 460, y, { width: 80, align: 'right' });
        doc.font(fontRegular); // Reset
        y += 25;
    });

    // Divider
    doc.moveTo(50, y).lineTo(550, y).strokeColor('#E2E8F0').stroke();

    // --- TOTALS ---
    y += 20;
    const rightColX = 350;
    const valColX = 460;
    
    doc.fontSize(10).fillColor('#64748B').text('Subtotal:', rightColX, y, { align: 'right', width: 100 });
    doc.fillColor('#0F172A').text(invoice.totalBaseAmount.toFixed(2), valColX, y, { align: 'right', width: 80 });
    
    y += 15;
    doc.fillColor('#64748B').text('GST Total:', rightColX, y, { align: 'right', width: 100 });
    doc.fillColor('#0F172A').text(invoice.totalGstAmount.toFixed(2), valColX, y, { align: 'right', width: 80 });

    y += 20;
    doc.rect(rightColX, y - 5, 200, 30).fill('#EFF6FF'); // Light Blue bg
    doc.fillColor('#1D4ED8').fontSize(12).font('Roboto-Bold')
       .text('Total Due:', rightColX + 10, y + 5);
    doc.text(`Rs. ${invoice.totalAmount.toLocaleString()}`, valColX, y + 5, { align: 'right', width: 80 });

    // Footer
    doc.fontSize(8).fillColor('#94A3B8')
       .text('Thank you for your business!', 50, 750, { align: 'center' });

    doc.end();
  });
}
