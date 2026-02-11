import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IInvoiceItem {
  relatedClientService?: string; // ID
  serviceName: string;
  baseAmount: number;
  gstAmount: number; // Calculated based on client's GST rate
  totalAmount: number;
}

export interface IInvoice extends Document {
  invoiceNumber: string;
  client: mongoose.Types.ObjectId;
  
  items: IInvoiceItem[];
  
  totalBaseAmount: number;
  totalGstAmount: number;
  totalAmount: number;
  
  status: 'PENDING' | 'PAID' | 'OVERDUE' | 'CANCELLED';
  dueDate: Date;
  
  // Payment Details
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paymentDate?: Date;
  paymentMode?: 'RAZORPAY' | 'DIRECT';
  
  pdfUrl?: string; // S3 or local path
  
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceSchema: Schema = new Schema({
  invoiceNumber: { type: String, required: true, unique: true },
  client: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
  
  items: [{
    relatedClientService: { type: Schema.Types.ObjectId, ref: 'ClientService' }, // Link to service to update later
    serviceName: String,
    baseAmount: Number,
    gstAmount: Number,
    totalAmount: Number
  }],
  
  totalBaseAmount: { type: Number, required: true },
  totalGstAmount: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  
  status: { type: String, enum: ['PENDING', 'PAID', 'OVERDUE', 'CANCELLED'], default: 'PENDING' },
  dueDate: { type: Date, required: true },
  
  razorpayOrderId: { type: String },
  razorpayPaymentId: { type: String },
  paymentDate: { type: Date },
  paymentMode: { type: String, enum: ['RAZORPAY', 'DIRECT'] },
  
  pdfUrl: { type: String },
}, { timestamps: true });

const Invoice: Model<IInvoice> = mongoose.models.Invoice || mongoose.model<IInvoice>('Invoice', InvoiceSchema);

export default Invoice;
