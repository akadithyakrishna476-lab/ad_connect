import React, { useState, useEffect } from 'react';
import { firestore } from '../firebaseApp';
import {
  collection,
  collectionGroup,
  doc,
  addDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  query,
  where
  , serverTimestamp
} from 'firebase/firestore';
import '../styles/Management.css';

export default function CollegeManagement({ user, onLogout }) {
  const [colleges, setColleges] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [collegeName, setCollegeName] = useState('');
  const [collegeId, setCollegeId] = useState('');
  const [deptName, setDeptName] = useState('');
  const [selectedCollege, setSelectedCollege] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  // Firestore instance
  const db = firestore;

  useEffect(() => {
    fetchColleges();
    fetchDepartments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchColleges = async () => {
    setLoading(true);
    try {
      console.log('[fetchColleges] fetching from collection(db, "colleges")...');
      const collegesCol = collection(db, 'colleges');
      const snap = await getDocs(collegesCol);
      console.log('[fetchColleges] received', snap.size, 'documents');
      const list = snap.docs.map((d) => {
        const raw = d.data();
        let createdAt = null;
        if (raw.createdAt) {
          if (typeof raw.createdAt.toDate === 'function') {
            createdAt = raw.createdAt.toDate();
          } else if (raw.createdAt instanceof Date) {
            createdAt = raw.createdAt;
          } else {
            createdAt = new Date(raw.createdAt);
          }
        }
        const data = {
          id: d.id,
          // prefer `name` (new field); fallback to legacy `collegeName`
          name: raw.name || raw.collegeName || '',
          collegeId: raw.collegeId || '',
          // include any other fields for backwards compatibility
          ...raw,
          createdAt // explicitly override raw.createdAt with converted value
        };
        console.log('[fetchColleges] doc:', d.id, 'data:', data);
        return data;
      });
      setColleges(list);
      console.log('[fetchColleges] total colleges:', list.length);
      return list;
    } catch (error) {
      console.error('[fetchColleges] error:', error?.code, error?.message, error);
      let userMsg = error?.message || error;
      if (error?.code === 'permission-denied') {
        userMsg = 'Permission denied reading colleges. Check Firestore security rules.';
      }
      setMessage(`Error fetching colleges: ${userMsg}`);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      console.log('[fetchDepartments] fetching via collectionGroup(db, "departments")...');
      const deptsSnap = await getDocs(collectionGroup(db, 'departments'));
      console.log('[fetchDepartments] received', deptsSnap.size, 'documents');
      
      const deptList = deptsSnap.docs.map((d) => {
        const raw = d.data();
        const collegeId = d.ref.parent.parent ? d.ref.parent.parent.id : null;
        // prefer `name` (new field), fallback to legacy `departmentName`
        console.log('[fetchDepartments] dept doc:', d.id, 'collegeId:', collegeId, 'name:', raw.name || raw.departmentName);
        let createdAt = null;
        if (raw.createdAt) {
          if (typeof raw.createdAt.toDate === 'function') {
            createdAt = raw.createdAt.toDate();
          } else if (raw.createdAt instanceof Date) {
            createdAt = raw.createdAt;
          } else {
            createdAt = new Date(raw.createdAt);
          }
        }
        return {
          id: d.id,
          name: raw.name || raw.departmentName || '',
          collegeId,
          collegeName: raw.collegeName || '',
          ...raw,
          createdAt // explicitly override raw.createdAt with converted value
        };
      });
      setDepartments(deptList);
      console.log('[fetchDepartments] total departments:', deptList.length);
      return deptList;
    } catch (error) {
      console.error('[fetchDepartments] error:', error?.code, error?.message, error);
      let userMsg = error?.message || error;
      if (error?.code === 'permission-denied') {
        userMsg = 'Permission denied reading departments. Check Firestore security rules.';
      }
      setMessage(`Error fetching departments: ${userMsg}`);
      return [];
    } finally {
      setLoading(false);
    }
  };

  const handleAddCollege = async (e) => {
    e.preventDefault();
    setMessage('');

    const idTrim = collegeId.trim();
    const nameTrim = collegeName.trim();
    if (!idTrim || !nameTrim) {
      setMessage('Please enter both College ID and College Name');
      return;
    }

    try {
      // prevent duplicate by collegeId or name
      const existingById = colleges.find((c) => (c.collegeId || c.id) && (c.collegeId || c.id).toString().toLowerCase() === idTrim.toLowerCase());
      if (existingById) {
        setMessage('College with this ID already exists');
        return;
      }
      const existingByName = colleges.find((c) => {
        const existingName = (c.name || c.collegeName || '').toString().toLowerCase();
        return existingName === nameTrim.toLowerCase();
      });
      if (existingByName) {
        setMessage('College with this name already exists');
        return;
      }

      console.log('Adding college (addDoc):', nameTrim);
      const collegesCol = collection(db, 'colleges');
      const docRef = await addDoc(collegesCol, {
        collegeId: idTrim,
        name: nameTrim,
        isActive: true,
        createdAt: serverTimestamp()
      });
      console.log('College added with auto id:', docRef.id);

      setCollegeName('');
      setCollegeId('');
      setMessage('College added successfully!');
      await fetchColleges();
    } catch (error) {
      console.error('Error adding college:', error);
      setMessage(`Error adding college: ${error?.message || error}`);
    }
  };

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    setMessage('');

    const deptTrim = deptName.trim();
    if (!selectedCollege || !deptTrim) {
      setMessage('Please select a college and enter department name');
      return;
    }

    try {
      console.log('═══════════════════════════════════════════════════');
      console.log('🔍 [handleAddDepartment] ADDING DEPARTMENT');
      console.log('═══════════════════════════════════════════════════');
      console.log('User passed to component:', user ? `${user.email}` : 'NO USER ❌');
      console.log('College selected:', selectedCollege);
      console.log('Department name:', deptTrim);
      
      // check duplicate in the selected college's departments
      const collegeDocRef = doc(db, 'colleges', selectedCollege);
      const deptsColRef = collection(collegeDocRef, 'departments');
      
      console.log('College ref path:', collegeDocRef.path);
      console.log('Department subcollection path:', deptsColRef.path);
      console.log('Attempting duplicate check...');
      
      const dupQuery = query(deptsColRef, where('name', '==', deptTrim));
      let dupSnap;
      try {
        dupSnap = await getDocs(dupQuery);
        console.log('Duplicate check successful, found:', dupSnap.size, 'documents');
      } catch (dupErr) {
        console.warn('⚠️  Duplicate check failed:', dupErr?.code, dupErr?.message);
        dupSnap = { empty: true };
      }
      
      if (!dupSnap.empty) {
        setMessage('Department with this name already exists in the selected college');
        return;
      }

      console.log('✅ No duplicates found, proceeding with add...');
      const collegeInfo = colleges.find((c) => c.id === selectedCollege);
      console.log('College info from state:', collegeInfo?.name || collegeInfo?.collegeName);

      // add department with the exact required structure
      const deptDocRef = await addDoc(deptsColRef, {
        name: deptTrim,
        isActive: true
      });
      console.log('✅ Department added successfully!');
      console.log('   - Doc ID:', deptDocRef.id);
      console.log('   - Path:', deptDocRef.path);
      console.log('═══════════════════════════════════════════════════');

      setDeptName('');
      setSelectedCollege('');
      setMessage('Department added successfully!');
      await fetchDepartments();
      await fetchColleges();
    } catch (error) {
      console.log('═══════════════════════════════════════════════════');
      console.error('❌ [handleAddDepartment] ERROR:');
      console.error('   Code:', error?.code);
      console.error('   Message:', error?.message);
      console.error('   Full error:', error);
      console.log('═══════════════════════════════════════════════════');
      
      let userMsg = error?.message || error;
      if (error?.code === 'permission-denied') {
        userMsg = `Permission denied: Cannot add departments. 
        - User: ${user?.email || 'NOT LOGGED IN'}
        - Rules may be blocking writes to subcollections
        - Check Firebase Console → Firestore → Rules`;
      }
      setMessage(`Error adding department: ${userMsg}`);
    }
  };

  const handleToggleCollege = async (id, currentStatus) => {
    const action = currentStatus ? 'disable' : 'enable';
    let confirmMsg = currentStatus 
      ? 'Are you sure you want to disable this college? It will be hidden from faculty dropdowns.'
      : 'Are you sure you want to enable this college?';
    
    // Add additional warning when disabling
    if (currentStatus) {
      confirmMsg += '\n\nAll departments under this college will also be disabled.';
    }
    
    if (window.confirm(confirmMsg)) {
      try {
        console.log(`[handleToggleCollege] ${action} college:`, id);
        const collegeRef = doc(db, 'colleges', id);
        await updateDoc(collegeRef, {
          isActive: !currentStatus
        });
        console.log(`✅ College ${action}d successfully!`);
        
        // CASCADING DISABLE: If disabling the college, also disable all its departments
        if (currentStatus) {
          console.log(`[handleToggleCollege] Cascading disable to all departments of college:`, id);
          
          // Find all departments belonging to this college
          const collegeDepts = departments.filter((dept) => dept.collegeId === id);
          
          // Disable each department
          for (const dept of collegeDepts) {
            try {
              const deptRef = doc(db, 'colleges', id, 'departments', dept.id);
              await updateDoc(deptRef, {
                isActive: false
              });
              console.log(`✅ Disabled department:`, dept.id, dept.name);
            } catch (deptError) {
              console.error(`⚠️ Error disabling department ${dept.id}:`, deptError);
            }
          }
          
          console.log(`✅ All departments under college ${id} disabled`);
        }
        // NOTE: When enabling a college, departments are NOT automatically enabled
        // Departments must be manually enabled by admin after college is enabled
        
        setMessage(`College ${action}d successfully!${currentStatus ? ' All departments have been disabled.' : ''}`);
        await fetchColleges();
        await fetchDepartments();
      } catch (error) {
        console.error(`[handleToggleCollege] error:`, error?.code, error?.message, error);
        let userMsg = error?.message || error;
        if (error?.code === 'permission-denied') {
          userMsg = `Permission denied: Cannot ${action} college. Check Firestore security rules.`;
        }
        setMessage(`Error ${action}ing college: ${userMsg}`);
      }
    }
  };

  const handleToggleDepartment = async (deptId, collegeId, currentStatus) => {
    const action = currentStatus ? 'disable' : 'enable';
    const confirmMsg = currentStatus 
      ? 'Are you sure you want to disable this department? It will be hidden from faculty dropdowns.'
      : 'Are you sure you want to enable this department?';
    
    if (window.confirm(confirmMsg)) {
      try {
        if (!collegeId) {
          setMessage(`Cannot ${action} department: collegeId missing`);
          console.error(`[handleToggleDepartment] collegeId is null or undefined`);
          return;
        }
        console.log(`[handleToggleDepartment] ${action} dept:`, deptId, 'under college:', collegeId);
        const deptRef = doc(db, 'colleges', collegeId, 'departments', deptId);
        await updateDoc(deptRef, {
          isActive: !currentStatus
        });
        console.log(`✅ Department ${action}d successfully!`);
        setMessage(`Department ${action}d successfully!`);
        await fetchDepartments();
      } catch (error) {
        console.error(`[handleToggleDepartment] error:`, error?.code, error?.message, error);
        let userMsg = error?.message || error;
        if (error?.code === 'permission-denied') {
          userMsg = `Permission denied: Cannot ${action} department. Check Firestore security rules.`;
        }
        setMessage(`Error ${action}ing department: ${userMsg}`);
      }
    }
  };

  return (
    <div className="management-container">
      <nav className="navbar">
        <h1>🏫 College & Department Management</h1>
        <div className="navbar-buttons">
          <a href="/" className="btn btn-primary">Dashboard</a>
          <button className="btn btn-danger" onClick={onLogout}>Logout</button>
        </div>
      </nav>

      <div className="container">
        {message && (
          <div className={`alert ${message.includes('Error') ? 'alert-error' : 'alert-success'}`}>
            {message}
          </div>
        )}

        <div className="management-grid">
          {/* Add College Form */}
          <div className="card">
            <h2>➕ Add New College</h2>
            <form onSubmit={handleAddCollege}>
              <div className="form-group">
                <label htmlFor="collegeId">College ID</label>
                <input
                  type="text"
                  id="collegeId"
                  value={collegeId}
                  onChange={(e) => setCollegeId(e.target.value)}
                  placeholder="e.g., ENGG001"
                />
              </div>
              <div className="form-group">
                <label htmlFor="collegeName">College Name</label>
                <input
                  type="text"
                  id="collegeName"
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  placeholder="e.g., Engineering College"
                />
              </div>
              <button type="submit" className="btn btn-success btn-block">Add College</button>
            </form>
          </div>

          {/* Add Department Form */}
          <div className="card">
            <h2>➕ Add New Department</h2>
            <form onSubmit={handleAddDepartment}>
              <div className="form-group">
                <label htmlFor="selectedCollege">Select College</label>
                <select
                  id="selectedCollege"
                  value={selectedCollege}
                  onChange={(e) => setSelectedCollege(e.target.value)}
                >
                  <option value="">-- Select a College --</option>
                    {colleges
                      .filter((college) => college.isActive !== false)
                      .map((college) => (
                      <option key={college.id} value={college.id}>
                        {college.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="deptName">Department Name</label>
                <input
                  type="text"
                  id="deptName"
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  placeholder="e.g., Computer Science"
                />
              </div>
              <button type="submit" className="btn btn-success btn-block">Add Department</button>
            </form>
          </div>
        </div>

        {/* Colleges List */}
        <div className="card">
              <h2>📚 Colleges</h2>
          {loading ? (
            <p>Loading colleges...</p>
          ) : colleges.length === 0 ? (
            <p>No colleges added yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                      <th>College ID</th>
                      <th>College Name</th>
                  <th>Created Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {colleges.map((college) => {
                  const isActive = college.isActive !== false;
                  return (
                  <tr key={college.id}>
                        <td>{college.collegeId || '—'}</td>
                  <td>{college.name}</td>
                  <td>{college.createdAt && typeof college.createdAt.toLocaleDateString === 'function' ? college.createdAt.toLocaleDateString() : '—'}</td>
                    <td>
                        <div className="action-buttons">
                          <button
                            type="button"
                            className={isActive ? 'btn btn-danger' : 'btn btn-success'}
                            onClick={() => handleToggleCollege(college.id, isActive)}
                          >
                            {isActive ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Departments List */}
        <div className="card">
          <h2>🏢 Departments</h2>
          {loading ? (
            <p>Loading departments...</p>
          ) : departments.length === 0 ? (
            <p>No departments added yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Department Name</th>
                  <th>College</th>
                  <th>Created Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((dept) => {
                  const college = colleges.find((c) => c.id === dept.collegeId);
                  const isActive = dept.isActive !== false;
                  return (
                    <tr key={dept.id}>
                      <td>{dept.name}</td>
                      <td>{college ? college.name : dept.collegeName || 'N/A'}</td>
                      <td>{dept.createdAt && typeof dept.createdAt.toLocaleDateString === 'function' ? dept.createdAt.toLocaleDateString() : '—'}</td>
                      <td>
                        <div className="action-buttons">
                          <button
                            type="button"
                            className={isActive ? 'btn btn-danger' : 'btn btn-success'}
                            onClick={() => handleToggleDepartment(dept.id, dept.collegeId, isActive)}
                          >
                            {isActive ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}