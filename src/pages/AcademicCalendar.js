import React, { useState, useEffect } from 'react';
import { firestore } from '../firebaseApp';
import { collection, getDocs, doc, setDoc, deleteDoc, getDoc } from 'firebase/firestore';
import '../styles/Management.css';

export default function AcademicCalendar({ user, onLogout }) {
  const [events, setEvents] = useState([]);
  const [eventName, setEventName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventType, setEventType] = useState('institutional');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const db = firestore;

  useEffect(() => {
    loadEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadEvents = async () => {
    try {
      const eventsCol = collection(db, 'calendar_events');
      const snapshot = await getDocs(eventsCol);
      const eventsList = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      // Sort by date
      eventsList.sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
      setEvents(eventsList);
    } catch (error) {
      console.error('Error loading events:', error);
      setMessage(`Error loading events: ${error?.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAddEvent = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!eventName || !eventDate) {
      setMessage('Please fill in required fields');
      return;
    }

    try {
      const eventId = `${eventName.replace(/\s+/g, '_')}_${Date.now()}`;
      const eventDocRef = doc(db, 'calendar_events', eventId);
      await setDoc(eventDocRef, {
        eventId,
        eventName,
        eventDate,
        eventDescription,
        eventType,
        createdBy: 'admin',
        createdAt: new Date().toISOString()
      });

      setEventName('');
      setEventDate('');
      setEventDescription('');
      setEventType('institutional');
      setMessage('Event added successfully!');
      loadEvents();
    } catch (error) {
      console.error('Error adding event:', error);
      setMessage(`Error adding event: ${error?.message || error}`);
    }
  };

  const handleDeleteEvent = async (id) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      try {
        const eventRef = doc(db, 'calendar_events', id);
        await deleteDoc(eventRef);
        setMessage('Event deleted successfully!');
        loadEvents();
      } catch (error) {
        console.error('Error deleting event:', error);
        setMessage(`Error deleting event: ${error?.message || error}`);
      }
    }
  };

  const handleUpdateEvent = async (id) => {
    const updatedName = prompt('Enter new event name:');
    if (!updatedName) return;

    try {
      const eventRef = doc(db, 'calendar_events', id);
      const snapshot = await getDoc(eventRef);
      if (snapshot.exists()) {
        const data = snapshot.data();
        await setDoc(eventRef, { ...data, eventName: updatedName, updatedAt: new Date().toISOString() }, { merge: true });
        setMessage('Event updated successfully!');
        loadEvents();
      }
    } catch (error) {
      console.error('Error updating event:', error);
      setMessage(`Error updating event: ${error?.message || error}`);
    }
  };

  return (
    <div className="management-container">
      <nav className="navbar">
        <h1>📅 Academic Calendar Management</h1>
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

        {/* Add Event Form */}
        <div className="card">
          <h2>➕ Add Event to Academic Calendar</h2>
          <form onSubmit={handleAddEvent}>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="eventName">Event Name *</label>
                <input
                  type="text"
                  id="eventName"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder="e.g., Mid-term Exams"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="eventDate">Event Date *</label>
                <input
                  type="date"
                  id="eventDate"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="eventType">Event Type</label>
                <select
                  id="eventType"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                >
                  <option value="institutional">Institutional</option>
                  <option value="departmental">Departmental</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="eventDescription">Event Description</label>
              <textarea
                id="eventDescription"
                value={eventDescription}
                onChange={(e) => setEventDescription(e.target.value)}
                placeholder="Describe the event..."
              />
            </div>
            <button type="submit" className="btn btn-success btn-block">Add Event</button>
          </form>
        </div>

        {/* Events List */}
        <div className="card">
          <h2>📋 Academic Calendar Events</h2>
          {loading ? (
            <p>Loading events...</p>
          ) : events.length === 0 ? (
            <p>No events added to the calendar yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Event Name</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id}>
                    <td>{event.eventName}</td>
                    <td>{new Date(event.eventDate).toLocaleDateString()}</td>
                    <td>
                      <span className={`event-type event-type-${event.eventType}`}>
                        {event.eventType}
                      </span>
                    </td>
                    <td>{event.eventDescription || 'N/A'}</td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="btn btn-primary"
                          onClick={() => handleUpdateEvent(event.id)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDeleteEvent(event.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
