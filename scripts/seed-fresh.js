const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI;

// Schemas (Reuse for script)
const ClientSchema = new mongoose.Schema({}, { strict: false });
const ServiceSchema = new mongoose.Schema({}, { strict: false });
const ClientServiceSchema = new mongoose.Schema({}, { strict: false });
const InvoiceSchema = new mongoose.Schema({}, { strict: false });
const TransactionSchema = new mongoose.Schema({}, { strict: false });

const Client = mongoose.models.Client || mongoose.model('Client', ClientSchema);
const Service = mongoose.models.Service || mongoose.model('Service', ServiceSchema);
const ClientService = mongoose.models.ClientService || mongoose.model('ClientService', ClientServiceSchema);
const Invoice = mongoose.models.Invoice || mongoose.model('Invoice', InvoiceSchema);
const Transaction = mongoose.models.Transaction || mongoose.model('Transaction', TransactionSchema);

async function seed() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to DB');

        // 1. CLEAR ALL DATA
        console.log('Clearing Database...');
        await Client.deleteMany({});
        await Service.deleteMany({});
        await ClientService.deleteMany({});
        await Invoice.deleteMany({});
        await Transaction.deleteMany({});
        console.log('Database Cleared.');

        // 2. Create Service
        const service1 = await Service.create({ name: 'Web Hosting (Corporate)', defaultPrice: 4999, isActive: true });
        const service2 = await Service.create({ name: 'AMC Maintenance', defaultPrice: 15000, isActive: true });
        console.log('Services Created');

        // 3. Create Client
        const client = await Client.create({
            name: 'TransPro Tech Clients',
            email: 'client@transpro.in',
            phone: '9890989098',
            allowedDomainURL: 'http://localhost:3000',
            gstEnabled: true,
            gstRate: 18,
            isActive: true
        });
        console.log('Client Created');

        // 4. Assign Service (Due: TODAY)
        await ClientService.create({
            client: client._id, service: service1._id,
            customPrice: 4999, billingCycle: 'MONTHLY', isActive: true,
            nextBillingDate: new Date() // DUE NOW
        });
        await ClientService.create({
            client: client._id, service: service2._id,
            customPrice: 15000, billingCycle: 'YEARLY', isActive: true,
            nextBillingDate: new Date() // DUE NOW
        });
        console.log('Services Assigned');

        // 5. Generate Invoice logic will normally be triggered by API
        // But let's create one verified Pending invoice for testing PDF.
        const base = 4999;
        const gst = Math.round(base * 0.18 * 100) / 100;
        const total = base + gst;

        await Invoice.create({
            invoiceNumber: `INV-${new Date().getFullYear()}-0001`,
            client: client._id,
            items: [{
                serviceName: 'Web Hosting (Corporate)',
                baseAmount: base,
                gstAmount: gst,
                totalAmount: total
            }],
            totalBaseAmount: base,
            totalGstAmount: gst,
            totalAmount: total,
            status: 'PENDING',
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            createdAt: new Date()
        });

        console.log('Seed Complete!');
        process.exit(0);

    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}

seed();
