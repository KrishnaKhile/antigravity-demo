const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
    console.error('Please define the MONGODB_URI environment variable');
    process.exit(1);
}

const clientServiceSchema = new mongoose.Schema({
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    customPrice: Number,
    billingCycle: String,
    startDate: Date,
    nextBillingDate: Date,
    isActive: Boolean,
});

const clientSchema = new mongoose.Schema({
    name: String,
    email: String
});

const ClientService = mongoose.models.ClientService || mongoose.model('ClientService', clientServiceSchema);
const Client = mongoose.models.Client || mongoose.model('Client', clientSchema);

async function checkServices() {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to DB');

    const clients = await Client.find({});
    console.log(`Found ${clients.length} clients.`);

    for (const client of clients) {
        console.log(`\nChecking Client: ${client.name} (${client._id})`);
        const services = await ClientService.find({ client: client._id });
        if (services.length === 0) {
            console.log('  No services assigned.');
        }
        for (const s of services) {
            console.log(`  - Service ID: ${s.service}`);
            console.log(`    NextBillingDate: ${s.nextBillingDate}`);
            console.log(`    IsActive: ${s.isActive}`);

            const now = new Date();
            const upcoming = new Date();
            upcoming.setDate(upcoming.getDate() + 30);

            let isDue = false;
            if (!s.nextBillingDate || s.nextBillingDate <= upcoming) isDue = true;
            console.log(`    -> Should show in Iframe? ${isDue ? 'YES' : 'NO'}`);
        }
    }

    await mongoose.disconnect();
}

checkServices();
