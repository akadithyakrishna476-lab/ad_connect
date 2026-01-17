import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  collection as collectionRef,
  getDocs,
  doc,
  updateDoc,
  serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from '../src/firebaseConfig.js';

async function main() {
  const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
  const db = getFirestore(app);
  console.log('[migrateColleges] app:', app.name || '(default)');

  try {
    const collegesSnap = await getDocs(collection(db, 'colleges'));
    console.log('[migrateColleges] colleges found:', collegesSnap.size);

    for (const c of collegesSnap.docs) {
      const data = c.data();
      const updates = {};

      // migrate college name
      if (!('name' in data) || !data.name) {
        if (data.collegeName) updates.name = data.collegeName;
      }

      // ensure createdAt exists
      if (!('createdAt' in data) || !data.createdAt) {
        updates.createdAt = serverTimestamp();
      }

      if (Object.keys(updates).length) {
        const ref = doc(db, 'colleges', c.id);
        await updateDoc(ref, updates);
        console.log(`[migrateColleges] updated college ${c.id} ->`, updates);
      } else {
        console.log(`[migrateColleges] no changes for college ${c.id}`);
      }

      // migrate departments under this college
      try {
        const deptsSnap = await getDocs(collectionRef(doc(db, 'colleges', c.id), 'departments'));
        for (const d of deptsSnap.docs) {
          const ddata = d.data();
          const dupdates = {};
          if (!('name' in ddata) || !ddata.name) {
            if (ddata.departmentName) dupdates.name = ddata.departmentName;
          }
          if (Object.keys(dupdates).length) {
            await updateDoc(d.ref, dupdates);
            console.log(`[migrateColleges] updated dept ${d.id} in college ${c.id} ->`, dupdates);
          }
        }
      } catch (err) {
        console.warn('[migrateColleges] warning, could not migrate departments for', c.id, err.message || err);
      }
    }

    console.log('[migrateColleges] migration complete');
  } catch (err) {
    console.error('[migrateColleges] error:', err);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
