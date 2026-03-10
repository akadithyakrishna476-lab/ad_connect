const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// Try to load firebaseConfig
let config;
try {
    const configPath = path.resolve(__dirname, '../src/firebaseConfig.js');
    const fileContent = fs.readFileSync(configPath, 'utf8');
    // Simple extraction of config object
    const match = fileContent.match(/const\s+firebaseConfig\s*=\s*({[\s\S]*?});/);
    if (match) {
        config = JSON.parse(match[1].replace(/'/g, '"').replace(/(\w+):/g, '"$1":').replace(/,(\s*})/g, '$1'));
    }
} catch (e) {
    console.error('Could not load config:', e.message);
}

if (!config || !config.projectId) {
    console.error('Invalid or missing config');
    process.exit(1);
}

admin.initializeApp({
    projectId: config.projectId
});

const db = admin.firestore();

async function run() {
    console.log('Project ID:', config.projectId);

    const collections = await db.listCollections();
    console.log('Collections:', collections.map(c => c.id).join(', '));

    for (const coll of collections) {
        const snap = await coll.limit(5).get();
        console.log(`\n--- Collection: ${coll.id} (Total docs: ${snap.size}+) ---`);
        snap.forEach(doc => {
            console.log(`Document: ${doc.id}`);
            // console.log('Data:', doc.data());
        });
    }
}

run().catch(console.error);
