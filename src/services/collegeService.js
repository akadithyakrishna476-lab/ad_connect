// Service layer for college and department data access
// Enforces business rules at the query level
// ALL college/department fetches for dropdowns MUST use these functions

import { collection, collectionGroup, query, where, getDocs, orderBy } from 'firebase/firestore';
import { firestore } from '../firebaseApp';

/**
 * Fetch ONLY active (enabled) colleges
 * Use this for faculty registration dropdowns and any public-facing lists
 * Disabled colleges are COMPLETELY EXCLUDED from the query results
 */
export const getActiveColleges = async () => {
  try {
    const collegesRef = collection(firestore, 'colleges');

    // CRITICAL: Only fetch colleges where isActive === true
    // This ensures disabled colleges NEVER appear in dropdowns
    // We remove the Firestore-side orderBy here because it filters out 
    // any document that doesn't have the 'name' field (Firestore requirement).
    // We'll sort in memory instead to capture legacy 'collegeName' docs.
    const activeQuery = query(
      collegesRef,
      where('isActive', '==', true)
    );

    const snapshot = await getDocs(activeQuery);

    const colleges = snapshot.docs.map((doc) => {
      const data = doc.data();
      let createdAt = null;

      if (data.createdAt) {
        if (typeof data.createdAt.toDate === 'function') {
          createdAt = data.createdAt.toDate();
        } else if (data.createdAt instanceof Date) {
          createdAt = data.createdAt;
        } else {
          createdAt = new Date(data.createdAt);
        }
      }

      return {
        id: doc.id,
        name: data.name || data.collegeName || doc.id,
        collegeId: data.collegeId || '',
        isActive: data.isActive !== false,
        createdAt,
        ...data
      };
    }).sort((a, b) => a.name.localeCompare(b.name));

    console.log('[collegeService] Fetched active colleges:', colleges.length);
    return colleges;
  } catch (error) {
    console.error('[collegeService] Error fetching active colleges:', error);
    throw error;
  }
};

/**
 * Fetch ONLY active (enabled) departments
 * Use this for faculty registration dropdowns
 * Disabled departments are COMPLETELY EXCLUDED from the query results
 */
export const getActiveDepartments = async () => {
  try {
    // Ensure departments only come from enabled colleges
    const activeColleges = await getActiveColleges();
    const activeCollegeIds = new Set(activeColleges.map((c) => c.id));

    // CRITICAL: Only fetch departments where isActive === true
    const activeQuery = query(
      collectionGroup(firestore, 'departments'),
      where('isActive', '==', true)
    );

    const snapshot = await getDocs(activeQuery);

    const departments = snapshot.docs
      .map((doc) => {
        const data = doc.data();
        const collegeId = doc.ref.parent.parent ? doc.ref.parent.parent.id : null;

        let createdAt = null;
        if (data.createdAt) {
          if (typeof data.createdAt.toDate === 'function') {
            createdAt = data.createdAt.toDate();
          } else if (data.createdAt instanceof Date) {
            createdAt = data.createdAt;
          } else {
            createdAt = new Date(data.createdAt);
          }
        }

        return {
          id: doc.id,
          name: data.name || data.departmentName || doc.id,
          collegeId,
          collegeName: data.collegeName || '',
          isActive: data.isActive !== false,
          createdAt,
          ...data
        };
      })
      // Filter out departments whose college is not active
      .filter((dept) => dept.collegeId && activeCollegeIds.has(dept.collegeId))
      .sort((a, b) => a.name.localeCompare(b.name));

    console.log('[collegeService] Fetched active departments:', departments.length);
    return departments;
  } catch (error) {
    console.error('[collegeService] Error fetching active departments:', error);
    throw error;
  }
};

/**
 * Fetch ONLY active departments for a specific college
 * @param {string} collegeId - The college document ID
 */
export const getActiveDepartmentsByCollege = async (collegeId) => {
  try {
    const allActiveDepts = await getActiveDepartments();

    // Filter to only departments belonging to the specified college
    const collegeDepts = allActiveDepts.filter(dept => dept.collegeId === collegeId);

    console.log(`[collegeService] Fetched active departments for college ${collegeId}:`, collegeDepts.length);
    return collegeDepts;
  } catch (error) {
    console.error('[collegeService] Error fetching active departments by college:', error);
    throw error;
  }
};

/**
 * Fetch ALL colleges (for admin panel only)
 * This includes both enabled and disabled colleges
 * DO NOT use this for faculty registration or public dropdowns
 */
export const getAllColleges = async () => {
  try {
    const collegesRef = collection(firestore, 'colleges');
    const snapshot = await getDocs(collegesRef);

    const colleges = snapshot.docs.map((doc) => {
      const data = doc.data();
      let createdAt = null;

      if (data.createdAt) {
        if (typeof data.createdAt.toDate === 'function') {
          createdAt = data.createdAt.toDate();
        } else if (data.createdAt instanceof Date) {
          createdAt = data.createdAt;
        } else {
          createdAt = new Date(data.createdAt);
        }
      }

      return {
        id: doc.id,
        name: data.name || data.collegeName || '',
        collegeId: data.collegeId || '',
        isActive: data.isActive !== false,
        createdAt,
        ...data
      };
    });

    console.log('[collegeService] Fetched all colleges (admin):', colleges.length);
    return colleges;
  } catch (error) {
    console.error('[collegeService] Error fetching all colleges:', error);
    throw error;
  }
};

/**
 * Fetch ALL departments (for admin panel only)
 * This includes both enabled and disabled departments
 * DO NOT use this for faculty registration or public dropdowns
 */
export const getAllDepartments = async () => {
  try {
    const snapshot = await getDocs(collectionGroup(firestore, 'departments'));

    const departments = snapshot.docs.map((doc) => {
      const data = doc.data();
      const collegeId = doc.ref.parent.parent ? doc.ref.parent.parent.id : null;

      let createdAt = null;
      if (data.createdAt) {
        if (typeof data.createdAt.toDate === 'function') {
          createdAt = data.createdAt.toDate();
        } else if (data.createdAt instanceof Date) {
          createdAt = data.createdAt;
        } else {
          createdAt = new Date(data.createdAt);
        }
      }

      return {
        id: doc.id,
        name: data.name || data.departmentName || '',
        collegeId,
        collegeName: data.collegeName || '',
        isActive: data.isActive !== false,
        createdAt,
        ...data
      };
    });

    console.log('[collegeService] Fetched all departments (admin):', departments.length);
    return departments;
  } catch (error) {
    console.error('[collegeService] Error fetching all departments:', error);
    throw error;
  }
};
