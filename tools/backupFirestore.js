import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc } from 'firebase/firestore';
import fs from 'fs';
import path from 'path';
import firebaseConfig from '../src/firebaseConfig.js';

async function main() {
  const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  const db = getFirestore(app);
  console.log('[backupFirestore] app:', app.name || '(default)');

  const outDir = path.resolve(process.cwd(), 'tools', 'backups');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outFile = path.join(outDir, `colleges-backup-${timestamp}.json`);

  try {
    const collegesSnap = await getDocs(collection(db, 'colleges'));
    const result = [];

    for (const c of collegesSnap.docs) {
      const cdata = c.data();
      const college = { id: c.id, ...cdata };

      // fetch departments subcollection
      try {
        const deptsSnap = await getDocs(collection(doc(db, 'colleges', c.id), 'departments'));
        college.departments = deptsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } catch (err) {
        console.warn('[backupFirestore] could not read departments for', c.id, err.message || err);
        college.departments = [];
      }

      result.push(college);
    }

    fs.writeFileSync(outFile, JSON.stringify({ exportedAt: new Date().toISOString(), data: result }, null, 2), 'utf8');
    console.log('[backupFirestore] backup written to', outFile);
  } catch (err) {
    console.error('[backupFirestore] error:', err);
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
