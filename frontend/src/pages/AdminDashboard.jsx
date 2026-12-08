import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, 
  MapPin, 
  Car, 
  Trash2, 
  ShieldAlert, 
  LogOut, 
  TrendingUp,
  Activity,
  ShieldCheck,
  Layout,
  FileText,
  UserCheck,
  Settings,
  Bell,
  Globe
} from 'lucide-react';
import axios from 'axios';

axios.defaults.withCredentials = true;
const API_BASE = "http://localhost:5000";

const AdminDashboard = () => {
  const [data, setData] = useState({ users: [], drivers: [], rides: [], bookings: [] });
  const [loading, setLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState('overview'); // overview, users, rides, logs
  const navigate = useNavigate();

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      const response = await axios.get(`${API_BASE}/api/admin_dashboard`);
      setData(response.data);
    } catch (err) {
      if (err.response?.status === 401) navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.get(`${API_BASE}/api/logout`);
      navigate('/login');
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  const deleteItem = async (type, id) => {
    if (!window.confirm(`Critical: Are you sure you want to delete this ${type}? This action is permanent.`)) return;
    try {
      await axios.get(`${API_BASE}/admin/delete_${type}/${id}`);
      fetchAdminData();
    } catch (err) {
      alert(`Failed to delete ${type}`);
    }
  };

  if (loading) return <div className="loading-screen">Authenticating Security Credentials...</div>;

  return (
    <div className="dashboard-layout">
      {/* Sidebar - Unified Command Center */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-header" style={{ marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="nav-brand" style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--accent-gold)' }}>Trip<span>zo</span> Admin</div>
          <div className="logo-track" style={{ position: 'relative', width: '80px', height: '2px', background: '#fff', borderRadius: '4px', overflow: 'visible' }}>
            <div className="logo-car-icon" style={{ position: 'absolute', top: '-11px', left: 0, color: 'var(--accent-gold)', animation: 'rocketLaunch 3s infinite cubic-bezier(0.4, 0, 0.2, 1)' }}>
                <Car size={18} fill="currentColor" />
            </div>
          </div>
        </div>

        <div className="sidebar-profile">
            <div className="profile-card" style={{ border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                <div className="profile-avatar" style={{ background: '#3b82f6', color: '#fff' }}>
                    <ShieldCheck size={20} />
                </div>
                <div className="profile-info">
                    <span className="name">Systems Master</span>
                    <span className="role" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>ROOT ADMIN</span>
                </div>
            </div>
        </div>
        
        <nav className="sidebar-nav">
          <button className={`nav-item ${currentTab === 'overview' ? 'active' : ''}`} onClick={() => setCurrentTab('overview')}>
            <Activity size={20} /> System Overview
          </button>
          <button className={`nav-item ${currentTab === 'users' ? 'active' : ''}`} onClick={() => setCurrentTab('users')}>
            <Users size={20} /> User Management
          </button>
          <button className={`nav-item ${currentTab === 'rides' ? 'active' : ''}`} onClick={() => setCurrentTab('rides')}>
            <Car size={20} /> Ride Management
          </button>
          <button className={`nav-item ${currentTab === 'logs' ? 'active' : ''}`} onClick={() => setCurrentTab('logs')}>
            <FileText size={20} /> Security Logs
          </button>
          <button className="nav-item"><Settings size={20} /> Platform Settings</button>
        </nav>

        <div className="sidebar-footer" style={{ marginTop: 'auto', padding: '1rem', borderTop: '1px solid rgba(255,255,255,0.03)' }}>
          <button className="logout-btn" onClick={handleLogout} style={{ fontSize: '0.9rem', color: '#ff4444', marginLeft: '-5px' }}>
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Control Center Main */}
      <main className="dashboard-main">
        
        {/* TAB: OVERVIEW */}
        {currentTab === 'overview' && (
          <div className="premium-tab-container">
            <header className="content-header" style={{ marginBottom: '2rem' }}>
              <div>
                <span className="section-label-premium">Security</span>
                <h1 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '0.4rem' }}>System Overview</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Global monitoring of the Tripzo ecosystem.</p>
              </div>
            </header>

            {/* Stats Grid - High Contrast Overhaul */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2rem', marginBottom: '4.5rem' }}>
              <div className="glass-panel" style={{ padding: '2.5rem', borderBottom: '4px solid var(--accent-passenger)', display: 'flex', alignItems: 'center', gap: '2rem', background: 'rgba(255,255,255,0.01)' }}>
                <div style={{ width: '64px', height: '64px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-passenger)' }}>
                    <Users size={32} />
                </div>
                <div>
                    <div style={{ color: 'var(--text-dim)', fontSize: '0.8rem', fontWeight: '800', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>TOTAL PASSENGERS</div>
                    <div style={{ fontSize: '2.5rem', fontWeight: '900' }}>{data.users?.length || 0}</div>
                </div>
              </div>

              <div className="glass-panel" style={{ padding: '2.5rem', borderBottom: '4px solid #10b981', display: 'flex', alignItems: 'center', gap: '2rem', background: 'rgba(255,255,255,0.01)' }}>
                <div style={{ width: '64px', height: '64px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981' }}>
                    <Globe size={32} />
                </div>
                <div>
                    <div style={{ color: 'var(--text-dim)', fontSize: '0.8rem', fontWeight: '800', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>ACTIVE ROUTES</div>
                    <div style={{ fontSize: '2.5rem', fontWeight: '900' }}>{data.rides?.length || 0}</div>
                </div>
              </div>

              <div className="glass-panel" style={{ padding: '2.5rem', borderBottom: '4px solid var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '2rem', background: 'rgba(255,255,255,0.01)' }}>
                <div style={{ width: '64px', height: '64px', background: 'rgba(212, 175, 55, 0.1)', borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-gold)' }}>
                    <ShieldCheck size={32} />
                </div>
                <div>
                    <div style={{ color: 'var(--text-dim)', fontSize: '0.8rem', fontWeight: '800', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>SYSTEM STATUS</div>
                    <div style={{ fontSize: '2rem', fontWeight: '900', color: 'var(--accent-gold)' }}>Operational</div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '1.75rem', fontWeight: '800' }}>Recent Platform Activity</h2>
                <button style={{ background: 'transparent', border: 'none', color: 'var(--accent-gold)', fontWeight: '700', cursor: 'pointer', fontSize: '0.9rem' }}>View All Activity →</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '2rem' }}>
                <div className="glass-panel" style={{ padding: '2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
                        <h3 style={{ fontWeight: '800' }}>System Health</h3>
                        <Activity className="pulse-indicator" style={{ color: '#10b981' }} />
                    </div>
                    <div style={{ display: 'grid', gap: '1.5rem' }}>
                        {[
                            { label: 'API Server', status: 'Optimal', delay: '24ms' },
                            { label: 'PostgreSQL DB', status: 'Optimal', delay: '12ms' },
                            { label: 'Email Gateway', status: 'Optimal', delay: '150ms' }
                        ].map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                                <span style={{ fontWeight: '700' }}>{item.label}</span>
                                <div style={{ display: 'flex', gap: '1rem' }}>
                                    <span style={{ color: '#10b981', fontSize: '0.8rem' }}>{item.status}</span>
                                    <span style={{ color: 'var(--text-dim)', fontSize: '0.8rem' }}>{item.delay}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="glass-panel" style={{ padding: '2rem' }}>
                    <h3 style={{ fontWeight: '800', marginBottom: '1.5rem' }}>Recent Alerts</h3>
                    <div style={{ display: 'grid', gap: '1rem' }}>
                        <div style={{ padding: '1rem', background: 'rgba(244, 63, 94, 0.05)', border: '1px solid rgba(244, 63, 94, 0.1)', borderRadius: '12px', fontSize: '0.85rem' }}>
                            <div style={{ color: '#f43f5e', fontWeight: '800', marginBottom: '4px' }}>FAILED LOGIN</div>
                            <div style={{ color: 'var(--text-dim)' }}>Multiple attempts from 192.168.1.45</div>
                        </div>
                        <div style={{ padding: '1rem', background: 'rgba(212, 175, 55, 0.05)', border: '1px solid rgba(212, 175, 55, 0.1)', borderRadius: '12px', fontSize: '0.85rem' }}>
                            <div style={{ color: 'var(--accent-gold)', fontWeight: '800', marginBottom: '4px' }}>VERSION UPDATE</div>
                            <div style={{ color: 'var(--text-dim)' }}>System deployment successful v2.4.1</div>
                        </div>
                    </div>
                </div>
            </div>
          </div>
        )}

        {/* TAB: MANAGE RIDES */}
        {currentTab === 'rides' && (
          <div className="premium-tab-container">
            <header className="content-header" style={{ marginBottom: '3rem' }}>
              <div>
                <span className="section-label-premium">Governance</span>
                <h1>Global Ride Management</h1>
                <p style={{ color: 'var(--text-muted)' }}>Oversee and moderate all active platform activity.</p>
              </div>
            </header>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '800' }}>All Rides ({data.rides?.length || 0})</h2>
            </div>

            <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
              <table className="premium-table">
                <thead>
                  <tr>
                    <th style={{ width: '60px' }}>#</th>
                    <th>FROM</th>
                    <th>TO</th>
                    <th>DATE</th>
                    <th>TIME</th>
                    <th>SEATS LEFT</th>
                    <th>PRICE / KM</th>
                    <th style={{ textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.rides?.map((ride, index) => (
                    <tr key={ride.id}>
                      <td><span className="index-col">{index + 1}</span></td>
                      <td style={{ fontWeight: '700' }}>{ride.source.split(',')[0].toLowerCase()}</td>
                      <td style={{ fontWeight: '700' }}>{ride.destination.split(',')[0].toLowerCase()}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{ride.date?.split('T')[0]}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{ride.time?.split(':').slice(0, 2).join(':')}</td>
                      <td>
                        <span className="seats-badge">
                          {ride.seats} Available
                        </span>
                      </td>
                      <td className="premium-price-tag">₹{ride.price}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button onClick={() => deleteItem('ride', ride.id)} style={{ color: '#ff4444', background: 'rgba(255,68,68,0.05)', border: '1px solid rgba(255,68,68,0.1)', padding: '0.6rem', borderRadius: '10px', cursor: 'pointer' }}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {data.rides?.length === 0 && (
                      <tr>
                          <td colSpan="8" style={{ padding: '5rem', textAlign: 'center', color: 'var(--text-dim)' }}>No active rides found.</td>
                      </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

export default AdminDashboard;
