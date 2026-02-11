import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IClient extends Document {
  name: string;
  email: string;
  phone: string;
  address?: string;
  
  // Security
  allowedDomainURL: string; // The specific domain allowed to embed the iframe
  webhookAuthURL?: string;  // Optional external webhook for access validation
  
  // GST / Tax
  gstEnabled: boolean;
  gstNumber?: string;
  gstRate: number; // Default 18
  
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ClientSchema: Schema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  address: { type: String },
  
  allowedDomainURL: { type: String, required: true },
  webhookAuthURL: { type: String },
  
  gstEnabled: { type: Boolean, default: false },
  gstNumber: { type: String },
  gstRate: { type: Number, default: 18 },
  
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const Client: Model<IClient> = mongoose.models.Client || mongoose.model<IClient>('Client', ClientSchema);

export default Client;
