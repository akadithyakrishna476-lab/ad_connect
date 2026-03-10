const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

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
    console.log('--- Deep Discovery: subjects/2019 Path ---');
    const subjectsDoc = db.collection('subjects').doc('2019');

    const subcollections = await subjectsDoc.listCollections();
    console.log('Found subcollections (Department IDs):');
    for (const coll of subcollections) {
        console.log(`- ${coll.id}`);

        // Check one year_3/sem_6 path
        const sem6Path = `${coll.id}/year_3/sem_6`;
        const docs = await coll.doc('year_3').collection('sem_6').get();
        console.log(`  Checking ${sem6Path}: ${docs.size} subjects found`);
        if (docs.size > 0) {
            docs.forEach(d => console.log(`    - [${d.id}] ${d.data().fullName}`));
        }
    }

    console.log('\n--- Checking College Department IDs ---');
    const colleges = await db.collection('colleges').get();
    for (const col of colleges.docs) {
        const data = col.data();
        if ((data.name || '').toUpperCase().includes('IDUKKI')) {
            console.log(`College: ${data.name} (${col.id})`);
            const depts = await col.ref.collection('departments').get();
            depts.forEach(d => console.log(`  Dept ID: ${d.id}, Name: ${d.data().name || d.data().departmentName}`));
        }
    }
}

run().catch(console.error);
