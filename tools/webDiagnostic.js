import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc } from 'firebase/firestore';
import firebaseConfig from '../src/firebaseConfig.js';

async function check() {
    console.log('--- STARTING WEB SDK DIAGNOSTIC ---');
    const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    const db = getFirestore(app);

    try {
        // 1. Get Colleges
        const collegesSnap = await getDocs(collection(db, 'colleges'));
        let idukkiId = null;
        collegesSnap.forEach(d => {
            const name = (d.data().name || d.data().collegeName || '').trim().toUpperCase();
            if (name.includes('IDUKKI')) {
                idukkiId = d.id;
                console.log(`Found Idukki College: [${d.id}] ${name}`);
            }
        });

        if (idukkiId) {
            // 2. Get Departments for Idukki
            const deptsSnap = await getDocs(collection(db, 'colleges', idukkiId, 'departments'));
            console.log(`\nDepartments for Idukki College (${idukkiId}):`);
            deptsSnap.forEach(d => {
                console.log(`- ID: [${d.id}], Name: ${d.data().name || d.data().departmentName}`);
            });

            // 3. Check Subjects Hierarchy for the first found department
            if (!deptsSnap.empty) {
                const schemeId = '2019';
                console.log(`\n--- Checking Subjects for Scheme ${schemeId} ---`);

                // We'll iterate through all depts to see if any have data in the subjects root
                for (const d of deptsSnap.docs) {
                    const deptId = d.id;
                    // Screenshot showed sem_6 and year_3
                    const testPath = `subjects/${schemeId}/${deptId}/year_3/sem_6`;
                    const subSnap = await getDocs(collection(db, testPath));
                    console.log(`Path: ${testPath} -> Found: ${subSnap.size} subjects`);
                    if (subSnap.size > 0) {
                        subSnap.forEach(s => console.log(`   - [${s.id}] ${s.data().fullName}`));
                    }
                }
            }
        } else {
            console.log('Idukki College not found in the colleges collection.');
        }

    } catch (error) {
        console.error('Diagnostic failed:', error);
    }
}

check();
