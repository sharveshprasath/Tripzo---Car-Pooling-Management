import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, 
  MapPin, 
  Calendar, 
  User as UserIcon, 
  LogOut, 
  Car, 
  Clock, 
  CheckCircle2, 
  CircleDot,
  X,
  Users,
  Navigation,
  Compass,
  CreditCard,
  ShieldCheck,
  Settings,
  Bell,
  Heart
} from 'lucide-react';
import axios from 'axios';

axios.defaults.withCredentials = true;
const API_BASE = "http://localhost:5000";

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  try {
    lat1 = parseFloat(lat1); lon1 = parseFloat(lon1);
    lat2 = parseFloat(lat2); lon2 = parseFloat(lon2);
    if (isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) return 0.0;
    if (lat1 === 0 || lon1 === 0 || lat2 === 0 || lon2 === 0) return 0.0;
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    // Apply 1.35x multiplier to approximate road winding vs straight-line crow-flies
    const dist = (R * c) * 1.35;
    return parseFloat(dist.toFixed(1));
  } catch (e) { return 0.0; }
};

const LocationAutocomplete = ({ placeholder, label, initialValue, onSelect, onReset }) => {
   const [query, setQuery] = useState(initialValue || '');
   const [suggestions, setSuggestions] = useState([]);
   const [isOpen, setIsOpen] = useState(false);
   const [loading, setLoading] = useState(false);

   useEffect(() => { setQuery(initialValue || ''); }, [initialValue]);

   const fetchSuggestions = async (searchText) => {
      setQuery(searchText);
      if (onSelect) onSelect(searchText, null, null);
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
            // Auto-capture the top guess so non-clickers still get coordinates!
            if (res.data.length > 0 && onSelect) {
                onSelect(searchText, res.data[0].lat, res.data[0].lon);
            }
            setIsOpen(true);
         } else {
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
             <input type="text" className="form-input" style={{ width: '100%', padding: '0.8rem', borderRadius: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }} placeholder={placeholder} value={query} onChange={(e) => fetchSuggestions(e.target.value)} onFocus={() => suggestions.length > 0 && setIsOpen(true)} onBlur={() => setTimeout(() => setIsOpen(false), 200)} required />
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

const UserDashboard = () => {
  const [data, setData] = useState({ name: '', rides: [], bookings: [] });
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedRide, setSelectedRide] = useState(null);
  const [selectedRideInfo, setSelectedRideInfo] = useState(null);
  const [currentTab, setCurrentTab] = useState('overview');
  const [searchCoords, setSearchCoords] = useState(null);
  const [isMagicSearching, setIsMagicSearching] = useState(false);
  const [bookingDetails, setBookingDetails] = useState({
    seats: '1', male: '0', female: '0', place: '', user_lat: '0', user_lon: '0', dropoff_place: '', dropoff_lat: '0', dropoff_lon: '0'
  });
  const [selectedBooking, setSelectedBooking] = useState(null);
  
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [ratingVal, setRatingVal] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('online');
  const [driverReviews, setDriverReviews] = useState(null);
  const [showReviewsModal, setShowReviewsModal] = useState(false);
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
  const [cardInfo, setCardInfo] = useState({ number: '', expiry: '', cvv: '' });
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [seenBookingIds, setSeenBookingIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('passenger_seen_booking_ids') || '[]'); } catch { return []; }
  });
  const [deletedBookingKeys, setDeletedBookingKeys] = useState(() => {
    try { return JSON.parse(localStorage.getItem('passenger_deleted_booking_keys') || '[]'); } catch { return []; }
  });

  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await axios.get(`${API_BASE}/api/logout`);
      navigate('/login');
    } catch (err) {
      console.error("Logout failed", err);
      // Even if API fails, clear local view and go to login
      navigate('/login');
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 8000); // 8s polling to keep UI updated
    return () => clearInterval(interval);
  }, []);

  const handleProcessPayment = async (bookingId) => {
      if (paymentMethod === 'online' && (!cardInfo.number || !cardInfo.expiry || !cardInfo.cvv)) {
          alert('Please fill all card/UPI details.');
          return;
      }
      setIsProcessingPayment(true);
      try {
          await axios.post(`${API_BASE}/api/process_payment/${bookingId}`, { paymentMethod });
          setShowPaymentSuccess(true);
          setCardInfo({ number: '', expiry: '', cvv: '' });
          setTimeout(() => {
              setShowPaymentSuccess(false);
              fetchDashboardData();
          }, 2500);
      } catch(e) {
          alert('Payment Check Failed');
      } finally {
          setIsProcessingPayment(false);
      }
  };

  const fetchDriverReviews = async (driverId) => {
      try {
          const res = await axios.get(`${API_BASE}/api/driver_reviews/${driverId}`);
          setDriverReviews(res.data.reviews || []);
          setShowReviewsModal(true);
      } catch(e) {
          alert("Failed to retrieve driver rating history.");
      }
  };

  const handleSubmitFeedback = async (bookingId) => {
      try {
          await axios.post(`${API_BASE}/api/submit_feedback/${bookingId}`, { rating: ratingVal, feedback: feedbackText });
          setRatingVal(5); setFeedbackText('');
          fetchDashboardData();
      } catch(e) {
          alert('Feedback System Error');
      }
  };

  const pendingPaymentBooking = data.bookings?.find(b => b.status?.toLowerCase() === 'completed' && (!b.payment_status || b.payment_status.toLowerCase() === 'unpaid') && !showPaymentSuccess);
  const pendingFeedbackBooking = data.bookings?.find(b => b.status?.toLowerCase() === 'completed' && b.payment_status?.toLowerCase() === 'paid' && b.rating == null && !showPaymentSuccess);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchTerm.trim().length > 3) {
        setIsMagicSearching(true);
        try {
          const res = await axios.post(`${API_BASE}/api/search_location`, { query: searchTerm });
          if (Array.isArray(res.data) && res.data[0]) {
            setSearchCoords({ lat: Number(res.data[0].lat), lon: Number(res.data[0].lon) });
          } else {
            setSearchCoords(null);
          }
        } catch (e) {
          setSearchCoords(null);
        } finally {
          setIsMagicSearching(false);
        }
      } else {
        setSearchCoords(null);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get(`${API_BASE}/api/user_dashboard`);
      setData(response.data);
    } catch (err) {
      if (err.response?.status === 401) navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  const [isBooking, setIsBooking] = useState(false);

  const handleBookRide = async (e) => {
    e.preventDefault();
    
    if (!bookingDetails.place?.trim()) {
      alert("Please specify your Pickup Point.");
      return;
    }
    if (!bookingDetails.dropoff_place?.trim()) {
      alert("Please specify your Drop-off Point.");
      return;
    }

    const maleCount = parseInt(bookingDetails.male) || 0;
    const femaleCount = parseInt(bookingDetails.female) || 0;
    const totalSeats = maleCount + femaleCount;

    if (totalSeats === 0) {
      alert("Please select at least 1 passenger (Male or Female).");
      return;
    }

    const effectiveLat1 = (bookingDetails.user_lat && bookingDetails.user_lat !== '0') ? bookingDetails.user_lat : selectedRide.source_lat;
    const effectiveLon1 = (bookingDetails.user_lon && bookingDetails.user_lon !== '0') ? bookingDetails.user_lon : selectedRide.source_lon;
    const effectiveLat2 = (bookingDetails.dropoff_lat && bookingDetails.dropoff_lat !== '0') ? bookingDetails.dropoff_lat : selectedRide.dest_lat;
    const effectiveLon2 = (bookingDetails.dropoff_lon && bookingDetails.dropoff_lon !== '0') ? bookingDetails.dropoff_lon : selectedRide.dest_lon;

    const passengerDistance = calculateDistance(effectiveLat1, effectiveLon1, effectiveLat2, effectiveLon2);

    setIsBooking(true);
    try {
      await axios.post(`${API_BASE}/api/book_ride/${selectedRide.id}`, new URLSearchParams({
        ...bookingDetails,
        seats: String(totalSeats),
        passenger_distance: passengerDistance
      }), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      setSelectedRide(null);
      fetchDashboardData();
      setCurrentTab('bookings'); // Switch to bookings after booking
      alert("Booking Request Sent Successfully!");
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.response?.data || "Booking failed";
      alert(errorMsg);
    } finally {
      setIsBooking(false);
    }
  };

  const filteredRides = data.rides.filter(ride => {
    const term = searchTerm.toLowerCase();
    const stringMatch = ride.source.toLowerCase().includes(term) ||
                        ride.destination.toLowerCase().includes(term);
    
    if (stringMatch) return true;

    if (searchCoords && ride.source_lat && ride.dest_lat) {
        const d1 = calculateDistance(ride.source_lat, ride.source_lon, searchCoords.lat, searchCoords.lon);
        const d2 = calculateDistance(searchCoords.lat, searchCoords.lon, ride.dest_lat, ride.dest_lon);
        const dTotal = calculateDistance(ride.source_lat, ride.source_lon, ride.dest_lat, ride.dest_lon);
        
        // Match if the search coordinate is within the route (with 20% tolerance for non-straight roads)
        if (d1 + d2 <= dTotal * 1.20) return true;
    }
    return false;
  });

  if (loading) return <div className="loading-screen">Preparing your luxury experience...</div>;

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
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
                <div className="profile-avatar" style={{ background: '#3b82f6', color: '#fff' }}>
                    {data.name?.[0]?.toUpperCase() || 'P'}
                </div>
                <div className="profile-info">
                    <span className="name">{data.name}</span>
                    <span className="role" style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>PASSENGER</span>
                </div>
            </div>
        </div>
        
        <nav className="sidebar-nav">
          <button className={`nav-item ${currentTab === 'overview' ? 'active' : ''}`} onClick={() => setCurrentTab('overview')}>
            <Compass size={20} /> Overview
          </button>
          <button className={`nav-item ${currentTab === 'browse' ? 'active' : ''}`} onClick={() => setCurrentTab('browse')}>
            <Navigation size={20} /> Browse Rides
          </button>
          <button className={`nav-item ${currentTab === 'bookings' ? 'active' : ''}`} onClick={() => setCurrentTab('bookings')}>
            <Clock size={20} /> My Bookings
          </button>
          <button className={`nav-item ${currentTab === 'profile' ? 'active' : ''}`} onClick={() => setCurrentTab('profile')}>
            <UserIcon size={20} /> My Profile
          </button>
        </nav>

        <div className="sidebar-footer" style={{ marginTop: 'auto', padding: '1rem', borderTop: '1px solid rgba(255,255,255,0.03)' }}>
          <button className="logout-btn" onClick={handleLogout} style={{ fontSize: '0.9rem', color: '#ff4444', marginLeft: '-5px' }}>
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="dashboard-main">
        
        {/* TAB: OVERVIEW */}
        {currentTab === 'overview' && (
          <div className="premium-tab-container">
            <header className="content-header" style={{ marginBottom: '3rem' }}>
              <div>
                <span className="section-label-premium">Intelligence</span>
                <h1 style={{ fontSize: '1.8rem', fontWeight: '800' }}>Your Journey Stats</h1>
                <p style={{ color: 'var(--text-muted)' }}>Real-time telemetry of your platform activity.</p>
              </div>
              {/* Bell notification panel */}
              <div style={{ position: 'relative' }}>
                <button
                  onClick={() => setShowNotifPanel(prev => !prev)}
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '50%', width: '42px', height: '42px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: data.bookings?.filter(b => !seenBookingIds.includes(`${b.id}_${b.status}`)).length > 0 ? 'var(--accent-gold)' : 'rgba(255,255,255,0.4)', transition: '0.2s' }}
                >
                  <Bell size={18} />
                </button>
                {data.bookings?.filter(b => !seenBookingIds.includes(`${b.id}_${b.status}`)).length > 0 && (
                  <span style={{ position: 'absolute', top: '-4px', right: '-4px', background: 'var(--accent-gold)', color: '#000', borderRadius: '999px', width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', fontWeight: '900' }}>
                    {data.bookings.filter(b => !seenBookingIds.includes(`${b.id}_${b.status}`)).length}
                  </span>
                )}
                {showNotifPanel && (
                  <div style={{ position: 'absolute', top: '50px', right: 0, width: '340px', background: '#0e0e0e', border: '1px solid rgba(212,175,55,0.2)', borderRadius: '16px', boxShadow: '0 20px 50px rgba(0,0,0,0.5)', zIndex: 9999, overflow: 'hidden' }}>
                    <div style={{ padding: '0.875rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: '800', fontSize: '0.85rem' }}>Ride Notifications</span>
                      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                        <button onClick={() => {
                          const allKeys = data.bookings.map(b => `${b.id}_${b.status}`);
                          const n = [...new Set([...seenBookingIds, ...allKeys])];
                          setSeenBookingIds(n);
                          localStorage.setItem('passenger_seen_booking_ids', JSON.stringify(n));
                        }} style={{ background: 'transparent', border: 'none', color: 'var(--accent-gold)', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer', whiteSpace: 'nowrap' }}>Mark all read</button>
                        <button onClick={() => {
                          const allKeys = data.bookings.map(b => `${b.id}_${b.status}`);
                          const n = [...new Set([...deletedBookingKeys, ...allKeys])];
                          setDeletedBookingKeys(n);
                          localStorage.setItem('passenger_deleted_booking_keys', JSON.stringify(n));
                        }} style={{ background: 'transparent', border: 'none', color: '#ef4444', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer', whiteSpace: 'nowrap' }}>Delete All</button>
                        <button onClick={() => setShowNotifPanel(false)} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.3)', cursor: 'pointer', lineHeight: 1 }}><X size={14}/></button>
                      </div>
                    </div>
                    <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
                      {(() => {
                        const visible = [...data.bookings].reverse().filter(b => !deletedBookingKeys.includes(`${b.id}_${b.status}`));
                        return visible.length > 0 ? visible.map((b, i) => {
                          const key = `${b.id}_${b.status}`;
                          const isNew = !seenBookingIds.includes(key);
                          const statusLabel = b.status?.toLowerCase() === 'accepted' ? '✅ Booking Accepted' : b.status?.toLowerCase() === 'rejected' ? '❌ Booking Rejected' : b.status?.toLowerCase() === 'completed' ? '🏁 Ride Completed' : '🕐 Pending Approval';
                          return (
                            <div key={i} style={{ padding: '0.9rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.04)', background: isNew ? 'rgba(212,175,55,0.05)' : 'transparent', transition: '0.2s', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: isNew ? 'var(--accent-gold)' : 'transparent', border: isNew ? 'none' : '1px solid rgba(255,255,255,0.15)', marginTop: '5px', flexShrink: 0 }} />
                              <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => {
                                const newSeen = [...new Set([...seenBookingIds, key])];
                                setSeenBookingIds(newSeen);
                                localStorage.setItem('passenger_seen_booking_ids', JSON.stringify(newSeen));
                                setCurrentTab('bookings');
                                setShowNotifPanel(false);
                              }}>
                                <div style={{ fontSize: '0.82rem', fontWeight: isNew ? '700' : '500', color: isNew ? '#fff' : 'rgba(255,255,255,0.6)', marginBottom: '2px' }}>{statusLabel}</div>
                                <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>{b.source?.split(',')[0]} → {b.destination?.split(',')[0]}</div>
                                <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.2)', marginTop: '3px' }}>Pilot: {b.driver_name}</div>
                              </div>
                              <button onClick={(e) => {
                                e.stopPropagation();
                                const n = [...new Set([...deletedBookingKeys, key])];
                                setDeletedBookingKeys(n);
                                localStorage.setItem('passenger_deleted_booking_keys', JSON.stringify(n));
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
            </header>

            <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem', marginBottom: '3rem' }}>
              <div className="glass-panel" style={{ padding: '1.25rem 1.75rem', borderBottom: '3px solid #3b82f6', background: 'rgba(255,255,255,0.01)', borderRadius: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <div style={{ width: '56px', height: '56px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3b82f6' }}><Clock size={26} /></div>
                  <div>
                    <div style={{ color: 'var(--text-dim)', fontSize: '0.72rem', fontWeight: '800', letterSpacing: '0.12em', marginBottom: '4px' }}>MY BOOKINGS</div>
                    <div style={{ fontSize: '2.2rem', fontWeight: '900' }}>{data.bookings.length}</div>
                  </div>
                </div>
              </div>

              <div className="glass-panel" style={{ padding: '1.25rem 1.75rem', borderBottom: '3px solid #10b981', background: 'rgba(255,255,255,0.01)', borderRadius: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <div style={{ width: '56px', height: '56px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10b981' }}><Navigation size={26} /></div>
                  <div>
                    <div style={{ color: 'var(--text-dim)', fontSize: '0.72rem', fontWeight: '800', letterSpacing: '0.12em', marginBottom: '4px' }}>AVAILABLE RIDES</div>
                    <div style={{ fontSize: '2.2rem', fontWeight: '900' }}>{data.rides.length}</div>
                  </div>
                </div>
              </div>

              <div className="stats-panel glass-panel" style={{ padding: '1.25rem 1.75rem', borderBottom: '3px solid var(--accent-gold)', background: 'rgba(255,255,255,0.01)', borderRadius: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <div style={{ width: '56px', height: '56px', background: 'rgba(212, 175, 55, 0.1)', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-gold)' }}><ShieldCheck size={26} /></div>
                  <div>
                    <div style={{ color: 'var(--text-dim)', fontSize: '0.72rem', fontWeight: '800', letterSpacing: '0.12em', marginBottom: '4px' }}>ACCOUNT STATUS</div>
                    <div style={{ fontSize: '2.2rem', fontWeight: '900', color: 'var(--accent-gold)' }}>Premium</div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>
                <Compass size={40} style={{ color: 'var(--accent-gold)', marginBottom: '1.5rem' }} />
                <h3 style={{ marginBottom: '0.5rem' }}>Ready for a new voyage?</h3>
                <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Search for premium routes and secure your seat in seconds.</p>
                <button className="btn btn-gold" onClick={() => setCurrentTab('browse')}>Search Rides Now</button>
            </div>
          </div>
        )}

        {/* TAB: BROWSE RIDES */}
        {currentTab === 'browse' && (
          <div className="premium-tab-container">
            <header className="content-header" style={{ marginBottom: '2rem' }}>
              <div>
                <span className="section-label-premium">Discovery</span>
                <h1 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '0.4rem' }}>Find your journey</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Exclusive rides tailored for your comfort.</p>
              </div>
              
              <div className="search-bar">
                <Search size={18} className="search-icon" />
                <input 
                  type="text" 
                  placeholder="Search destination or route..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {isMagicSearching && (
                    <div style={{ position: 'absolute', right: '15px', color: 'var(--accent-gold)', fontSize: '0.65rem', fontWeight: '800', animation: 'pulse 1.5s infinite' }}>
                        DRIVING SYNC...
                    </div>
                )}
              </div>
            </header>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '800' }}>
                    {searchCoords ? "Rides along your route" : "All Rides"} ({filteredRides.length})
                </h2>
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
                    <th style={{ textAlign: 'right' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRides.map((ride, index) => (
                    <tr key={ride.id}
                      onClick={() => setSelectedRideInfo(ride)}
                      style={{ cursor: 'pointer', transition: 'background 0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td><span className="index-col">{index + 1}</span></td>
                      <td style={{ fontWeight: '700' }}>{ride.source.split(',')[0].toLowerCase()}</td>
                      <td style={{ fontWeight: '700' }}>{ride.destination.split(',')[0].toLowerCase()}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{ride.date?.split('T')[0]}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{ride.time?.split(':').slice(0, 2).join(':')}</td>
                      <td>
                        <span className="seats-badge">{ride.seats} Available</span>
                        {ride.booked_seats > 0 && (
                          <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', marginTop: '4px', fontWeight: '700' }}>
                             Occupied: {ride.booked_male}M, {ride.booked_female}F
                          </div>
                        )}
                      </td>
                      <td className="premium-price-tag">₹{ride.price}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn btn-gold" onClick={(e) => { e.stopPropagation(); setSelectedRide(ride); }} style={{ padding: '0.6rem 1.2rem', fontSize: '0.8rem', borderRadius: '10px' }}>
                          Book Request
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredRides.length === 0 && (
                     <tr>
                        <td colSpan="9" style={{ padding: '4rem', textAlign: 'center' }}>
                           <div style={{ opacity: 0.2, marginBottom: '1.5rem' }}><Compass size={64} style={{ margin: '0 auto' }} /></div>
                           <h4>No routes found</h4>
                           <p style={{ maxWidth: '300px', margin: '0.5rem auto' }}>Adjust your search or check back soon for new premium routes.</p>
                        </td>
                     </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: MY BOOKINGS */}
        {currentTab === 'bookings' && (
          <div className="premium-tab-container">
            <header className="content-header" style={{ marginBottom: '2rem' }}>
                <div>
                    <span className="section-label-premium">Activity</span>
                    <h1>Your Reservations</h1>
                    <p style={{ color: 'var(--text-muted)' }}>Tracking your active and past premium travels.</p>
                </div>
            </header>

            <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
              <table className="premium-table">
                <thead>
                  <tr>
                    <th style={{ width: '60px' }}>#</th>
                    <th>ROUTE DETAILS</th>
                    <th>STATUS</th>
                    <th style={{ textAlign: 'right' }}>AMOUNT</th>
                    <th style={{ textAlign: 'center' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {data.bookings.map((booking, index) => (
                    <tr key={booking.id} style={{ cursor: 'pointer', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'} onClick={() => setSelectedBooking(booking)}>
                      <td><span className="index-col">{index + 1}</span></td>
                      <td>
                        <div style={{ fontWeight: '800' }}>{booking.source.split(',')[0].toLowerCase()} → {booking.destination.split(',')[0].toLowerCase()}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '4px' }}> Pickup: {booking.user_place?.split(',')[0].toLowerCase() || 'Loc'} → Drop: {booking.dropoff_place?.split(',')[0].toLowerCase() || 'Loc'} </div>
                      </td>
                      <td>
                         <span className={`status-badge ${booking.status.toLowerCase()}`} style={{ fontWeight: '700', fontSize: '0.7rem' }}>
                            {booking.status.toUpperCase()}
                         </span>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: '800', color: 'var(--accent-gold)' }}>
                         ₹{(() => {
                            const base = (Number(booking.passenger_distance) || Number(booking.ride_distance)) * Number(booking.ride_price) * Number(booking.seats);
                            const count = Number(booking.total_booked_seats);
                            const multi = count >= 4 ? 0.50 : (count === 3 ? 0.60 : (count === 2 ? 0.75 : 1.0));
                            return Math.round(base * multi);
                         })() || '...'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                         <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                           <button className="btn btn-outline" style={{ fontSize: '0.7rem', padding: '0.4rem 0.8rem' }} onClick={(e) => { e.stopPropagation(); setSelectedBooking(booking); }}>View Details</button>
                         </div>
                      </td>
                    </tr>
                  ))}
                  {data.bookings.length === 0 && (
                    <tr>
                       <td colSpan="6" style={{ padding: '4rem', textAlign: 'center' }}>
                          <div style={{ opacity: 0.2, marginBottom: '1.5rem' }}><Clock size={64} style={{ margin: '0 auto' }} /></div>
                          <h4 style={{ color: '#fff' }}>No reservations found</h4>
                          <p style={{ margin: '0.5rem 0 2rem', color: 'var(--text-muted)' }}>You haven't booked any premium rides yet.</p>
                          <button className="btn btn-gold" onClick={() => setCurrentTab('browse')}>Find a Ride</button>
                       </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: PROFILE */}
        {currentTab === 'profile' && (
          <div className="premium-tab-container">
            <header className="content-header">
                <div>
                    <span className="section-label-premium">Identity</span>
                    <h1>Your Settings</h1>
                    <p style={{ color: 'var(--text-muted)' }}>Manage your personal details and travel preferences.</p>
                </div>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2.5rem' }}>
                <div className="glass-panel">
                    <h3 style={{ marginBottom: '2.5rem' }}>Account Information</h3>
                    <div style={{ display: 'grid', gap: '1rem' }}>
                      <div>
                          <label className="form-label">FULL NAME</label>
                          <div className="form-input" style={{ background: 'transparent', borderBottomColor: 'rgba(255,255,255,0.05)', borderRadius: 0, paddingLeft: 0 }}>{data.name}</div>
                      </div>
                      <div>
                          <label className="form-label">IDENTITY TYPE</label>
                          <div className="form-input" style={{ background: 'transparent', borderBottomColor: 'rgba(255,255,255,0.05)', borderRadius: 0, paddingLeft: 0 }}>Passenger Member</div>
                      </div>
                      <button className="btn btn-outline" style={{ width: 'fit-content', marginTop: '1rem' }}>Edit Preferences</button>
                    </div>
                </div>

                <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ textAlign: 'center' }}>
                        <div className="profile-avatar" style={{ width: '80px', height: '80px', margin: '0 auto 1rem', fontSize: '2rem' }}>{data.name?.[0]?.toUpperCase()}</div>
                        <h4 style={{ fontSize: '1.25rem' }}>{data.name}</h4>
                        <p style={{ color: 'var(--accent-gold)', fontWeight: '700', fontSize: '0.8rem' }}>Gold Tier Member</p>
                    </div>
                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', fontSize: '0.9rem' }}>
                          <span style={{ color: 'var(--text-dim)' }}>Total Trips</span>
                          <span style={{ fontWeight: '700' }}>{data.bookings.length}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                          <span style={{ color: 'var(--text-dim)' }}>Member Since</span>
                          <span style={{ fontWeight: '700' }}>April 2024</span>
                        </div>
                    </div>
                </div>
            </div>
          </div>
        )}
      </main>

      {/* Booking Modal */}
      {selectedRide && (
        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.95)', backdropFilter: 'blur(20px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="glass-panel" style={{ width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto', border: '1px solid rgba(212, 175, 55, 0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2.5rem' }}>
              <h2 style={{ fontSize: '1.75rem', letterSpacing: '-0.05em' }}>Reserved Voyage</h2>
              <button onClick={() => setSelectedRide(null)} style={{ color: 'var(--text-dim)', background: 'transparent', border: 'none', cursor: 'pointer' }}><X /></button>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem 1.5rem', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.03)' }}>
                   <div style={{ fontSize: '0.65rem', color: 'var(--accent-gold)', textTransform: 'uppercase', fontWeight: '800', marginBottom: '0.5rem', letterSpacing: '0.1em' }}>Itinerary</div>
                   <div style={{ fontWeight: '800', fontSize: '1.1rem', marginBottom: '4px' }}>{selectedRide.source.split(',')[0]} → {selectedRide.destination.split(',')[0]}</div>
                   {selectedRide.booked_seats > 0 ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.7rem', color: 'var(--text-dim)' }}>
                         <Users size={12} />
                         <span>In ride: <strong>{selectedRide.booked_male}M, {selectedRide.booked_female}F</strong></span>
                      </div>
                   ) : (
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>First passenger!</div>
                   )}
                </div>

                <div style={{ background: 'rgba(59,130,246,0.05)', padding: '1.5rem', borderRadius: '16px', border: '1px solid rgba(59,130,246,0.1)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                   {/* Avatar + Name + Rating */}
                   <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ width: '48px', height: '48px', background: 'linear-gradient(135deg, #3b82f6, #2563eb)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900', fontSize: '1.2rem', color: '#fff', flexShrink: 0 }}>
                         {selectedRide.driver_name?.[0]?.toUpperCase() || 'D'}
                      </div>
                      <div style={{ flex: 1 }}>
                         <div style={{ fontWeight: '900', fontSize: '1rem', color: '#fff', marginBottom: '4px' }}>{selectedRide.driver_name}</div>
                         {selectedRide.driver_rating && (
                            <button type="button" onClick={() => fetchDriverReviews(selectedRide.driver_id)} style={{ background: 'rgba(212,175,55,0.15)', color: 'var(--accent-gold)', padding: '3px 10px', borderRadius: '6px', fontSize: '0.7rem', border: '1px solid rgba(212,175,55,0.3)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: '800' }}>
                               ✨ {Number(selectedRide.driver_rating).toFixed(1)} <span style={{ textDecoration: 'underline', opacity: 0.85 }}>Reviews</span>
                            </button>
                         )}
                      </div>
                   </div>

                   {/* Detail rows */}
                   <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', borderTop: '1px solid rgba(59,130,246,0.12)', paddingTop: '0.9rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                         <span style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.35)', fontWeight: '800', letterSpacing: '0.08em' }}>PHONE</span>
                         <span style={{ fontSize: '0.88rem', fontWeight: '700', color: '#fff' }}>{selectedRide.driver_phone || '—'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                         <span style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.35)', fontWeight: '800', letterSpacing: '0.08em' }}>MODEL</span>
                         <span style={{ fontSize: '0.88rem', fontWeight: '700', color: '#fff' }}>{selectedRide.vehicle || 'TBA'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                         <span style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.35)', fontWeight: '800', letterSpacing: '0.08em' }}>PLATE</span>
                         <span style={{ fontSize: '0.88rem', fontWeight: '800', color: 'var(--accent-gold)', letterSpacing: '0.06em' }}>{selectedRide.vehicle_no || 'TBA'}</span>
                      </div>
                   </div>
                </div>
            </div>

            <form onSubmit={handleBookRide}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                  <div style={{ position: 'relative' }}>
                      <LocationAutocomplete 
                          label="SPECIFIC PICKUP POINT" 
                          placeholder="e.g. South Terminal..." 
                          initialValue={bookingDetails.place} 
                          onSelect={(name, lat, lon) => setBookingDetails(prev => ({...prev, place: name, user_lat: lat || '0', user_lon: lon || '0'}))} 
                          onReset={() => setBookingDetails(prev => ({...prev, place: '', user_lat: '0', user_lon: '0'}))} 
                      />
                  </div>
                  <div style={{ position: 'relative' }}>
                      <LocationAutocomplete 
                          label="SPECIFIC DROP-OFF POINT" 
                          placeholder="e.g. Grand Hotel..." 
                          initialValue={bookingDetails.dropoff_place} 
                          onSelect={(name, lat, lon) => setBookingDetails(prev => ({...prev, dropoff_place: name, dropoff_lat: lat || '0', dropoff_lon: lon || '0'}))} 
                          onReset={() => setBookingDetails(prev => ({...prev, dropoff_place: '', dropoff_lat: '0', dropoff_lon: '0'}))} 
                      />
                  </div>
              </div>

              <div style={{ padding: '0.75rem 1.25rem', background: 'var(--surface-2)', borderRadius: '16px', marginBottom: '1.5rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', alignItems: 'center' }}>
                      <div style={{ textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.05)' }}>
                          <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', fontWeight: '800', marginBottom: '0.5rem' }}>TOTAL SEATS</div>
                          <div style={{ fontSize: '1.8rem', fontWeight: '900', color: '#fff' }}>{parseInt(bookingDetails.male || 0) + parseInt(bookingDetails.female || 0)}</div>
                      </div>
                      <div style={{ textAlign: 'center', borderRight: '1px solid rgba(255,255,255,0.05)' }}>
                          <div style={{ fontSize: '0.65rem', color: 'var(--text-dim)', fontWeight: '800', marginBottom: '0.5rem' }}>DISTANCE</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#10b981' }}>
                              {(() => {
                                  const effectiveLat1 = (bookingDetails.user_lat && bookingDetails.user_lat !== '0') ? bookingDetails.user_lat : selectedRide.source_lat;
                                  const effectiveLon1 = (bookingDetails.user_lon && bookingDetails.user_lon !== '0') ? bookingDetails.user_lon : selectedRide.source_lon;
                                  const effectiveLat2 = (bookingDetails.dropoff_lat && bookingDetails.dropoff_lat !== '0') ? bookingDetails.dropoff_lat : selectedRide.dest_lat;
                                  const effectiveLon2 = (bookingDetails.dropoff_lon && bookingDetails.dropoff_lon !== '0') ? bookingDetails.dropoff_lon : selectedRide.dest_lon;
                                  
                                  let dist = calculateDistance(effectiveLat1, effectiveLon1, effectiveLat2, effectiveLon2);
                                  if (dist <= 0) dist = Number(selectedRide.distance || 0);
                                  return dist > 0 ? `${dist} km` : '---';
                              })()}
                          </div>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: '0.65rem', color: 'var(--accent-gold)', fontWeight: '800', marginBottom: '0.5rem' }}>ESTIMATION</div>
                          <div style={{ fontSize: '1.8rem', fontWeight: '900', color: 'var(--accent-gold)' }}>
                              {(() => {
                                  const effectiveLat1 = (bookingDetails.user_lat && bookingDetails.user_lat !== '0') ? bookingDetails.user_lat : selectedRide.source_lat;
                                  const effectiveLon1 = (bookingDetails.user_lon && bookingDetails.user_lon !== '0') ? bookingDetails.user_lon : selectedRide.source_lon;
                                  const effectiveLat2 = (bookingDetails.dropoff_lat && bookingDetails.dropoff_lat !== '0') ? bookingDetails.dropoff_lat : selectedRide.dest_lat;
                                  const effectiveLon2 = (bookingDetails.dropoff_lon && bookingDetails.dropoff_lon !== '0') ? bookingDetails.dropoff_lon : selectedRide.dest_lon;
                                  
                                  const mySeats = parseInt(bookingDetails.male || 0) + parseInt(bookingDetails.female || 0);
                                  let dist = calculateDistance(effectiveLat1, effectiveLon1, effectiveLat2, effectiveLon2);
                                  if (dist <= 0) dist = Number(selectedRide.distance || 0);
                                  
                                  if (dist <= 0) return '---';
                                  if (mySeats === 0) return '₹0';
                                  
                                  const baseFare = dist * Number(selectedRide.price || 0) * mySeats;
                                  const totalFilled = Number(selectedRide.booked_seats || 0) + mySeats;
                                  const multiplier = totalFilled >= 4 ? 0.50 : (totalFilled === 3 ? 0.60 : (totalFilled === 2 ? 0.75 : 1.0));
                                  return '₹' + Math.round(baseFare * multiplier);
                              })()}
                          </div>
                      </div>
                  </div>
                    <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)', fontSize: '0.7rem', color: 'var(--text-dim)', textAlign: 'center', display: 'flex', justifyContent: 'center', gap: '4px' }}>
                     Calculated using specific travel distance. <strong style={{ color: 'var(--accent-gold)' }}>Carpool Tier Discount Applied!</strong>
                  </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                <div>
                  <label className="form-label">MALE PASSENGERS</label>
                  <input type="number" className="form-input" min="0" value={bookingDetails.male} onChange={(e) => setBookingDetails({...bookingDetails, male: e.target.value})} />
                </div>
                <div>
                  <label className="form-label">FEMALE PASSENGERS</label>
                  <input type="number" className="form-input" min="0" value={bookingDetails.female} onChange={(e) => setBookingDetails({...bookingDetails, female: e.target.value})} />
                </div>
              </div>

              <button type="submit" className="btn btn-gold" disabled={isBooking} style={{ width: '100%', padding: '1rem', borderRadius: '12px', fontSize: '1.05rem', fontWeight: '800', opacity: isBooking ? 0.6 : 1, cursor: isBooking ? 'not-allowed' : 'pointer' }}>
                {isBooking ? 'Processing Reservation...' : 'Confirm Voyage Booking'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div onClick={() => setSelectedBooking(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(10px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: '700px', background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)', borderRadius: '20px', border: '1px solid rgba(212,175,55,0.25)', boxShadow: '0 30px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.03)', padding: '1.5rem', overflow: 'hidden' }}>
            
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ fontSize: '0.65rem', color: 'var(--accent-gold)', fontWeight: '800', letterSpacing: '0.12em', marginBottom: '2px' }}>BOOKING #{selectedBooking.id}</div>
                <div style={{ fontSize: '1.2rem', fontWeight: '900' }}>{selectedBooking.source?.split(',')[0]} → {selectedBooking.destination?.split(',')[0]}</div>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <span className={`status-badge ${selectedBooking.status.toLowerCase()}`} style={{ fontWeight: '800', fontSize: '0.7rem' }}>{selectedBooking.status.toUpperCase()}</span>
                <button onClick={() => setSelectedBooking(null)} style={{ color: 'rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.05)', border: 'none', cursor: 'pointer', borderRadius: '8px', padding: '6px', display: 'flex', alignItems: 'center' }}><X size={16} /></button>
              </div>
            </div>

            {/* Two-column body */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>

              {/* LEFT: Driver + Vehicle */}
              <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '14px', padding: '1rem', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '0.6rem', color: 'var(--accent-gold)', fontWeight: '800', letterSpacing: '0.12em', marginBottom: '0.75rem' }}>DRIVER DETAILS</div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
                  <div style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, var(--accent-gold), #b8860b)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900', fontSize: '0.9rem', color: '#000', flexShrink: 0 }}>{selectedBooking.driver_name?.[0]?.toUpperCase() || 'D'}</div>
                  <div>
                    <div style={{ fontWeight: '800', fontSize: '0.9rem' }}>{selectedBooking.driver_name || 'Pilot'}</div>
                    <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)' }}>{selectedBooking.driver_phone || 'Number unavailable'}</div>
                  </div>
                </div>
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.75rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <div>
                    <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', fontWeight: '700', marginBottom: '2px' }}>VEHICLE</div>
                    <div style={{ fontWeight: '800', fontSize: '0.82rem' }}>{selectedBooking.vehicle || '—'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', fontWeight: '700', marginBottom: '2px' }}>PLATE</div>
                    <div style={{ fontWeight: '800', fontSize: '0.82rem', color: 'var(--accent-gold)' }}>{selectedBooking.vehicle_no || 'TBA'}</div>
                  </div>
                </div>
              </div>

              {/* RIGHT: Itinerary */}
              <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '14px', padding: '1rem', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ fontSize: '0.6rem', color: 'var(--accent-gold)', fontWeight: '800', letterSpacing: '0.12em', marginBottom: '0.75rem' }}>ITINERARY</div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
                    <div style={{ color: '#10b981', marginTop: '2px', flexShrink: 0 }}><MapPin size={13} /></div>
                    <div>
                      <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', fontWeight: '700' }}>RIDE FROM</div>
                      <div style={{ fontWeight: '700', fontSize: '0.82rem' }}>{selectedBooking.source?.split(',')[0]}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--accent-gold)', marginTop: '2px' }}>↳ Your pickup: {selectedBooking.user_place?.split(',')[0] || 'Same'}</div>
                    </div>
                  </div>
                  
                  {/* Distance band */}
                  <div style={{ marginLeft: '6px', padding: '0.4rem 0.6rem', background: 'rgba(212,175,55,0.06)', borderRadius: '8px', border: '1px solid rgba(212,175,55,0.1)', borderLeft: '2px solid rgba(212,175,55,0.4)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.35)', fontWeight: '700', letterSpacing: '0.08em' }}>FULL RIDE</div>
                        <div style={{ fontSize: '0.82rem', fontWeight: '900', color: '#fff' }}>{Number(selectedBooking.ride_distance || 0).toFixed(1)} km</div>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.2)' }}>|</div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '0.55rem', color: 'rgba(255,255,255,0.35)', fontWeight: '700', letterSpacing: '0.08em' }}>YOUR TRAVEL</div>
                        <div style={{ fontSize: '0.82rem', fontWeight: '900', color: 'var(--accent-gold)' }}>
                          {Number(selectedBooking.passenger_distance) > 0
                            ? Number(selectedBooking.passenger_distance).toFixed(1)
                            : Number(selectedBooking.ride_distance || 0).toFixed(1)} km
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
                    <div style={{ color: '#ef4444', marginTop: '2px', flexShrink: 0 }}><MapPin size={13} /></div>
                    <div>
                      <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', fontWeight: '700' }}>RIDE TO</div>
                      <div style={{ fontWeight: '700', fontSize: '0.82rem' }}>{selectedBooking.destination?.split(',')[0]}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--accent-gold)', marginTop: '2px' }}>↳ Your drop: {selectedBooking.dropoff_place?.split(',')[0] || 'Same'}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom bar: Date, Time, Passengers, OTP/Track */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255,255,255,0.04)', borderRadius: '12px', padding: '0.8rem 1.2rem', border: '1px solid rgba(255,255,255,0.06)', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', fontWeight: '700' }}>DATE</div>
                  <div style={{ fontWeight: '800', fontSize: '0.85rem' }}>{selectedBooking.date?.split('T')[0]}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', fontWeight: '700' }}>TIME</div>
                  <div style={{ fontWeight: '800', fontSize: '0.85rem', color: 'var(--accent-gold)' }}>{selectedBooking.time?.split(':').slice(0,2).join(':')}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', fontWeight: '700' }}>PASSENGERS</div>
                  <div style={{ fontWeight: '800', fontSize: '0.85rem' }}>{selectedBooking.male || 0}M &nbsp;{selectedBooking.female || 0}F</div>
                </div>
                <div style={{ height: '28px', width: '1px', background: 'rgba(255,255,255,0.08)' }} />
                <div>
                  <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', fontWeight: '700' }}>AMOUNT</div>
                  <div style={{ fontWeight: '900', fontSize: '1rem', color: 'var(--accent-gold)' }}>
                    ₹{(() => {
                      const travDist = Number(selectedBooking.passenger_distance) > 0
                        ? Number(selectedBooking.passenger_distance)
                        : Number(selectedBooking.ride_distance || 0);
                      const base = travDist * Number(selectedBooking.ride_price || 0) * Number(selectedBooking.seats || 1);
                      const count = Number(selectedBooking.total_booked_seats || selectedBooking.seats || 1);
                      const multi = count >= 4 ? 0.50 : (count === 3 ? 0.60 : (count === 2 ? 0.75 : 1.0));
                      return Math.round(base * multi) || '---';
                    })()}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                {selectedBooking.status.toLowerCase() === 'accepted' && (
                  <div style={{ background: 'rgba(212,175,55,0.15)', color: 'var(--accent-gold)', padding: '0.5rem 1rem', borderRadius: '8px', fontSize: '0.95rem', fontWeight: '900', border: '1px dashed var(--accent-gold)', letterSpacing: '0.1em' }}>
                    OTP: {selectedBooking.otp}
                  </div>
                )}
                {selectedBooking.status.toLowerCase() === 'started' && (
                  <button className="btn btn-gold" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }} onClick={() => navigate(`/track_ride/${selectedBooking.id}`)}>
                    Live Track
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Payment Processing Modal */}
      {pendingPaymentBooking && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(15px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ background: '#0a0a0a', border: '1px solid var(--accent-gold)', borderRadius: '24px', padding: '3rem', width: '400px', textAlign: 'center', boxShadow: '0 0 50px rgba(212,175,55,0.1)', position: 'relative' }}>
                <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(212,175,55,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto' }}>
                    <CreditCard size={30} color="var(--accent-gold)" />
                </div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '900', color: '#fff', marginBottom: '0.5rem' }}>DESTINATION REACHED</h2>
                <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem', marginBottom: '2rem' }}>Please complete your secure payment for this voyage.</p>
                
                <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '16px', padding: '1.5rem', marginBottom: '1.5rem' }}>
                    <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', fontWeight: '800', letterSpacing: '0.1em' }}>TOTAL FARE</div>
                    <div style={{ fontSize: '2.5rem', fontWeight: '900', color: 'var(--accent-gold)' }}>
                        ₹{(() => {
                            const travDist = Number(pendingPaymentBooking.passenger_distance) > 0 ? Number(pendingPaymentBooking.passenger_distance) : Number(pendingPaymentBooking.ride_distance || 0);
                            const base = travDist * Number(pendingPaymentBooking.ride_price || 0) * Number(pendingPaymentBooking.seats || 1);
                            const count = Number(pendingPaymentBooking.total_booked_seats || pendingPaymentBooking.seats || 1);
                            const multi = count >= 4 ? 0.50 : (count === 3 ? 0.60 : (count === 2 ? 0.75 : 1.0));
                            return Math.round(base * multi) || '---';
                        })()}
                    </div>
                </div>

                <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.5rem' }}>
                    <button 
                        onClick={() => setPaymentMethod('online')}
                        style={{ flex: 1, padding: '0.8rem', borderRadius: '8px', border: paymentMethod === 'online' ? '1px solid var(--accent-gold)' : '1px solid rgba(255,255,255,0.1)', background: paymentMethod === 'online' ? 'rgba(212,175,55,0.1)' : 'transparent', color: paymentMethod === 'online' ? 'var(--accent-gold)' : 'var(--text-dim)', fontWeight: '800', cursor: 'pointer', transition: '0.2s' }}
                    >
                        UPI / CARD
                    </button>
                    <button 
                        onClick={() => setPaymentMethod('cash')}
                        style={{ flex: 1, padding: '0.8rem', borderRadius: '8px', border: paymentMethod === 'cash' ? '1px solid var(--accent-gold)' : '1px solid rgba(255,255,255,0.1)', background: paymentMethod === 'cash' ? 'rgba(212,175,55,0.1)' : 'transparent', color: paymentMethod === 'cash' ? 'var(--accent-gold)' : 'var(--text-dim)', fontWeight: '800', cursor: 'pointer', transition: '0.2s' }}
                    >
                        CASH
                    </button>
                </div>

                {paymentMethod === 'online' && (
                    <div style={{ marginBottom: '1.5rem', textAlign: 'left', animation: 'fadeIn 0.3s ease-out' }}>
                        <label style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontWeight: '800', marginBottom: '0.4rem', display: 'block', letterSpacing: '0.05em' }}>CARD NUMBER / UPI ID</label>
                        <input type="text" value={cardInfo.number} onChange={e => setCardInfo({...cardInfo, number: e.target.value})} placeholder="xxxx xxxx xxxx xxxx" style={{ width: '100%', padding: '0.8rem 1rem', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff', fontSize: '0.9rem', marginBottom: '1rem', outline: 'none' }} />
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <div style={{ flex: 1 }}>
                                <label style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontWeight: '800', marginBottom: '0.4rem', display: 'block', letterSpacing: '0.05em' }}>EXPIRY</label>
                                <input type="text" value={cardInfo.expiry} onChange={e => setCardInfo({...cardInfo, expiry: e.target.value})} placeholder="MM/YY" style={{ width: '100%', padding: '0.8rem 1rem', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff', fontSize: '0.9rem', outline: 'none' }} />
                            </div>
                            <div style={{ flex: 1 }}>
                                <label style={{ fontSize: '0.7rem', color: 'var(--text-dim)', fontWeight: '800', marginBottom: '0.4rem', display: 'block', letterSpacing: '0.05em' }}>CVV</label>
                                <input type="password" value={cardInfo.cvv} onChange={e => setCardInfo({...cardInfo, cvv: e.target.value})} placeholder="•••" style={{ width: '100%', padding: '0.8rem 1rem', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', color: '#fff', fontSize: '0.9rem', outline: 'none' }} />
                            </div>
                        </div>
                    </div>
                )}

                <button 
                  onClick={() => handleProcessPayment(pendingPaymentBooking.id)}
                  disabled={isProcessingPayment}
                  style={{ width: '100%', background: 'linear-gradient(135deg, var(--accent-gold), #b8860b)', color: '#000', border: 'none', padding: '1.2rem', borderRadius: '12px', fontWeight: '900', fontSize: '1rem', cursor: isProcessingPayment ? 'not-allowed' : 'pointer', opacity: isProcessingPayment ? 0.7 : 1 }}
                >
                    {isProcessingPayment ? 'Processing...' : (paymentMethod === 'online' ? 'PAY SECURELY NOW' : 'MARK AS CASH PAID')}
                </button>
            </div>
        </div>
      )}

      {showPaymentSuccess && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(15px)', zIndex: 10005, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ background: '#0a0a0a', border: '1px solid #10b981', borderRadius: '24px', padding: '3rem', width: '380px', textAlign: 'center', boxShadow: '0 0 50px rgba(16,185,129,0.1)', animation: 'slideUp 0.3s ease-out' }}>
                <div style={{ width: '70px', height: '70px', borderRadius: '50%', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto' }}>
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: '900', color: '#fff', marginBottom: '0.5rem' }}>Payment Successful</h2>
                <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem' }}>Verified via {paymentMethod === 'online' ? 'UPI / CARD' : 'CASH'}</p>
            </div>
        </div>
      )}

      {/* Feedback Modal */}
      {!pendingPaymentBooking && pendingFeedbackBooking && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(15px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ background: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '3rem', width: '400px', textAlign: 'center', boxShadow: '0 0 50px rgba(0,0,0,0.4)' }}>
                <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem auto' }}>
                    <Heart size={30} color="#3b82f6" fill="#3b82f6" opacity={0.8} />
                </div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: '900', color: '#fff', marginBottom: '0.5rem' }}>RATE YOUR VOYAGE</h2>
                <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem', marginBottom: '2rem' }}>How was your journey with {pendingFeedbackBooking.driver_name}?</p>
                
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginBottom: '2rem' }}>
                    {[1,2,3,4,5].map(s => (
                        <div key={s} onClick={() => setRatingVal(s)} style={{ cursor: 'pointer', opacity: s <= ratingVal ? 1 : 0.2, transition: '0.2s', color: 'var(--accent-gold)' }}>
                            <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                        </div>
                    ))}
                </div>

                <textarea 
                    placeholder="Leave a quick compliment... (Optional)"
                    value={feedbackText}
                    onChange={e => setFeedbackText(e.target.value)}
                    style={{ width: '100%', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '1rem', color: '#fff', fontSize: '0.9rem', marginBottom: '2rem', height: '100px', resize: 'none' }}
                />

                <button 
                  onClick={() => handleSubmitFeedback(pendingFeedbackBooking.id)}
                  style={{ width: '100%', background: '#fff', color: '#000', border: 'none', padding: '1.2rem', borderRadius: '12px', fontWeight: '900', fontSize: '1rem', cursor: 'pointer' }}
                >
                    SUBMIT FEEDBACK
                </button>
            </div>
        </div>
      )}

      {/* Driver Reviews Viewer Modal */}
      {showReviewsModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(15px)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ background: '#0a0a0a', border: '1px solid var(--accent-gold)', borderRadius: '24px', padding: '2rem', width: '450px', maxHeight: '80vh', display: 'flex', flexDirection: 'column', boxShadow: '0 0 50px rgba(212,175,55,0.1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                   <h2 style={{ fontSize: '1.25rem', fontWeight: '900', color: '#fff' }}>Pilot Reputation</h2>
                   <button onClick={() => setShowReviewsModal(false)} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.4)', cursor: 'pointer' }}><X size={20}/></button>
                </div>
                <div style={{ overflowY: 'auto', flex: 1, paddingRight: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {driverReviews && driverReviews.length > 0 ? driverReviews.map((rev, i) => (
                        <div key={i} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '12px', padding: '1.2rem', border: '1px solid rgba(255,255,255,0.05)' }}>
                           <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                               <span style={{ fontWeight: '800', fontSize: '0.9rem' }}>{rev.passenger_name}</span>
                               <span style={{ color: 'var(--accent-gold)' }}>{"★".repeat(rev.rating)}<span style={{opacity:0.3}}>{"★".repeat(5-rev.rating)}</span></span>
                           </div>
                           <p style={{ fontStyle: 'italic', color: 'var(--text-dim)', fontSize: '0.85rem' }}>"{rev.feedback || 'Great ride!'}"</p>
                           <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)', marginTop: '0.5rem', textAlign: 'right' }}>{new Date(rev.date).toLocaleDateString()}</div>
                        </div>
                    )) : (
                        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-dim)' }}>No written reviews found yet.</div>
                    )}
                </div>
            </div>
        </div>
      )}

    </div>
  );
};

export default UserDashboard;
