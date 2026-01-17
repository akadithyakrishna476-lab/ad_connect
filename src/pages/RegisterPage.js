import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { collection, getDocs } from 'firebase/firestore';
import { firestore } from '../firebaseApp';
import '../styles/Auth.css';

export default function RegisterPage() {
  const [adminName, setAdminName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registrationDisabled, setRegistrationDisabled] = useState(false);
  const navigate = useNavigate();
  const auth = getAuth();
  const db = firestore;

  useEffect(() => {
    // Check if admin already exists
    checkRegistrationStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkRegistrationStatus = async () => {
    try {
      const adminCol = collection(db, 'admin');
      const snapshot = await getDocs(adminCol);
      if (snapshot.size > 0) {
        setRegistrationDisabled(true);
        setError('Registration is disabled. The admin account has already been created.');
      }
    } catch (err) {
      console.error('Error checking registration status:', err);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      // Create user account
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Store admin info in database
      const { user } = userCredential;
      console.log('Admin registration successful:', {
        uid: user.uid,
        email: user.email,
        adminName: adminName
      });

      navigate('/login');
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setError('Email is already registered');
      } else if (err.code === 'auth/weak-password') {
        setError('Password is too weak');
      } else {
        setError('Registration failed. Please try again.');
      }
      console.error('Registration error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (registrationDisabled) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h1>Registration Disabled</h1>
          <div className="alert alert-info">
            {error}
          </div>
          <button className="btn btn-primary btn-block" onClick={() => navigate('/login')}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Admin Registration</h1>
        {error && <div className="alert alert-error">{error}</div>}
        
        <form onSubmit={handleRegister}>
          <div className="form-group">
            <label htmlFor="adminName">Admin Name</label>
            <input
              type="text"
              id="adminName"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              required
              placeholder="Enter your full name"
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Enter your email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter a strong password"
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              type="password"
              id="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              placeholder="Confirm your password"
            />
          </div>

          <button type="submit" className="btn btn-success btn-block" disabled={loading}>
            {loading ? 'Registering...' : 'Register as Admin'}
          </button>
        </form>

        <div className="auth-footer">
          <p>Already registered? <a href="/login">Login here</a></p>
        </div>
      </div>
    </div>
  );
}
