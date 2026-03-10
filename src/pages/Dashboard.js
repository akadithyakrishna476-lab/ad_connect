import React, { useState, useEffect } from 'react';
import { firestore } from '../firebaseApp';
import { collection, collectionGroup, getDocs } from 'firebase/firestore';
import '../styles/Dashboard.css';

export default function Dashboard({ user, onLogout }) {
  const [stats, setStats] = useState({
    colleges: 0,
    departments: 0,
    events: 0
  });
  const [loading, setLoading] = useState(true);
  const db = firestore;

  useEffect(() => {
    loadDashboardStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDashboardStats = async () => {
    try {
      // Load colleges count (Firestore)
      const collegesSnapshot = await getDocs(collection(db, 'colleges'));
      const collegesCount = collegesSnapshot.size;

      // Load departments count (departments live in subcollections under colleges)
      const deptSnapshot = await getDocs(collectionGroup(db, 'departments'));
      const deptCount = deptSnapshot.size;


      // Load events count
      const eventsSnapshot = await getDocs(collection(db, 'calendar_events'));
      const eventsCount = eventsSnapshot.size;

      setStats({
        colleges: collegesCount,
        departments: deptCount,
        events: eventsCount
      });
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard-container">
      <nav className="navbar">
        <h1>🎓 ClassConnect Admin Dashboard</h1>
        <div className="navbar-buttons">
          <span>Welcome, Admin</span>
          <button className="btn btn-danger" onClick={onLogout}>Logout</button>
        </div>
      </nav>

      <div className="container">
        <div className="dashboard-header">
          <h2>Dashboard Overview</h2>
          <p>“Seamless academic management.”</p>
        </div>

        {loading ? (
          <div className="loading">Loading dashboard...</div>
        ) : (
          <div className="stats-grid">
            <div className="stat-card">
              <h3>📚 Colleges</h3>
              <div className="number">{stats.colleges}</div>
              <p>Total Colleges</p>
            </div>

            <div className="stat-card">
              <h3>🏢 Departments</h3>
              <div className="number">{stats.departments}</div>
              <p>Total Departments</p>
            </div>

            {/* Faculty stats removed */}

            <div className="stat-card">
              <h3>📅 Events</h3>
              <div className="number">{stats.events}</div>
              <p>Calendar Events</p>
            </div>
          </div>
        )}

        <div className="quick-actions">
          <h3>Quick Actions</h3>
          <div className="action-grid">
            <a href="/colleges" className="action-card">
              <h4>📚 College & Department Management</h4>
              <p>Add, view, update, or delete colleges and departments</p>
            </a>
            {/* Faculty management removed per request */}
            <a href="/calendar" className="action-card">
              <h4>📅 Academic Calendar</h4>
              <p>Manage institutional academic events</p>
            </a>
            <a href="/management" className="action-card">
              <h4>🛠️ Scheme & Subject Management</h4>
              <p>Manage KTU Schemes and Map Subjects centrally</p>
            </a>
          </div>
        </div>

        {/* System Information section removed per request */}
      </div>
    </div>
  );
}
