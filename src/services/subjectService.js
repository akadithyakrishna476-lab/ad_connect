import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
  serverTimestamp,
  onSnapshot,
  query,
  limit,
  where
} from 'firebase/firestore';
import { firestore as db } from '../firebaseApp';
import { getActiveColleges, getActiveDepartmentsByCollege } from './collegeService';

// Scheme Operations
export const addScheme = async (schemeId) => {
  const schemeRef = doc(db, 'schemes', schemeId);
  await setDoc(schemeRef, {
    createdAt: serverTimestamp()
  });
};

export const getSchemes = async () => {
  try {
    const combinedIds = new Set();

    // Strategy 1: Schemes collection
    try {
      const snap = await getDocs(collection(db, 'schemes'));
      snap.forEach(d => combinedIds.add(d.id));
    } catch (e) { console.warn('[subjectService] schemes check failed:', e); }

    // Strategy 2: Subjects collection (root-level docs)
    try {
      const snap = await getDocs(collection(db, 'subjects'));
      snap.forEach(d => combinedIds.add(d.id));
    } catch (e) { console.warn('[subjectService] subjects check failed:', e); }

    // Strategy 3: Deep Discovery (Self-Healing)
    try {
      const discoveryQueries = ['sem_1', 'sem_6'].map(name =>
        getDocs(query(collectionGroup(db, name), limit(10)))
      );
      const snapshots = await Promise.all(discoveryQueries);
      snapshots.forEach(snap => {
        snap.forEach(d => {
          const parts = d.ref.path.split('/');
          if (parts[0] === 'subjects' && parts[1]) combinedIds.add(parts[1]);
        });
      });
    } catch (e) { console.warn('[subjectService] Deep discovery failed:', e); }

    // Strategy 4: Safety Net Defaults
    if (combinedIds.size === 0) {
      ['2019', '2024'].forEach(id => combinedIds.add(id));
    }

    return Array.from(combinedIds)
      .filter(id => /^\d{4}$/.test(id))
      .sort((a, b) => a.localeCompare(b));
  } catch (error) {
    console.error('[subjectService] Critical error in getSchemes:', error);
    return ['2019', '2024'];
  }
};

export const deleteScheme = async (id) => {
  await deleteDoc(doc(db, 'schemes', id));
};

// Department Operations
// Real-time listener for departments
export const subscribeToDepartments = (onUpdate) => {
  // We first need the college ID. Since getActiveColleges is async, 
  // we do a quick fetch then set up the listener.
  let unsubscribeDepartments = null;

  const setup = async () => {
    try {
      const colleges = await getActiveColleges();
      const targetCollege = colleges.find(c => {
        const name = (c.name || c.collegeName || '').trim().toUpperCase();
        const code = (c.collegeId || '').trim().toUpperCase();
        const target = "GOVERNMENT ENGINEERING COLLEGE IDUKKI";
        return name === target || code === target;
      });

      if (!targetCollege) {
        console.warn('[subjectService] Target college IDUKKI not found in active colleges');
        onUpdate([]);
        return;
      }

      const deptQuery = query(
        collection(db, 'colleges', targetCollege.id, 'departments'),
        where('isActive', '==', true)
      );

      unsubscribeDepartments = onSnapshot(deptQuery, (snapshot) => {
        const depts = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            name: data.name || data.departmentName || doc.id
          };
        }).sort((a, b) => a.name.localeCompare(b.name));
        onUpdate(depts);
      });
    } catch (error) {
      console.error('[subjectService] Listener setup error:', error);
      onUpdate([]);
    }
  };

  setup();

  // Return a cleanup function
  return () => {
    if (unsubscribeDepartments) unsubscribeDepartments();
  };
};

export const getDepartments = async () => {
  try {
    const colleges = await getActiveColleges();
    const targetCollege = colleges.find(c =>
      (c.name || '').toUpperCase() === "GOVERNMENT ENGINEERING COLLEGE IDUKKI" ||
      (c.collegeId || '').toUpperCase() === "GOVERNMENT ENGINEERING COLLEGE IDUKKI"
    );

    if (!targetCollege) {
      console.warn('[subjectService] Target college not found');
      return [];
    }

    return await getActiveDepartmentsByCollege(targetCollege.id);
  } catch (error) {
    console.error('[subjectService] Error fetching departments:', error);
    return [];
  }
};

// Subject Operations
// NEW Path: subjects/{schemeId}/{deptId}/year_{year}/sem_{semester}/{subjectCode}

export const addSubject = async (data) => {
  const { schemeId, departmentId, year, semester, code, fullName, shortName } = data;

  // IMPORTANT: Ensure the scheme exists in the master list so it shows in dropdowns
  // This prevents data from becoming 'invisible' if the scheme doc is accidentally deleted.
  try {
    await addScheme(schemeId);
  } catch (e) {
    console.warn('[subjectService] Non-critical error ensuring scheme exists:', e);
  }

  const subjectPath = `subjects/${schemeId}/${departmentId}/year_${year}/sem_${semester}/${code}`;
  const subjectRef = doc(db, subjectPath);

  await setDoc(subjectRef, {
    fullName,
    shortName,
    code,
    departmentId,
    schemeId,
    year: parseInt(year),
    semester: parseInt(semester),
    createdAt: serverTimestamp()
  });
};

export const getSubjects = async (schemeId, departmentId, year, semester) => {
  if (!schemeId || !departmentId || !year || !semester) return [];

  // Robust string conversion to prevent mismatches
  const sId = String(schemeId).trim();
  const dId = String(departmentId).trim();
  const yId = String(year).trim();
  const semId = String(semester).trim();

  const subjectsPath = `subjects/${sId}/${dId}/year_${yId}/sem_${semId}`;
  const subjectsRef = collection(db, subjectsPath);
  const querySnapshot = await getDocs(subjectsRef);

  return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const deleteSubject = async (schemeId, departmentId, year, semester, subjectCode) => {
  const subjectPath = `subjects/${schemeId}/${departmentId}/year_${year}/sem_${semester}/${subjectCode}`;
  const subjectRef = doc(db, subjectPath);
  await deleteDoc(subjectRef);
};

// Legacy compatibility (wrapper for new flow mapping)
export const addSubjectBulk = async (data) => {
  await addSubject(data);
  return 1;
};

export const getYears = async () => ['1', '2', '3', '4'];
export const getSemesters = async (year) => {
  const yr = parseInt(year);
  const mapping = { 1: ['1', '2'], 2: ['3', '4'], 3: ['5', '6'], 4: ['7', '8'] };
  return mapping[yr] || [];
};
