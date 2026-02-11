import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ITransaction extends Document {
  date: Date;
  description: string;
  
  type: 'DEBIT' | 'CREDIT';
  category: 'CLIENT_RECEIVABLE' | 'SERVICE_INCOME' | 'GST_PAYABLE' | 'BANK' | 'RAZORPAY_FEE' | 'CASH';
  
  amount: number;
  
  invoice?: mongoose.Types.ObjectId;
  client?: mongoose.Types.ObjectId;
  reference?: string; // Payment ID or other ref
  
  createdAt: Date;
}

const TransactionSchema: Schema = new Schema({
  date: { type: Date, default: Date.now },
  description: { type: String, required: true },
  
  type: { type: String, enum: ['DEBIT', 'CREDIT'], required: true },
  category: { 
    type: String, 
    enum: ['CLIENT_RECEIVABLE', 'SERVICE_INCOME', 'GST_PAYABLE', 'BANK', 'RAZORPAY_FEE', 'CASH'],
    required: true 
  },
  
  amount: { type: Number, required: true },
  
  invoice: { type: Schema.Types.ObjectId, ref: 'Invoice' },
  client: { type: Schema.Types.ObjectId, ref: 'Client' },
  reference: { type: String },
}, { timestamps: true });

const Transaction: Model<ITransaction> = mongoose.models.Transaction || mongoose.model<ITransaction>('Transaction', TransactionSchema);

export default Transaction;
