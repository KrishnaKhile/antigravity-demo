const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config({ path: '.env.local' });

const SECRET = process.env.APP_SECRET || 'changeme_for_iframe_signing';
const CLIENT_ID = '6974eee2b418184b57a47cec'; // From previous seed output (replace if needed, but mongo IDs are not deterministic in mocked script, though here we didn't specify _id in seed so it was auto-gen. Wait, I should fetch it)

// Actually, let's fetch the client ID via mongoose to be sure
const mongoose = require('mongoose');

async function genToken() {
    await mongoose.connect(process.env.MONGODB_URI);

    // Look for the fresh seeded client
    const ClientSchema = new mongoose.Schema({ email: String });
    const Client = mongoose.models.Client || mongoose.model('Client', ClientSchema);

    const client = await Client.findOne({ email: 'client@transpro.in' });
    if (!client) {
        // Fallback or error
        console.error('Client not found. Run seed-fresh.js first.');
        process.exit(1);
    }

    const token = jwt.sign({ clientId: client._id.toString() }, SECRET, { expiresIn: '24h' });

    console.log('---------------------------------------------------');
    console.log('DEMO ACCESS LINK (Valid for 24h):');
    console.log(`http://localhost:3000/iframe/client/${token}`);
    console.log('---------------------------------------------------');
    process.exit(0);
}

genToken();
