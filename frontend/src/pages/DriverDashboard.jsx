import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, 
  MapPin, 
  Calendar, 
  User as UserIcon, 
  LogOut, 
  Car, 
  Users,
  Check,
  X,
  Navigation,
  Clock,
  Compass,
  Activity,
  Bell,
  TrendingUp,
  ShieldAlert,
  ShieldCheck,
  Star,
  Activity as ActivityIcon,
  CreditCard,
  Globe,
  RefreshCcw
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';
import axios from 'axios';

axios.defaults.withCredentials = true;
const API_BASE = "http://localhost:5000";

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  try {
    lat1 = parseFloat(lat1); lon1 = parseFloat(lon1);
    lat2 = parseFloat(lat2); lon2 = parseFloat(lon2);
    if (isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) return 0.0;
    if (lat1 === 0 || lon1 === 0 || lat2 === 0 || lon2 === 0) return 0.0;
    
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return (R * c).toFixed(1);
  } catch(e) {
    return 0.0;
  }
};

const LocationAutocomplete = ({ placeholder, label, initialValue, onSelect, onReset }) => {
   const [query, setQuery] = useState(initialValue || '');
   const [suggestions, setSuggestions] = useState([]);
   const [isOpen, setIsOpen] = useState(false);
   const [loading, setLoading] = useState(false);

   useEffect(() => { setQuery(initialValue || ''); }, [initialValue]);

   const fetchSuggestions = async (searchText) => {
      setQuery(searchText);
      if (onSelect) onSelect(searchText, null, null); // Sync text strictly so it's not empty
      if (searchText.trim().length === 0) {
          onReset();
          setSuggestions([]);
          setIsOpen(false);
          return;
      }
      if (searchText.length < 2) {
         setSuggestions([]);
         return;
      }
      setLoading(true);
      try {
         const res = await axios.post(`${API_BASE}/api/search_location`, { query: searchText });
         if (Array.isArray(res.data)) {
            setSuggestions(res.data);
            setIsOpen(true);
         } else {
            console.warn("Search location returned a non-array response:", res.data);
            setSuggestions([]);
         }
      } catch (e) {
         console.error("Search Location Error:", e);
         setSuggestions([]);
      } finally {
         setLoading(false);
      }
   };

   return (
      <div style={{ position: 'relative', width: '100%' }}>
         <label style={{ fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.12em', margin: '0 0 0.6rem 0', display: 'block' }}>{label}</label>
         <div style={{ position: 'relative' }}>
             <input type="text" className="premium-input" placeholder={placeholder} value={query} onChange={(e) => fetchSuggestions(e.target.value)} onFocus={() => suggestions.length > 0 && setIsOpen(true)} onBlur={() => setTimeout(() => setIsOpen(false), 200)} required />
             {loading && <div style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.7rem', color: 'var(--accent-gold)' }}>...</div>}
         </div>
         {isOpen && suggestions.length > 0 && (
            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#111', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', zIndex: 100000, maxHeight: '350px', overflowY: 'auto', marginTop: '4px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
               {suggestions.map((s, idx) => {
                  const displayName = s.display_name;
                  const firstPart = displayName.split(',')[0];
                  return (
                      <div key={idx} onMouseDown={() => { setQuery(firstPart); setSuggestions([]); setIsOpen(false); onSelect(firstPart, s.lat, s.lon); }} style={{ padding: '0.8rem', borderBottom: '1px solid rgba(255,255,255,0.05)', cursor: 'pointer', fontSize: '0.8rem', color: '#fff', transition: 'background 0.2s' }} onMouseEnter={e => e.target.style.background = 'rgba(212, 175, 55, 0.1)'} onMouseLeave={e => e.target.style.background = 'transparent'}>
                         <div style={{ fontWeight: '700', color: 'var(--accent-gold)', marginBottom: '2px' }}>{firstPart}</div><div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>{displayName}</div>
                      </div>
                  );
               })}
            </div>
         )}
      </div>
   );
};

const DriverDashboard = () => {
  const [data, setData] = useState({ name: '', rides: [], requests: [], vehicleCapacity: 4, profile: { phone: '', email: '', vehicle: '', vehicle_no: '', seats: 0 } });
  const [loading, setLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState('overview'); // overview, rides, requests, profile
  const [showAddRide, setShowAddRide] = useState(false);
  const [newRide, setNewRide] = useState({
    source: '', destination: '', date: '', time: '', price: '', seats: '4',
    source_lat: '', source_lon: '', dest_lat: '', dest_lon: ''
  });
  const [successMsg, setSuccessMsg] = useState('');
  const [showUpdateProfile, setShowUpdateProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ phone: '', vehicle: '', vehicle_no: '', seats: '' });
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [activeBookingId, setActiveBookingId] = useState(null);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [seenRequestIds, setSeenRequestIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('driver_seen_req_ids') || '[]'); } catch { return []; }
  });
  const [deletedRequestIds, setDeletedRequestIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('driver_deleted_req_ids') || '[]'); } catch { return []; }
  });
  
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get(`${API_BASE}/api/driver_dashboard`);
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

  const handleGetCoordinates = async (type) => {
    const city = type === 'source' ? newRide.source : newRide.destination;
    if (!city) {
      alert(`Please enter a ${type} city name first.`);
      return;
    }
    
    try {
      setLoading(true);
      // Use internal backend geocoder to bypass CORS and User-Agent issues
      const resp = await axios.post(`${API_BASE}/api/geocode`, { city });
      if (resp.data && resp.data.lat && resp.data.lon) {
        const { lat, lon } = resp.data;
        if (type === 'source') {
          setNewRide(prev => ({ ...prev, source_lat: lat, source_lon: lon }));
        } else {
          setNewRide(prev => ({ ...prev, dest_lat: lat, dest_lon: lon }));
        }
      } else {
        alert(`Could not find real coordinates for "${city}". Please try a more specific name.`);
      }
    } catch (err) {
      console.error("Geocoding error:", err);
      const errorMsg = err.response?.data?.error || "Maps service connectivity error";
      alert(`${errorMsg}. Please try adding ", India" to your city or enter coordinates manually.`);
    } finally {
      setLoading(false);
    }
  };

  const addRide = async (e) => {
    e.preventDefault();
    try {
      // Logic restored to be non-blocking - coordinates are optional but price/seats are sanitized in backend
      await axios.post(`${API_BASE}/api/add_ride`, newRide);
      setSuccessMsg("Ride Offered Successfully!");
      setNewRide({ 
        source: '', destination: '', date: '', time: '', price: '', seats: '4',
        source_lat: '', source_lon: '', dest_lat: '', dest_lon: ''
      });
      setTimeout(() => setSuccessMsg(''), 3000);
      setShowAddRide(false);
      fetchDashboardData();
    } catch (err) {
      console.error("Add Ride Error:", err);
      const errorMsg = err.response?.data?.error || "Failed to post ride. Please check all details.";
      alert(errorMsg);
    }
  };

  const updateRequest = async (id, status) => {
    try {
      const endpoint = status === 'accepted' ? 'accept' : 'reject';
      await axios.post(`${API_BASE}/api/${endpoint}/${id}`);
      fetchDashboardData();
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.response?.data || "Status update failed";
      alert(errorMsg);
    }
  };

  const openOtpModal = (bookingId) => {
    setActiveBookingId(bookingId);
    setOtpInput('');
    setShowOtpModal(true);
  };

  const handleStartRide = async (e) => {
    e.preventDefault();
    if (!otpInput) return;
    
    try {
      await axios.post(`${API_BASE}/api/start_ride`, { bookingId: activeBookingId, otp: otpInput });
      fetchDashboardData();
      setShowOtpModal(false);
      alert("Ride Started Successfully!");
    } catch (err) {
      alert(err.response?.data?.error || "Failed to start ride. Invalid OTP.");
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_BASE}/api/update_profile`, profileForm);
      setShowUpdateProfile(false);
      fetchDashboardData();
      alert("Profile updated and synced successfully!");
    } catch (err) {
      alert("Profile update failed. Please try again.");
    }
  };

  const deleteRideAction = async (id) => {
    if (!window.confirm("Are you sure you want to delete this ride? This will also remove any bookings.")) return;
    try {
      await axios.delete(`${API_BASE}/api/delete_ride/${id}`);
      fetchDashboardData();
      alert("Ride deleted successfully.");
    } catch (err) {
      alert(err.response?.data?.error || "Failed to delete ride");
    }
  };

  const todayDate = new Date();
  todayDate.setHours(0,0,0,0);

  const handleEndRide = async (bookingId) => {
      if(!window.confirm("Are you sure you have securely arrived at the destination?")) return;
      try {
          await axios.post(`${API_BASE}/api/end_ride/${bookingId}`);
          fetchDashboardData();
          alert("Voyage Completed Successfully!");
      } catch(e) {
          alert(e.response?.data?.error || "Failed to end ride.");
      }
  };

  const handleFinishRide = async (bookingId) => {
      try {
          await axios.post(`${API_BASE}/api/finish_ride/${bookingId}`);
          fetchDashboardData();
      } catch(e) {
          alert(e.response?.data?.error || "Failed to archive ride.");
      }
  };

  const activeRides = data.rides ? data.rides.filter(ride => {
      const rd = new Date(ride.date);
      rd.setHours(0,0,0,0);
      return rd >= todayDate;
  }) : [];

  const pastRides = data.rides ? data.rides.filter(ride => {
      const rd = new Date(ride.date);
      rd.setHours(0,0,0,0);
      return rd < todayDate;
  }) : [];

  if (loading) return <div className="loading-screen">Preparing Driver Command Center...</div>;

  return (
    <>
    <div className="dashboard-layout">
      {/* Sidebar - Unified with Passenger */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-header" style={{ marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="nav-brand" style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--accent-gold)' }}>Trip<span>zo</span></div>
          <div className="logo-track" style={{ position: 'relative', width: '80px', height: '2px', background: '#fff', borderRadius: '4px', overflow: 'visible' }}>
            <div className="logo-car-icon" style={{ position: 'absolute', top: '-11px', left: 0, color: 'var(--accent-gold)', animation: 'rocketLaunch 3s infinite cubic-bezier(0.4, 0, 0.2, 1)' }}>
                <Car size={18} fill="currentColor" />
            </div>
          </div>
        </div>

        <div className="sidebar-profile">
            <div className="profile-card" style={{ border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                <div className="profile-avatar" style={{ background: 'var(--accent-gold)', color: '#000' }}>
                    {data.name?.[0]?.toUpperCase() || 'P'}
                </div>
                <div className="profile-info">
                    <span className="name">{data.name}</span>
                    <span className="role" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'rgba(255, 255, 255, 0.8)' }}>CAR OWNER</span>
                </div>
            </div>
        </div>
        
        <nav className="sidebar-nav">
          <button className={`nav-item ${currentTab === 'overview' ? 'active' : ''}`} onClick={() => setCurrentTab('overview')}>
            <Activity size={20} /> Dashboard Overview
          </button>
          <button className={`nav-item ${currentTab === 'rides' ? 'active' : ''}`} onClick={() => setCurrentTab('rides')}>
            <Car size={20} /> My Active Rides
          </button>
          <button className={`nav-item ${currentTab === 'requests' ? 'active' : ''}`} onClick={() => { setCurrentTab('requests'); }} style={{ position: 'relative' }}>
            <Bell size={20} /> Booking Requests
            {data.requests?.filter(r => !seenRequestIds.includes(r.id)).length > 0 && (
              <span style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'var(--accent-gold)', color: '#000', borderRadius: '999px', minWidth: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: '900', padding: '0 4px' }}>
                {data.requests.filter(r => !seenRequestIds.includes(r.id)).length}
              </span>
            )}
          </button>
          <button className={`nav-item ${currentTab === 'history' ? 'active' : ''}`} onClick={() => setCurrentTab('history')}>
            <Clock size={20} /> Ride History
          </button>
          <button className={`nav-item ${currentTab === 'profile' ? 'active' : ''}`} onClick={() => setCurrentTab('profile')}>
            <UserIcon size={20} /> My Profile
          </button>
          <button className={`nav-item ${currentTab === 'earnings' ? 'active' : ''}`} onClick={() => setCurrentTab('earnings')}>
            <TrendingUp size={20} /> Earnings
          </button>
          <button className={`nav-item ${currentTab === 'reviews' ? 'active' : ''}`} onClick={() => setCurrentTab('reviews')}>
            <Star size={20} /> Passenger Reviews
          </button>
        </nav>

        <div className="sidebar-footer" style={{ marginTop: 'auto', padding: '1rem', borderTop: '1px solid rgba(255,255,255,0.03)' }}>
          <button className="logout-btn" onClick={handleLogout} style={{ fontSize: '0.9rem', color: '#ff4444', background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', padding: '0.5rem' }}>
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="dashboard-main">
        
        {/* TAB: OVERVIEW */}
        {currentTab === 'overview' && (
          <div className="premium-tab-container">
            <header className="content-header" style={{ marginBottom: '2rem' }}>
              <div>
                <span className="section-label-premium">Portfolio</span>
                <h1 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '0.4rem' }}>Welcome back, {data.name} 👋</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Monitor and manage your published travel routes.</p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ position: 'relative' }}>
                  <button
                    onClick={() => setShowNotifPanel(prev => !prev)}
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '50%', width: '42px', height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: data.requests?.filter(r => !seenRequestIds.includes(r.id)).length > 0 ? 'var(--accent-gold)' : 'rgba(255,255,255,0.4)', transition: '0.2s' }}
                  >
                    <Bell size={18} />
                  </button>
                  {data.requests?.filter(r => !seenRequestIds.includes(r.id)).length > 0 && (
                    <span style={{ position: 'absolute', top: '-4px', right: '-4px', background: 'var(--accent-gold)', color: '#000', borderRadius: '999px', width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', fontWeight: '900' }}>
                      {data.requests.filter(r => !seenRequestIds.includes(r.id)).length}
                    </span>
                  )}
                  {/* Notification Dropdown Panel */}
                  {showNotifPanel && (
                    <div style={{ position: 'absolute', top: '50px', right: 0, width: '340px', background: '#0e0e0e', border: '1px solid rgba(212,175,55,0.2)', borderRadius: '16px', boxShadow: '0 20px 50px rgba(0,0,0,0.5)', zIndex: 9999, overflow: 'hidden' }}>
                      <div style={{ padding: '0.875rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: '800', fontSize: '0.85rem' }}>Booking Notifications</span>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                          <button onClick={() => {
                            const allIds = data.requests.map(r => r.id);
                            const n = [...new Set([...seenRequestIds, ...allIds])];
                            setSeenRequestIds(n);
                            localStorage.setItem('driver_seen_req_ids', JSON.stringify(n));
                          }} style={{ background: 'transparent', border: 'none', color: 'var(--accent-gold)', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer', whiteSpace: 'nowrap' }}>Mark all read</button>
                          <button onClick={() => {
                            const allIds = data.requests.map(r => r.id);
                            const n = [...new Set([...deletedRequestIds, ...allIds])];
                            setDeletedRequestIds(n);
                            localStorage.setItem('driver_deleted_req_ids', JSON.stringify(n));
                          }} style={{ background: 'transparent', border: 'none', color: '#ef4444', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer', whiteSpace: 'nowrap' }}>Delete All</button>
                          <button onClick={() => setShowNotifPanel(false)} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.3)', cursor: 'pointer', lineHeight: 1 }}><X size={14}/></button>
                        </div>
                      </div>
                      <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
                        {(() => {
                          const visible = [...data.requests].reverse().filter(r => !deletedRequestIds.includes(r.id));
                          return visible.length > 0 ? visible.map((req, i) => {
                            const isNew = !seenRequestIds.includes(req.id);
                            return (
                              <div key={i} style={{ padding: '0.9rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.04)', background: isNew ? 'rgba(212,175,55,0.05)' : 'transparent', transition: '0.2s', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: isNew ? 'var(--accent-gold)' : 'transparent', border: isNew ? 'none' : '1px solid rgba(255,255,255,0.15)', marginTop: '5px', flexShrink: 0 }} />
                                <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => {
                                  const newSeen = [...new Set([...seenRequestIds, req.id])];
                                  setSeenRequestIds(newSeen);
                                  localStorage.setItem('driver_seen_req_ids', JSON.stringify(newSeen));
                                  setCurrentTab('requests');
                                  setShowNotifPanel(false);
                                }}>
                                  <div style={{ fontSize: '0.82rem', fontWeight: isNew ? '700' : '500', color: isNew ? '#fff' : 'rgba(255,255,255,0.6)', marginBottom: '2px' }}>
                                    {req.passenger_name} requested a ride
                                  </div>
                                  <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                                    {req.source?.split(',')[0]} → {req.destination?.split(',')[0]}
                                  </div>
                                  <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.2)', marginTop: '3px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{req.status}</div>
                                </div>
                                <button onClick={(e) => {
                                  e.stopPropagation();
                                  const n = [...new Set([...deletedRequestIds, req.id])];
                                  setDeletedRequestIds(n);
                                  localStorage.setItem('driver_deleted_req_ids', JSON.stringify(n));
                                }} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.2)', cursor: 'pointer', padding: '2px', flexShrink: 0 }} onMouseEnter={e => e.currentTarget.style.color='#ef4444'} onMouseLeave={e => e.currentTarget.style.color='rgba(255,255,255,0.2)'}>
                                  <X size={13}/>
                                </button>
                              </div>
                            );
                          }) : (
                            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.85rem' }}>No notifications yet</div>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
                <button className="btn btn-gold" onClick={() => setShowAddRide(true)} style={{ padding: '1rem 2rem', borderRadius: '14px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Plus size={20} /> Post New Ride
                </button>
              </div>
            </header>

            {/* Stats Grid - Analytics Cards */}
            {(() => {
              const finishedRides = data.requests?.filter(r => r.status?.toLowerCase() === 'finished').length || 0;
              const totalEarnings = data.requests?.filter(r => r.payment_status?.toLowerCase() === 'paid').reduce((sum, req) => {
                const travDist = Number(req.passenger_distance) > 0 ? Number(req.passenger_distance) : Number(req.ride_distance || 0);
                const base = travDist * Number(req.ride_price) * Number(req.seats);
                const count = Number(req.total_booked_seats || req.seats);
                const multi = count >= 4 ? 0.50 : (count === 3 ? 0.60 : (count === 2 ? 0.75 : 1.0));
                return sum + Math.round(base * multi);
              }, 0) || 0;
              const pendingReqs = data.requests?.filter(r => r.status?.toLowerCase() === 'pending')?.length || 0;
              const acceptedReqs = data.requests?.filter(r => r.status?.toLowerCase() === 'accepted')?.length || 0;
              const rejectedReqs = data.requests?.filter(r => r.status?.toLowerCase() === 'rejected')?.length || 0;
              const totalReqs = data.requests?.length || 0;
              return (
              <>
            <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', marginBottom: '3rem' }}>
              <div className="glass-panel" style={{ padding: '1.5rem 2rem', borderBottom: '4px solid var(--accent-passenger)', display: 'flex', alignItems: 'center', gap: '1.5rem', background: 'rgba(255,255,255,0.01)' }}>
                <div style={{ width: '48px', height: '48px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-passenger)' }}><Car size={24} /></div>
                <div>
                    <div style={{ color: 'var(--text-dim)', fontSize: '0.75rem', fontWeight: '800', letterSpacing: '0.1em', marginBottom: '4px' }}>ACTIVE RIDES</div>
                    <div style={{ fontSize: '2rem', fontWeight: '900' }}>{activeRides.length}</div>
                </div>
              </div>
              <div className="glass-panel" style={{ padding: '1.5rem 2rem', borderBottom: '4px solid #10b981', display: 'flex', alignItems: 'center', gap: '1.5rem', background: 'rgba(255,255,255,0.01)' }}>
                <div style={{ width: '48px', height: '48px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981' }}><Check size={24} /></div>
                <div>
                    <div style={{ color: 'var(--text-dim)', fontSize: '0.75rem', fontWeight: '800', letterSpacing: '0.1em', marginBottom: '4px' }}>COMPLETED VOYAGES</div>
                    <div style={{ fontSize: '2rem', fontWeight: '900', color: '#10b981' }}>{finishedRides}</div>
                </div>
              </div>
              <div className="glass-panel" style={{ padding: '1.5rem 2rem', borderBottom: '4px solid var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '1.5rem', background: 'rgba(255,255,255,0.01)' }}>
                <div style={{ width: '48px', height: '48px', background: 'rgba(212, 175, 55, 0.1)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-gold)' }}><TrendingUp size={24} /></div>
                <div>
                    <div style={{ color: 'var(--text-dim)', fontSize: '0.75rem', fontWeight: '800', letterSpacing: '0.1em', marginBottom: '4px' }}>TOTAL EARNINGS</div>
                    <div style={{ fontSize: '2rem', fontWeight: '900', color: 'var(--accent-gold)' }}>₹{totalEarnings}</div>
                </div>
              </div>
            </div>

            {/* Recharts Analytics */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '3rem' }}>
              {/* Donut Pie Chart - Request Breakdown */}
              <div className="glass-panel" style={{ padding: '1.75rem' }}>
                <h3 style={{ fontSize: '0.85rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.1em', marginBottom: '1rem' }}>REQUEST CONVERSION</h3>
                {totalReqs > 0 ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Accepted', value: acceptedReqs },
                          { name: 'Pending', value: pendingReqs },
                          { name: 'Rejected', value: rejectedReqs },
                        ]}
                        cx="50%" cy="50%"
                        innerRadius={55} outerRadius={85}
                        paddingAngle={4}
                        dataKey="value"
                        animationBegin={0} animationDuration={900}
                      >
                        <Cell fill="#10b981" />
                        <Cell fill="#d4af37" />
                        <Cell fill="#ef4444" />
                      </Pie>
                      <Tooltip contentStyle={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff', fontSize: '0.8rem' }} />
                      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.6)' }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dim)', fontSize: '0.85rem' }}>No requests yet</div>
                )}
              </div>

              {/* Donut Pie Chart - Payment Breakdown */}
              <div className="glass-panel" style={{ padding: '1.75rem' }}>
                <h3 style={{ fontSize: '0.85rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.1em', marginBottom: '1rem' }}>PAYMENT BREAKDOWN</h3>
                {(() => {
                  const paidReqs = data.requests?.filter(r => r.payment_status?.toLowerCase() === 'paid') || [];
                  const onlinePaid = paidReqs.filter(r => r.payment_method?.toLowerCase() !== 'cash').length;
                  const cashPaid = paidReqs.filter(r => r.payment_method?.toLowerCase() === 'cash').length;
                  const pieData = [{ name: 'UPI / Online', value: onlinePaid }, { name: 'Cash', value: cashPaid }];
                  return paidReqs.length > 0 ? (
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value" animationBegin={0} animationDuration={900}>
                          <Cell fill="#3b82f6" />
                          <Cell fill="#10b981" />
                        </Pie>
                        <Tooltip contentStyle={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff', fontSize: '0.8rem' }} />
                        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.6)' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div style={{ height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dim)', fontSize: '0.85rem' }}>No payments yet</div>
                  );
                })()}
              </div>
            </div>

            {/* Area Chart - Earnings Over Time */}
            {(() => {
              const earningsData = data.requests
                ?.filter(r => r.payment_status?.toLowerCase() === 'paid')
                .reduce((acc, req) => {
                  const date = new Date(req.created_at || Date.now()).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
                  const travDist = Number(req.passenger_distance) > 0 ? Number(req.passenger_distance) : Number(req.ride_distance || 0);
                  const base = travDist * Number(req.ride_price) * Number(req.seats);
                  const count = Number(req.total_booked_seats || req.seats);
                  const multi = count >= 4 ? 0.50 : (count === 3 ? 0.60 : (count === 2 ? 0.75 : 1.0));
                  const amount = Math.round(base * multi);
                  const existing = acc.find(a => a.date === date);
                  if (existing) existing.earnings += amount;
                  else acc.push({ date, earnings: amount });
                  return acc;
                }, []) || [];
              return earningsData.length > 0 ? (
                <div className="glass-panel" style={{ padding: '1.75rem', marginBottom: '3rem' }}>
                  <h3 style={{ fontSize: '0.85rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.1em', marginBottom: '1rem' }}>EARNINGS TREND</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={earningsData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                      <defs>
                        <linearGradient id="earningsGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#d4af37" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#d4af37" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                      <XAxis dataKey="date" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v}`} />
                      <Tooltip contentStyle={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff', fontSize: '0.8rem' }} formatter={v => [`₹${v}`, 'Earnings']} />
                      <Area type="monotone" dataKey="earnings" stroke="#d4af37" strokeWidth={2} fill="url(#earningsGrad)" dot={{ fill: '#d4af37', r: 4 }} animationDuration={1200} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : null;
            })()}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '1.75rem', fontWeight: '800' }}>Recent Booking Requests</h2>
                <button onClick={() => { setCurrentTab('requests'); setSeenRequestsCount(data.requests?.length || 0); }} style={{ background: 'transparent', border: 'none', color: 'var(--accent-gold)', fontWeight: '700', cursor: 'pointer', fontSize: '0.9rem' }}>View All →</button>
            </div>
            </>
            );
            })()}
          </div>
        )}

        {/* TAB: MY RIDES */}
        {currentTab === 'rides' && (
          <div className="premium-tab-container">
            <header className="content-header" style={{ marginBottom: '3rem' }}>
              <div>
                <span className="section-label-premium">Portfolio</span>
                <h1>Your Active Rides</h1>
                <p style={{ color: 'var(--text-muted)' }}>Monitor and manage your published travel routes.</p>
              </div>
              
              <button className="btn btn-gold" onClick={() => setShowAddRide(true)} style={{ padding: '1rem 2rem', borderRadius: '14px', fontWeight: '800' }}>
                <Plus size={20} /> Post New Ride
              </button>
            </header>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '800' }}>Active Rides ({activeRides.length})</h2>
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
                    <th style={{ textAlign: 'right' }}>PRICE / KM</th>
                    <th style={{ textAlign: 'center' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {activeRides.map((ride, index) => (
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
                      <td className="premium-price-tag" style={{ textAlign: 'right' }}>₹{ride.price}</td>
                      <td style={{ textAlign: 'center' }}>
                         <button onClick={() => deleteRideAction(ride.id)} className="btn btn-outline" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderColor: '#ef4444', color: '#ef4444' }}>
                            Delete
                         </button>
                      </td>
                    </tr>
                  ))}
                  {activeRides.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ padding: '8rem 2rem', textAlign: 'center' }}>
                         <Compass size={40} style={{ color: 'var(--text-dim)', marginBottom: '1.5rem' }} />
                         <div style={{ color: 'var(--text-dim)', fontSize: '0.75rem', fontWeight: '800', letterSpacing: '0.1em' }}>NO ACTIVE ROUTES DEPLOYED</div>
                         <button onClick={() => setShowAddRide(true)} className="btn btn-gold" style={{ marginTop: '2rem', padding: '0.75rem 1.5rem', fontSize: '0.8rem' }}>Post Your First Ride</button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: RIDE HISTORY */}
        {currentTab === 'history' && (
          <div className="premium-tab-container">
            <header className="content-header" style={{ marginBottom: '3rem' }}>
              <div>
                <span className="section-label-premium">Archive</span>
                <h1>Ride History</h1>
                <p style={{ color: 'var(--text-muted)' }}>Review your past travels and routes.</p>
              </div>
            </header>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '800' }}>Past Rides ({pastRides.length})</h2>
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
                    <th style={{ textAlign: 'right' }}>PRICE / KM</th>
                  </tr>
                </thead>
                <tbody>
                  {pastRides.map((ride, index) => (
                    <tr key={ride.id} style={{ opacity: 0.8 }}>
                      <td><span className="index-col">{index + 1}</span></td>
                      <td style={{ fontWeight: '700' }}>{ride.source.split(',')[0].toLowerCase()}</td>
                      <td style={{ fontWeight: '700' }}>{ride.destination.split(',')[0].toLowerCase()}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{ride.date?.split('T')[0]}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{ride.time?.split(':').slice(0, 2).join(':')}</td>
                      <td className="premium-price-tag" style={{ textAlign: 'right' }}>₹{ride.price}</td>
                    </tr>
                  ))}
                  {pastRides.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ padding: '8rem 2rem', textAlign: 'center' }}>
                         <Clock size={40} style={{ color: 'var(--text-dim)', marginBottom: '1.5rem' }} />
                         <div style={{ color: 'var(--text-dim)', fontSize: '0.75rem', fontWeight: '800', letterSpacing: '0.1em' }}>NO PAST RIDES FOUND</div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: REQUESTS */}
        {currentTab === 'requests' && (
          <div className="premium-tab-container">
            <header className="content-header" style={{ marginBottom: '3rem' }}>
              <div>
                <span className="section-label-premium">Inbound</span>
                <h1>Booking Requests</h1>
                <p style={{ color: 'var(--text-muted)' }}>Accept or decline passengers interested in your rides.</p>
              </div>
            </header>

            <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border)' }}>
                    <th style={{ padding: '1rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '800', color: 'var(--text-dim)' }}>PASSENGER</th>
                    <th style={{ padding: '1rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '800', color: 'var(--text-dim)' }}>FROM</th>
                    <th style={{ padding: '1rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '800', color: 'var(--text-dim)' }}>TO</th>
                    <th style={{ padding: '1rem 1.5rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: '800', color: 'var(--text-dim)' }}>AMOUNT</th>
                    <th style={{ padding: '1rem 1.5rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '800', color: 'var(--text-dim)' }}>STATUS</th>
                    <th style={{ padding: '1rem 1.5rem', textAlign: 'right', fontSize: '0.75rem', fontWeight: '800', color: 'var(--text-dim)' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {data.requests.map(req => (
                    <tr key={req.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                      <td style={{ padding: '1rem 1.5rem' }}>
                         <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                             <div style={{ width: '28px', height: '28px', background: 'var(--accent-passenger)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.75rem' }}>
                                 {req.passenger_name[0]}
                             </div>
                             <div>
                                <div style={{ fontWeight: '700', fontSize: '0.9rem' }}>{req.passenger_name}</div>
                                <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Users size={10} />
                                    <span>{req.seats} seats ({req.male}M, {req.female}F)</span>
                                </div>
                             </div>
                         </div>
                      </td>
                      <td style={{ padding: '1rem 1.5rem' }}>
                         <div style={{ fontWeight: '800', color: '#fff', fontSize: '0.85rem' }}>{req.user_place?.split(',')[0].toLowerCase() || req.source.split(',')[0].toLowerCase()}</div>
                         <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', opacity: 0.6 }}>Ride: {req.source.split(',')[0].toLowerCase()}</div>
                      </td>
                      <td style={{ padding: '1rem 1.5rem' }}>
                         <div style={{ fontWeight: '800', color: '#fff', fontSize: '0.85rem' }}>{req.dropoff_place?.split(',')[0].toLowerCase() || req.destination.split(',')[0].toLowerCase()}</div>
                         <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', opacity: 0.6 }}>Ride: {req.destination.split(',')[0].toLowerCase()}</div>
                      </td>
                      <td style={{ padding: '1rem 1.5rem', textAlign: 'right' }}>
                         <div style={{ color: 'var(--accent-gold)', fontSize: '0.9rem', fontWeight: '800' }}>
                            ₹{(() => {
                                const base = (Number(req.passenger_distance) || Number(req.ride_distance)) * Number(req.ride_price) * Number(req.seats);
                                const count = Number(req.total_booked_seats);
                                const multi = count >= 4 ? 0.50 : (count === 3 ? 0.60 : (count === 2 ? 0.75 : 1.0));
                                return Math.round(base * multi);
                            })() || req.amount}
                         </div>
                      </td>
                      <td style={{ padding: '1rem 1.5rem' }}>
                        <span className={`status-badge ${req.status}`}>{req.status}</span>
                      </td>
                      <td style={{ padding: '1.5rem 2rem', textAlign: 'right' }}>
                        {req.status.toLowerCase() === 'pending' && (
                          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                            <button onClick={() => updateRequest(req.id, 'accepted')} className="btn-icon accept"><Check size={16} /></button>
                            <button onClick={() => updateRequest(req.id, 'rejected')} className="btn-icon reject"><X size={16} /></button>
                          </div>
                        )}
                        {req.status.toLowerCase() === 'accepted' && (
                          <button 
                            onClick={() => openOtpModal(req.id)} 
                            className="btn btn-gold" 
                            style={{ padding: '0.5rem 1rem', fontSize: '0.75rem', borderRadius: '8px' }}
                          >
                            Start Ride
                          </button>
                        )}
                         {req.status.toLowerCase() === 'started' && (
                           <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                               <button 
                                 onClick={() => navigate(`/track_ride/${req.id}`)} 
                                 className="btn btn-outline" 
                                 style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderRadius: '8px', color: 'var(--accent-gold)', borderColor: 'var(--accent-gold)' }}
                               >
                                 Live Track
                               </button>
                               <button 
                                 onClick={() => handleEndRide(req.id)} 
                                 className="btn btn-gold" 
                                 style={{ background: 'var(--danger)', color: '#fff', border: 'none', padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderRadius: '8px', fontWeight: 'bold' }}
                               >
                                 End Ride
                               </button>
                           </div>
                         )}
                         {req.status?.toLowerCase() === 'completed' && req.payment_status?.toLowerCase() === 'paid' && (
                             <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                 <button onClick={() => handleFinishRide(req.id)} className="btn btn-gold" style={{ background: '#10b981', color: '#fff', border: 'none', padding: '0.4rem 0.8rem', fontSize: '0.75rem', borderRadius: '8px', fontWeight: 'bold' }}>
                                     ✨ Finish Ride
                                 </button>
                             </div>
                         )}
                      </td>
                    </tr>
                  ))}
                  {data.requests.length === 0 && (
                      <tr>
                          <td colSpan="4" style={{ padding: '5rem', textAlign: 'center', color: 'var(--text-dim)' }}>No booking requests found.</td>
                      </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PROFILE TAB */}
        {currentTab === 'profile' && (
          <div className="premium-tab-container">
            <header className="content-header" style={{ marginBottom: '2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span className="section-label-premium">Pilot Identity</span>
                <h1 style={{ fontSize: '1.8rem' }}>Settings & Credentials</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Official registry for your verified details.</p>
              </div>
              <button 
                onClick={fetchDashboardData} 
                className="btn btn-outline" 
                style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem', padding: '0.5rem 1rem' }}
              >
                <RefreshCcw size={14} /> Resync Data
              </button>
            </header>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                {/* PERSONAL INFORMATION - GOLD THEME (RESTORED) */}
                <div className="glass-panel" style={{ padding: '2rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '2rem' }}>
                        <div style={{ padding: '8px', background: 'rgba(212, 175, 55, 0.1)', color: 'var(--accent-gold)', borderRadius: '10px' }}><UserIcon size={18} /></div>
                        <h3 style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--accent-gold)', margin: 0 }}>Personal Information</h3>
                    </div>
                    
                    <div style={{ display: 'grid', gap: '1.5rem' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>FULL NAME</label>
                            <div style={{ fontSize: '1rem', fontWeight: '700', color: '#fff' }}>{data.name}</div>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>PHONE NUMBER</label>
                            <div style={{ fontSize: '1rem', fontWeight: '700', color: '#fff' }}>{data.profile?.phone ? data.profile.phone : (loading ? 'Syncing...' : 'Missing Registration')}</div>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>EMAIL ADDRESS</label>
                            <div style={{ fontSize: '1rem', fontWeight: '700', color: '#fff' }}>{data.profile?.email ? data.profile.email : (loading ? 'Syncing...' : 'Missing Registration')}</div>
                        </div>
                    </div>
                </div>

                {/* VEHICLE CREDENTIALS - GOLD THEME (RESTORED) */}
                <div className="glass-panel" style={{ padding: '2rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '2rem' }}>
                        <div style={{ padding: '8px', background: 'rgba(212, 175, 55, 0.1)', color: 'var(--accent-gold)', borderRadius: '10px' }}><Car size={18} /></div>
                        <h3 style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--accent-gold)', margin: 0 }}>Vehicle Credentials</h3>
                    </div>
                    
                    <div style={{ display: 'grid', gap: '1.5rem' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>VEHICLE MODEL</label>
                            <div style={{ fontSize: '1rem', fontWeight: '700', color: '#fff' }}>{data.profile?.vehicle ? data.profile.vehicle : (loading ? 'Syncing...' : 'Not Provided')}</div>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>VEHICLE NUMBER</label>
                            <div style={{ fontSize: '1rem', fontWeight: '700', color: '#fff', letterSpacing: '1px' }}>{data.profile?.vehicle_no ? data.profile.vehicle_no : (loading ? 'Syncing...' : 'Unregistered')}</div>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>TOTAL SEATS CAPACITY</label>
                            <div style={{ fontSize: '1.2rem', fontWeight: '900', color: '#fff' }}>{data.profile?.seats ? data.profile.seats : (loading ? 'Syncing...' : '0')} <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.6)' }}>SEATS</span></div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="glass-panel" style={{ marginTop: '2rem', padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(212, 175, 55, 0.02)' }}>
                <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--accent-gold)' }}>Authentication Protocol</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Your pilot credentials are verified and encrypted under the Tripzo Security Framework.</div>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button 
                        className="btn btn-outline" 
                        style={{ fontSize: '0.75rem', padding: '0.6rem 1.2rem' }}
                        onClick={() => {
                            setProfileForm({
                                phone: data.profile?.phone || '',
                                vehicle: data.profile?.vehicle || '',
                                vehicle_no: data.profile?.vehicle_no || '',
                                seats: data.profile?.seats || ''
                            });
                            setShowUpdateProfile(true);
                        }}
                    >
                        Update Credentials
                    </button>
                </div>
            </div>
          </div>
        )}
        {/* TAB: EARNINGS */}
        {currentTab === 'earnings' && (
          <div className="premium-tab-container">
            <header className="content-header" style={{ marginBottom: '3rem' }}>
              <div>
                <span className="section-label-premium">Finance</span>
                <h1>Your Revenue</h1>
              </div>
            </header>
            {(() => {
              const paidReqs = data.requests?.filter(r => r.payment_status?.toLowerCase() === 'paid') || [];
              const totalEarnings = paidReqs.reduce((sum, req) => {
                const travDist = Number(req.passenger_distance) > 0 ? Number(req.passenger_distance) : Number(req.ride_distance || 0);
                const base = travDist * Number(req.ride_price) * Number(req.seats);
                const count = Number(req.total_booked_seats || req.seats);
                const multi = count >= 4 ? 0.50 : (count === 3 ? 0.60 : (count === 2 ? 0.75 : 1.0));
                return sum + Math.round(base * multi);
              }, 0);
              const cashTotal = paidReqs.filter(r => r.payment_method?.toLowerCase() === 'cash').reduce((sum, req) => {
                const travDist = Number(req.passenger_distance) > 0 ? Number(req.passenger_distance) : Number(req.ride_distance || 0);
                const base = travDist * Number(req.ride_price) * Number(req.seats);
                const count = Number(req.total_booked_seats || req.seats);
                const multi = count >= 4 ? 0.50 : (count === 3 ? 0.60 : (count === 2 ? 0.75 : 1.0));
                return sum + Math.round(base * multi);
              }, 0);
              const onlineTotal = totalEarnings - cashTotal;
              return (
              <>
              {/* Hero Total */}
              <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', marginBottom: '1.5rem', border: '1px solid rgba(212,175,55,0.2)' }}>
                <h2 style={{ fontSize: '0.85rem', color: 'var(--text-dim)', fontWeight: '800', letterSpacing: '0.1em' }}>TOTAL EARNINGS SECURED</h2>
                <div style={{ fontSize: '4.5rem', fontWeight: '900', color: 'var(--accent-gold)', margin: '0.5rem 0' }}>₹{totalEarnings}</div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '1rem' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginBottom: '4px' }}>ONLINE / UPI</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '800', color: '#3b82f6' }}>₹{onlineTotal}</div>
                  </div>
                  <div style={{ width: '1px', background: 'rgba(255,255,255,0.05)' }} />
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginBottom: '4px' }}>CASH</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '800', color: '#10b981' }}>₹{cashTotal}</div>
                  </div>
                </div>
              </div>
              {/* Itemized Ledger */}
              <h3 style={{ fontSize: '0.85rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.1em', marginBottom: '1rem' }}>TRANSACTION LEDGER</h3>
              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {paidReqs.length > 0 ? paidReqs.map((req, i) => {
                  const travDist = Number(req.passenger_distance) > 0 ? Number(req.passenger_distance) : Number(req.ride_distance || 0);
                  const base = travDist * Number(req.ride_price) * Number(req.seats);
                  const count = Number(req.total_booked_seats || req.seats);
                  const multi = count >= 4 ? 0.50 : (count === 3 ? 0.60 : (count === 2 ? 0.75 : 1.0));
                  const amount = Math.round(base * multi);
                  const isCash = req.payment_method?.toLowerCase() === 'cash';
                  return (
                    <div key={i} className="glass-panel" style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '0.9rem' }}>{req.passenger_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '2px' }}>{req.source?.split(',')[0]} → {req.destination?.split(',')[0]}</div>
                      </div>
                      <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: '800', padding: '3px 8px', borderRadius: '6px', background: isCash ? 'rgba(16,185,129,0.1)' : 'rgba(59,130,246,0.1)', color: isCash ? '#10b981' : '#3b82f6', border: `1px solid ${isCash ? 'rgba(16,185,129,0.2)' : 'rgba(59,130,246,0.2)'}` }}>
                          {isCash ? 'CASH' : 'ONLINE'}
                        </span>
                        <div style={{ fontWeight: '900', fontSize: '1.1rem', color: 'var(--accent-gold)' }}>₹{amount}</div>
                      </div>
                    </div>
                  );
                }) : (
                  <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-dim)' }}>No paid transactions yet.</div>
                )}
              </div>
              </>
              );
            })()}
          </div>
        )}

        {/* TAB: REVIEWS */}
        {currentTab === 'reviews' && (
          <div className="premium-tab-container">
            <header className="content-header" style={{ marginBottom: '3rem' }}>
              <div>
                <span className="section-label-premium">Reputation</span>
                <h1>Passenger Feedback</h1>
              </div>
            </header>
            <div style={{ display: 'grid', gap: '1rem' }}>
               {data.reviews?.length > 0 ? data.reviews.map((rev, i) => (
                  <div key={i} className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: '800' }}>{rev.passenger_name}</span>
                          <span style={{ display: 'flex', gap: '2px', color: 'var(--accent-gold)' }}>
                             {[...Array(5)].map((_, idx) => <Star key={idx} size={14} fill={idx < rev.rating ? "currentColor" : "none"} opacity={idx < rev.rating ? 1 : 0.3} />)}
                          </span>
                      </div>
                      <div style={{ fontSize: '0.9rem', color: 'var(--text-dim)', fontStyle: 'italic' }}>
                         "{rev.feedback || 'Exceptional pilot experience.'}"
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.2)' }}>{new Date(rev.date).toLocaleDateString()}</div>
                  </div>
               )) : (
                  <div className="glass-panel" style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-dim)' }}>
                      <Star size={40} style={{ opacity: 0.2, marginBottom: '1rem', margin: '0 auto' }} />
                      <p>No ratings yet. Your glowing reviews will appear here soon!</p>
                  </div>
               )}
            </div>
          </div>
        )}
      </main>

      {/* Add Ride Modal - Redesigned to match Screenshot */}
      {showAddRide && (
        <div className="modal-overlay" style={{ 
          position: 'fixed', 
          top: 0, 
          left: 0, 
          width: '100%', 
          height: '100%', 
          background: 'rgba(0,0,0,0.85)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          backdropFilter: 'blur(10px)', 
          zIndex: 9999 
        }}>
          <div className="glass-panel modal-content" style={{ 
            padding: '2.5rem 3.5rem', 
            width: '660px', 
            maxHeight: '92vh', 
            overflowY: 'auto', 
            border: '1px solid rgba(212, 175, 55, 0.15)',
            background: '#080808',
            borderRadius: '20px',
            position: 'relative',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
          }}>
            
            <button 
                onClick={() => setShowAddRide(false)}
                style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                onMouseEnter={(e) => e.target.style.color = 'var(--accent-gold)'}
                onMouseLeave={(e) => e.target.style.color = 'rgba(255,255,255,0.4)'}
            >
                <X size={20} />
            </button>
            
            <style>{`
                .premium-input {
                    background: rgba(255, 255, 255, 0.03) !important;
                    border: 1px solid rgba(255, 255, 255, 0.08) !important;
                    color: #ffffff !important;
                    border-radius: 10px !important;
                    padding: 0.8rem 1rem !important;
                    font-size: 0.9rem !important;
                    width: 100% !important;
                    transition: all 0.2s ease !important;
                    outline: none !important;
                }
                .premium-input:focus {
                    border-color: var(--accent-gold) !important;
                    background: rgba(212, 175, 55, 0.02) !important;
                }
                .premium-input::placeholder {
                    color: rgba(255, 255, 255, 0.2) !important;
                }
                input[type="date"]::-webkit-calendar-picker-indicator,
                input[type="time"]::-webkit-calendar-picker-indicator {
                    filter: invert(1) sepia(100%) saturate(200%) hue-rotate(10deg);
                    cursor: pointer;
                    opacity: 0.4;
                }
            `}</style>
            
            {successMsg ? (
              <div style={{ textAlign: 'center', padding: '4rem 0' }}>
                 <div style={{ width: '80px', height: '80px', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 2rem' }}>
                    <Check size={48} />
                 </div>
                 <h2 style={{ fontSize: '2.5rem', fontWeight: '900', color: '#fff', marginBottom: '1rem' }}>{successMsg}</h2>
                 <p style={{ color: 'var(--text-dim)' }}>Your route is now live in the Tripzo ecosystem.</p>
              </div>
            ) : (
              <>
                <header style={{ marginBottom: '1.5rem' }}>
                    <h1 style={{ fontSize: '1.8rem', fontWeight: '900', color: '#fff', marginBottom: '0.3rem', letterSpacing: '-0.02em' }}>Add New Ride</h1>
                    <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>Set your route details below.</p>
                </header>

                <form onSubmit={addRide}>
                  <div style={{ padding: '1.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '2rem' }}>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: '800', marginBottom: '1.5rem', borderLeft: '3px solid var(--accent-gold)', paddingLeft: '0.7rem' }}>Ride Details</h3>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '2rem' }}>
                      <div style={{ position: 'relative' }}>
                          <LocationAutocomplete 
                              label="SOURCE LOCATION" 
                              placeholder="Source City" 
                              initialValue={newRide.source} 
                              onSelect={(name, lat, lon) => setNewRide(prev => ({...prev, source: name, source_lat: lat, source_lon: lon}))} 
                              onReset={() => setNewRide(prev => ({...prev, source: '', source_lat: '', source_lon: ''}))} 
                          />
                          {newRide.source_lat && (
                              <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <MapPin size={12} color="var(--accent-gold)" />
                                  <span style={{ fontSize: '0.65rem', color: 'var(--accent-gold)', opacity: 0.8 }}>GPS Target Locked</span>
                              </div>
                          )}
                      </div>
                      <div style={{ position: 'relative' }}>
                          <LocationAutocomplete 
                              label="DESTINATION" 
                              placeholder="Target City" 
                              initialValue={newRide.destination} 
                              onSelect={(name, lat, lon) => setNewRide(prev => ({...prev, destination: name, dest_lat: lat, dest_lon: lon}))} 
                              onReset={() => setNewRide(prev => ({...prev, destination: '', dest_lat: '', dest_lon: ''}))} 
                          />
                          {newRide.dest_lat && (
                              <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <MapPin size={12} color="var(--accent-gold)" />
                                  <span style={{ fontSize: '0.65rem', color: 'var(--accent-gold)', opacity: 0.8 }}>GPS Target Locked</span>
                              </div>
                          )}
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.25rem', marginBottom: '2rem' }}>
                        <div className="input-group-premium">
                            <label style={{ fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.12em', marginBottom: '0.6rem', display: 'block' }}>DATE</label>
                            <input type="date" className="premium-input" value={newRide.date} onChange={(e) => setNewRide({...newRide, date: e.target.value})} required />
                        </div>
                        <div className="input-group-premium">
                            <label style={{ fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.12em', marginBottom: '0.6rem', display: 'block' }}>TIME</label>
                            <input type="time" className="premium-input" value={newRide.time} onChange={(e) => setNewRide({...newRide, time: e.target.value})} required />
                        </div>
                        <div className="input-group-premium">
                            <label style={{ fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.12em', marginBottom: '0.6rem', display: 'block' }}>PRICE (₹/KM)</label>
                            <input type="number" className="premium-input" placeholder="e.g. 10" value={newRide.price} onChange={(e) => setNewRide({...newRide, price: e.target.value})} required />
                        </div>
                    </div>

                    <div className="input-group-premium" style={{ maxWidth: '240px' }}>
                        <label style={{ fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.12em', marginBottom: '0.6rem', display: 'block' }}>
                            TOTAL SEATS AVAILABLE {data.vehicleCapacity > 0 ? `(MAX: ${data.vehicleCapacity})` : ''}
                        </label>
                        <input 
                            type="number" 
                            className="premium-input" 
                            placeholder="Enter seats" 
                            value={newRide.seats}
                            max={data.vehicleCapacity > 0 ? data.vehicleCapacity : undefined} 
                            onChange={(e) => {
                                let val = parseInt(e.target.value);
                                if (data.vehicleCapacity > 0 && val > data.vehicleCapacity) val = data.vehicleCapacity;
                                setNewRide({...newRide, seats: val});
                            }} 
                            required 
                        />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                    <div className="input-group-premium">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '4px' }}>
                            <label className="form-label-premium" style={{ fontSize: '0.6rem', color: 'var(--text-dim)', margin: 0 }}>SOURCE LAT/LON</label>
                            <button type="button" onClick={() => handleGetCoordinates('source')} style={{ fontSize: '0.6rem', padding: '2px 6px', background: 'var(--accent-gold)', color: '#000', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>FETCH LOC</button>
                        </div>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <input type="text" className="premium-input" style={{ fontSize: '0.7rem', padding: '0.4rem' }} value={newRide.source_lat || ''} onChange={e => setNewRide({...newRide, source_lat: e.target.value})} placeholder="Lat" />
                          <input type="text" className="premium-input" style={{ fontSize: '0.7rem', padding: '0.4rem' }} value={newRide.source_lon || ''} onChange={e => setNewRide({...newRide, source_lon: e.target.value})} placeholder="Lon" />
                        </div>
                    </div>
                    <div className="input-group-premium">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '4px' }}>
                            <label className="form-label-premium" style={{ fontSize: '0.6rem', color: 'var(--text-dim)', margin: 0 }}>DEST LAT/LON</label>
                            <button type="button" onClick={() => handleGetCoordinates('destination')} style={{ fontSize: '0.6rem', padding: '2px 6px', background: 'var(--accent-gold)', color: '#000', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>FETCH LOC</button>
                        </div>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <input type="text" className="premium-input" style={{ fontSize: '0.7rem', padding: '0.4rem' }} value={newRide.dest_lat || ''} onChange={e => setNewRide({...newRide, dest_lat: e.target.value})} placeholder="Lat" />
                          <input type="text" className="premium-input" style={{ fontSize: '0.7rem', padding: '0.4rem' }} value={newRide.dest_lon || ''} onChange={e => setNewRide({...newRide, dest_lon: e.target.value})} placeholder="Lon" />
                        </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
                    <div style={{ padding: '0.75rem 1.5rem', background: 'rgba(212, 175, 55, 0.05)', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', gap: '8px', border: '1px solid rgba(212, 175, 55, 0.2)' }}>
                        <MapPin size={16} color="var(--accent-gold)" />
                        <span style={{ fontSize: '0.75rem', fontWeight: '800', color: 'var(--text-dim)', letterSpacing: '0.05em' }}>CALCULATED DISTANCE:</span>
                        <span style={{ fontSize: '1.2rem', fontWeight: '900', color: 'var(--accent-gold)' }}>
                            {(() => {
                                const dist = calculateDistance(newRide.source_lat, newRide.source_lon, newRide.dest_lat, newRide.dest_lon);
                                return dist > 0 ? `${dist} km` : '---';
                            })()}
                        </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex' }}>
                    <button type="submit" className="btn btn-gold" style={{ width: '100%', padding: '0.9rem', borderRadius: '10px', fontSize: '0.95rem', fontWeight: '900', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                        <Plus size={18} /> Add Ride
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>

    {/* Update Profile Modal */}
    {showUpdateProfile && (
      <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(10px)', zIndex: 9999 }}>
        <div className="glass-panel modal-content" style={{ padding: '2.5rem', width: '500px', background: '#080808', borderRadius: '20px', border: '1px solid var(--accent-gold)' }}>
          <header style={{ marginBottom: '2rem' }}>
            <h2 style={{ color: 'var(--accent-gold)' }}>Update Pilot Credentials</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>These details will be used for your ride listings.</p>
          </header>
          <form onSubmit={handleUpdateProfile}>
            <div style={{ display: 'grid', gap: '1.2rem' }}>
              <div>
                <label style={{ fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', display: 'block', marginBottom: '0.5rem' }}>PHONE NUMBER</label>
                <input type="text" className="premium-input" value={profileForm.phone} onChange={e => setProfileForm({...profileForm, phone: e.target.value})} required />
              </div>
              <div>
                <label style={{ fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', display: 'block', marginBottom: '0.5rem' }}>VEHICLE MODEL</label>
                <input type="text" className="premium-input" value={profileForm.vehicle} onChange={e => setProfileForm({...profileForm, vehicle: e.target.value})} placeholder="e.g. Amaze, Swift" required />
              </div>
              <div>
                <label style={{ fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', display: 'block', marginBottom: '0.5rem' }}>VEHICLE NUMBER</label>
                <input type="text" className="premium-input" value={profileForm.vehicle_no} onChange={e => setProfileForm({...profileForm, vehicle_no: e.target.value})} placeholder="TN 01 AB 1234" required />
              </div>
              <div>
                <label style={{ fontSize: '0.65rem', fontWeight: '800', color: 'var(--text-dim)', display: 'block', marginBottom: '0.5rem' }}>SEATS CAPACITY</label>
                <input type="number" className="premium-input" value={profileForm.seats} onChange={e => setProfileForm({...profileForm, seats: e.target.value})} required />
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                <button type="submit" className="btn btn-gold" style={{ flex: 1, padding: '0.8rem' }}>Save & Sync</button>
                <button type="button" onClick={() => setShowUpdateProfile(false)} className="btn btn-outline" style={{ flex: 1 }}>Cancel</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    )}

    {/* OTP Modal */}
    {showOtpModal && (
      <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(10px)', zIndex: 9999 }}>
        <div className="glass-panel modal-content" style={{ padding: '2.5rem', width: '400px', background: '#080808', borderRadius: '20px', border: '1px solid var(--accent-gold)', position: 'relative' }}>
          <button 
              onClick={() => setShowOtpModal(false)}
              style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', transition: '0.2s' }}
              onMouseEnter={(e) => e.target.style.color = '#fff'}
              onMouseLeave={(e) => e.target.style.color = 'rgba(255,255,255,0.4)'}
          >
              <X size={20} />
          </button>
          
          <header style={{ marginBottom: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: 'var(--accent-gold)', marginBottom: '0.5rem' }}>Verify OTP</h2>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Ask the passenger for the 4-digit OTP to start the ride safely.</p>
          </header>
          
          <form onSubmit={handleStartRide}>
            <div style={{ marginBottom: '1.5rem' }}>
              <input 
                type="text" 
                className="premium-input" 
                style={{ textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5em', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '10px', padding: '1rem', width: '100%' }}
                value={otpInput} 
                onChange={e => setOtpInput(e.target.value)} 
                placeholder="0000"
                maxLength="4"
                required 
              />
            </div>
            <button type="submit" className="btn btn-gold" style={{ width: '100%', padding: '1rem', fontSize: '1rem', fontWeight: '800', borderRadius: '10px' }}>
              Verify & Start Ride
            </button>
          </form>
        </div>
      </div>
    )}
    </>
  );
};

export default DriverDashboard;
