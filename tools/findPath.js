const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// Try to load firebaseConfig
let config;
try {
    const configPath = path.resolve(__dirname, '../src/firebaseConfig.js');
    const fileContent = fs.readFileSync(configPath, 'utf8');
    const match = fileContent.match(/const\s+firebaseConfig\s*=\s*({[\s\S]*?});/);
    if (match) {
        config = JSON.parse(match[1].replace(/'/g, '"').replace(/(\w+):/g, '"$1":').replace(/,(\s*})/g, '$1'));
    }
} catch (e) { }

if (!config || !config.projectId) {
    process.exit(1);
}

admin.initializeApp({ projectId: config.projectId });
const db = admin.firestore();

async function run() {
    console.log('Searching for subject HUT300...');

    // Use collectionGroup to find any doc named HUT300
    // Note: Docs are named after the subject code in some structures
    const snapshot = await db.collectionGroup('sem_6').get();
    console.log('Found', snapshot.size, 'docs in collections named sem_6');

    snapshot.forEach(doc => {
        if (doc.id === 'HUT300' || doc.data().code === 'HUT300') {
            console.log('MATCH FOUND!');
            console.log('Path:', doc.ref.path);
            console.log('Data:', doc.data());
        }
    });

    // Also check top level collections
    const colls = await db.listCollections();
    console.log('Root collections:', colls.map(c => c.id));
}

run().catch(console.error);
