const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
    console.error('No MONGODB_URI');
    process.exit(1);
}

// Schemas (Simplified for seeding)
const ClientSchema = new mongoose.Schema({
    name: String, email: String, phone: String, allowedDomainURL: String, gstEnabled: Boolean, gstRate: Number, isActive: Boolean
});
const ServiceSchema = new mongoose.Schema({
    name: String, defaultPrice: Number, isActive: Boolean
});
const ClientServiceSchema = new mongoose.Schema({
    client: mongoose.Types.ObjectId, service: mongoose.Types.ObjectId, customPrice: Number, billingCycle: String, isActive: Boolean
});
const InvoiceSchema = new mongoose.Schema({
    invoiceNumber: String, client: mongoose.Types.ObjectId,
    items: [{ serviceName: String, baseAmount: Number, gstAmount: Number, totalAmount: Number }],
    totalBaseAmount: Number, totalGstAmount: Number, totalAmount: Number,
    status: String, dueDate: Date, createdAt: Date
}, { timestamps: true });

const Client = mongoose.models.Client || mongoose.model('Client', ClientSchema);
const Service = mongoose.models.Service || mongoose.model('Service', ServiceSchema);
const ClientService = mongoose.models.ClientService || mongoose.model('ClientService', ClientServiceSchema);
const Invoice = mongoose.models.Invoice || mongoose.model('Invoice', InvoiceSchema);

async function seed() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to DB');

        // 1. Create Service
        const service = await Service.findOneAndUpdate(
            { name: 'Premium Hosting' },
            { name: 'Premium Hosting', defaultPrice: 2499, isActive: true },
            { upsert: true, new: true }
        );
        console.log('Service Created:', service.name);

        // 2. Create Client
        const client = await Client.findOneAndUpdate(
            { email: 'demo@client.com' },
            {
                name: 'Demo Client Ltd',
                email: 'demo@client.com',
                phone: '9876543210',
                allowedDomainURL: 'http://localhost:3000', // Allow localhost for demo
                gstEnabled: true,
                gstRate: 18,
                isActive: true
            },
            { upsert: true, new: true }
        );
        console.log('Client Created:', client.name);

        // 3. Assign Service
        await ClientService.findOneAndUpdate(
            { client: client._id, service: service._id },
            {
                client: client._id, service: service._id,
                customPrice: 2499, billingCycle: 'MONTHLY', isActive: true
            },
            { upsert: true }
        );
        console.log('Service Assigned');

        // 4. Create Invoice
        const invNum = `INV-DEMO-${Date.now().toString().slice(-4)}`;
        // GST Calc
        const base = 2499;
        const gst = Math.round(base * 0.18 * 100) / 100;
        const total = base + gst;

        const invoice = await Invoice.create({
            invoiceNumber: invNum,
            client: client._id,
            items: [{
                serviceName: 'Premium Hosting (Demo)',
                baseAmount: base,
                gstAmount: gst,
                totalAmount: total
            }],
            totalBaseAmount: base,
            totalGstAmount: gst,
            totalAmount: total,
            status: 'PENDING',
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // +7 days
            createdAt: new Date()
        });

        console.log('Invoice Created:', invoice.invoiceNumber);
        console.log('-----------------------------------');
        console.log('CLIENT ID:', client._id.toString());
        console.log('-----------------------------------');

        process.exit(0);

    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

seed();
