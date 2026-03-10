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
    console.log('--- Checking Colleges and Departments ---');
    const collegesSnap = await db.collection('colleges').get();

    let idukkiId = null;
    collegesSnap.forEach(doc => {
        const data = doc.data();
        const name = (data.name || data.collegeName || '').trim().toUpperCase();
        if (name === "GOVERNMENT ENGINEERING COLLEGE IDUKKI") {
            idukkiId = doc.id;
            console.log(`Found Idukki College: ${doc.id}`);
        }
    });

    if (idukkiId) {
        const deptsSnap = await db.collection('colleges').doc(idukkiId).collection('departments').get();
        console.log(`Departments found for Idukki (${idukkiId}):`);
        deptsSnap.forEach(doc => {
            console.log(`- [${doc.id}] ${doc.data().name || doc.data().departmentName}`);
        });
    } else {
        console.log('Idukki College not found.');
    }

    console.log('\n--- Checking Subjects Collection Roots ---');
    const subjectsSnap = await db.collection('subjects').doc('2019').listCollections();
    console.log(`Collections under subjects/2019: ${subjectsSnap.map(c => c.id).join(', ')}`);

    for (const coll of subjectsSnap) {
        const docs = await coll.limit(1).get();
        if (!docs.empty) {
            console.log(`Example doc under subjects/2019/${coll.id}: ${docs.docs[0].id}`);
        }
    }
}

run().catch(console.error);
