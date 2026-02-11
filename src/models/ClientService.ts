import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IClientService extends Document {
  client: mongoose.Types.ObjectId;
  service: mongoose.Types.ObjectId;
  
  customPrice: number; // Client-specific price
  billingCycle: 'MONTHLY' | 'YEARLY' | 'ONE_TIME';
  
  startDate: Date;            // When the service contract starts
  endDate?: Date;             // Optional: when the contract ends
  nextBillingDate?: Date;     // When the next invoice should be generated
  
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ClientServiceSchema: Schema = new Schema({
  client: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
  service: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
  
  customPrice: { type: Number, required: true },
  billingCycle: { type: String, enum: ['MONTHLY', 'YEARLY', 'ONE_TIME'], default: 'MONTHLY' },
  
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date }, // Optional
  nextBillingDate: { type: Date },
  
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// Prevent duplicate assignment of same service to same client? 
// Maybe allowed, but typically one active assignment per service.
ClientServiceSchema.index({ client: 1, service: 1 }, { unique: true });

const ClientService: Model<IClientService> = mongoose.models.ClientService || mongoose.model<IClientService>('ClientService', ClientServiceSchema);

export default ClientService;
