import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc } from 'firebase/firestore';
import firebaseConfig from '../src/firebaseConfig.js';
import fs from 'fs';

async function check() {
    let output = '--- STARTING WEB SDK DIAGNOSTIC ---\n';
    const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    const db = getFirestore(app);

    try {
        const collegesSnap = await getDocs(collection(db, 'colleges'));
        let idukkiId = null;
        collegesSnap.forEach(d => {
            const name = (d.data().name || d.data().collegeName || '').trim().toUpperCase();
            if (name.includes('IDUKKI')) {
                idukkiId = d.id;
                output += `Found Idukki College: [${d.id}] ${name}\n`;
            }
        });

        if (idukkiId) {
            const deptsSnap = await getDocs(collection(db, 'colleges', idukkiId, 'departments'));
            output += `\nDepartments for Idukki College (${idukkiId}):\n`;
            deptsSnap.forEach(d => {
                output += `- ID: [${d.id}], Name: ${d.data().name || d.data().departmentName}\n`;
            });

            if (!deptsSnap.empty) {
                const schemeId = '2019';
                output += `\n--- Checking Subjects for Scheme ${schemeId} ---\n`;
                for (const d of deptsSnap.docs) {
                    const deptId = d.id;
                    const testPath = `subjects/${schemeId}/${deptId}/year_3/sem_6`;
                    const subSnap = await getDocs(collection(db, testPath));
                    output += `Path: ${testPath} -> Found: ${subSnap.size} subjects\n`;
                    if (subSnap.size > 0) {
                        subSnap.forEach(s => {
                            output += `   - [${s.id}] ${s.data().fullName}\n`;
                        });
                    }
                }
            }
        }
    } catch (error) {
        output += `Diagnostic failed: ${error.stack}\n`;
    }

    fs.writeFileSync('diag_output.txt', output);
    console.log('Diagnostic finished. Check diag_output.txt');
}

check();
