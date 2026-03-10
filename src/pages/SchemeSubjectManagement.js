import React, { useState, useEffect, useCallback } from 'react';
import {
    getSchemes,
    addScheme,
    deleteScheme,
    getDepartments,
    getSubjects,
    addSubject,
    deleteSubject,
    subscribeToDepartments
} from '../services/subjectService';
import '../styles/SchemeSubjectManagement.css';

const SchemeSubjectManagement = ({ onLogout }) => {
    // State for Schemes
    const [schemes, setSchemes] = useState([]);
    const [newSchemeId, setNewSchemeId] = useState('');

    // State for Mapping filters (Cascading Flow)
    const [departments, setDepartments] = useState([]);
    const [selectedScheme, setSelectedScheme] = useState('');
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const [selectedSemester, setSelectedSemester] = useState('');
    const [subjects, setSubjects] = useState([]);

    // Form states for adding subject
    const [fullName, setFullName] = useState('');
    const [shortName, setShortName] = useState('');
    const [code, setCode] = useState('');

    // UI Status
    const [loading, setLoading] = useState(true);
    const [deptLoading, setDeptLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });

    const showMessage = (text, type = 'success') => {
        setMessage({ text, type });
        setTimeout(() => setMessage({ text: '', type: '' }), 5000);
    };

    // Initial load: Only schemes
    const loadSchemes = useCallback(async () => {
        setLoading(true);
        try {
            const schemeData = await getSchemes();
            setSchemes(schemeData);
        } catch (error) {
            console.error('Error loading schemes:', error);
            showMessage('Failed to load schemes', 'error');
        } finally {
            setLoading(false);
        }
    }, []);

    // Real-time listener: Load Departments when Scheme is selected
    useEffect(() => {
        if (!selectedScheme) {
            setDepartments([]);
            return;
        }

        setDeptLoading(true);
        const unsubscribe = subscribeToDepartments((deptData) => {
            setDepartments(deptData);
            setDeptLoading(false);
        });

        return () => {
            if (unsubscribe) unsubscribe();
        };
    }, [selectedScheme]);

    const loadSubjectsList = useCallback(async () => {
        if (!selectedScheme || !selectedDepartment || !selectedYear || !selectedSemester) {
            setSubjects([]);
            return;
        }
        try {
            const data = await getSubjects(selectedScheme, selectedDepartment, selectedYear, selectedSemester);
            setSubjects(data);
        } catch (error) {
            console.error('Error loading subjects:', error);
            showMessage('Failed to load subjects', 'error');
        }
    }, [selectedScheme, selectedDepartment, selectedYear, selectedSemester]);

    useEffect(() => {
        loadSchemes();
    }, [loadSchemes]);

    useEffect(() => {
        loadSubjectsList();
    }, [loadSubjectsList]);

    // Cascading Reset logic
    useEffect(() => {
        setSelectedDepartment('');
        setSelectedYear('');
        setSelectedSemester('');
    }, [selectedScheme]);

    useEffect(() => {
        setSelectedYear('');
        setSelectedSemester('');
    }, [selectedDepartment]);

    useEffect(() => {
        setSelectedSemester('');
    }, [selectedYear]);

    // Derived data for dropdowns
    const availableYears = ['1', '2', '3', '4'];
    const getAvailableSemesters = (year) => {
        const yr = parseInt(year);
        const mapping = { 1: ['1', '2'], 2: ['3', '4'], 3: ['5', '6'], 4: ['7', '8'] };
        return mapping[yr] || [];
    };

    // Scheme Handlers
    const handleAddScheme = async (e) => {
        e.preventDefault();
        const trimmedId = newSchemeId.trim();
        if (!trimmedId || !/^\d{4}$/.test(trimmedId)) {
            showMessage('Please enter a valid 4-digit year', 'error');
            return;
        }

        if (schemes.includes(trimmedId)) {
            showMessage('Scheme already exists', 'error');
            return;
        }

        setActionLoading(true);
        try {
            await addScheme(trimmedId);
            setNewSchemeId('');
            await loadSchemes();
            showMessage('Scheme added successfully');
        } catch (error) {
            console.error('Error adding scheme:', error);
            showMessage('Error adding scheme', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteScheme = async (id) => {
        if (!window.confirm(`Are you sure you want to delete scheme ${id}?`)) return;

        setActionLoading(true);
        try {
            await deleteScheme(id);
            await loadSchemes();
            if (selectedScheme === id) {
                setSelectedScheme('');
            }
            showMessage('Scheme deleted successfully');
        } catch (error) {
            console.error('Error deleting scheme:', error);
            showMessage('Error deleting scheme', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    // Subject Handlers
    const handleAddSubject = async (e) => {
        e.preventDefault();
        const isFormValid = fullName && shortName && code && selectedScheme && selectedDepartment && selectedYear && selectedSemester;
        if (!isFormValid) return;

        setActionLoading(true);
        try {
            await addSubject({
                schemeId: selectedScheme,
                departmentId: selectedDepartment,
                year: selectedYear,
                semester: selectedSemester,
                code: code.trim().toUpperCase(),
                fullName: fullName.trim(),
                shortName: shortName.trim().toUpperCase()
            });

            setFullName('');
            setShortName('');
            setCode('');

            await loadSubjectsList();
            showMessage('Subject mapped successfully');
        } catch (error) {
            console.error('Error mapping subject:', error);
            showMessage('Error mapping subject', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteSubject = async (subjectCode) => {
        if (!window.confirm(`Are you sure you want to delete ${subjectCode}?`)) return;

        setActionLoading(true);
        try {
            await deleteSubject(selectedScheme, selectedDepartment, selectedYear, selectedSemester, subjectCode);
            await loadSubjectsList();
            showMessage('Subject deleted successfully');
        } catch (error) {
            console.error('Error deleting subject:', error);
            showMessage('Error deleting subject', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="loading-overlay">
                <div className="spinner"></div>
            </div>
        );
    }

    const isAddButtonDisabled = !fullName || !shortName || !code || !selectedScheme || !selectedDepartment || !selectedYear || !selectedSemester || actionLoading;

    return (
        <div className="management-container">
            {actionLoading && (
                <div className="loading-overlay">
                    <div className="spinner"></div>
                </div>
            )}

            <header className="management-header">
                <div>
                    <h1>Scheme & Subject Mapping</h1>
                    <p style={{ margin: '0.5rem 0 0', color: 'var(--text-light)' }}>
                        Manage schemes and map subjects to departments and semesters.
                    </p>
                </div>
                <button onClick={onLogout} className="logout-btn">Logout</button>
            </header>

            {message.text && (
                <div className={`status-msg msg-${message.type}`}>
                    {message.text}
                </div>
            )}

            <div className="management-grid">
                {/* Section 1: Scheme Management */}
                <div className="card">
                    <h2>📋 Scheme Management</h2>
                    <form onSubmit={handleAddScheme} className="form-group">
                        <input
                            type="text"
                            placeholder="Scheme Year (e.g., 2025)"
                            value={newSchemeId}
                            onChange={(e) => setNewSchemeId(e.target.value)}
                            required
                        />
                        <button type="submit" className="add-btn" disabled={actionLoading}>
                            Add Scheme
                        </button>
                    </form>

                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Scheme Year</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {schemes.length === 0 ? (
                                    <tr><td colSpan="2" style={{ textAlign: 'center' }}>No valid schemes found</td></tr>
                                ) : (
                                    schemes.map((schemeId) => (
                                        <tr key={schemeId}>
                                            <td>{schemeId}</td>
                                            <td>
                                                <button
                                                    onClick={() => handleDeleteScheme(schemeId)}
                                                    className="delete-btn"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Section 2: Subject Mapping */}
                <div className="card">
                    <h2>📚 Subject Mapping</h2>
                    <form onSubmit={handleAddSubject} className="form-group">
                        {/* Scheme Dropdown */}
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginBottom: '0.3rem', display: 'block' }}>Scheme</label>
                            <select
                                value={selectedScheme}
                                onChange={(e) => setSelectedScheme(e.target.value)}
                                required
                                style={{ width: '100%' }}
                            >
                                <option value="">Select Scheme</option>
                                {schemes.map(s => (
                                    <option key={s} value={s}>{s}</option>
                                ))}
                            </select>
                        </div>

                        {/* Department Dropdown (NEW Sequence) */}
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginBottom: '0.3rem', display: 'block' }}>Department</label>
                            <select
                                value={selectedDepartment}
                                onChange={(e) => setSelectedDepartment(e.target.value)}
                                disabled={!selectedScheme || deptLoading}
                                required
                                style={{ width: '100%' }}
                            >
                                <option value="">{deptLoading ? 'Loading departments...' : 'Select Department'}</option>
                                {departments.map(dept => (
                                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                                ))}
                                {!deptLoading && selectedScheme && departments.length === 0 && (
                                    <option value="" disabled>No departments configured by Admin</option>
                                )}
                            </select>
                        </div>

                        {/* Year & Semester Row */}
                        <div className="filter-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                            <div className="filter-group">
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginBottom: '0.3rem', display: 'block' }}>Year</label>
                                <select
                                    value={selectedYear}
                                    onChange={(e) => setSelectedYear(e.target.value)}
                                    disabled={!selectedDepartment}
                                    style={{ width: '100%' }}
                                >
                                    <option value="">Select Year</option>
                                    {availableYears.map(y => (
                                        <option key={y} value={y}>Year {y}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="filter-group">
                                <label style={{ fontSize: '0.8rem', color: 'var(--text-light)', marginBottom: '0.3rem', display: 'block' }}>Semester</label>
                                <select
                                    value={selectedSemester}
                                    onChange={(e) => setSelectedSemester(e.target.value)}
                                    disabled={!selectedYear}
                                    style={{ width: '100%' }}
                                >
                                    <option value="">Select Sem</option>
                                    {getAvailableSemesters(selectedYear).map(sem => (
                                        <option key={sem} value={sem}>Sem {sem}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Subject Details */}
                        <input
                            type="text"
                            placeholder="Subject Code (e.g., CST302)"
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            required
                        />
                        <input
                            type="text"
                            placeholder="Full Name (e.g., Data Structures)"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            required
                        />
                        <input
                            type="text"
                            placeholder="Short Name (e.g., DSA)"
                            value={shortName}
                            onChange={(e) => setShortName(e.target.value)}
                            required
                        />

                        <button
                            type="submit"
                            className="add-btn"
                            disabled={isAddButtonDisabled}
                            style={{ opacity: isAddButtonDisabled ? 0.6 : 1 }}
                        >
                            Map Subject
                        </button>
                    </form>

                    <hr style={{ margin: '2rem 0', border: '0', borderTop: '1px solid var(--border-color)' }} />

                    {/* Subject List */}
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>Subject Name</th>
                                    <th>Code</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {subjects.length === 0 ? (
                                    <tr><td colSpan="3" style={{ textAlign: 'center' }}>No subjects mapped for this selection</td></tr>
                                ) : (
                                    subjects.map((subj) => (
                                        <tr key={subj.id} title={subj.fullName}>
                                            <td>{subj.fullName}</td>
                                            <td>
                                                <div className="subject-badge">{subj.shortName}</div>
                                                <small style={{ color: 'var(--text-light)' }}>{subj.code}</small>
                                            </td>
                                            <td>
                                                <button
                                                    onClick={() => handleDeleteSubject(subj.code)}
                                                    className="delete-btn"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SchemeSubjectManagement;
