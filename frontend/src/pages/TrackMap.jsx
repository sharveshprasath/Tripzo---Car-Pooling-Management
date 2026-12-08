import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { ArrowLeft, MapPin, Navigation, Info, Phone, Car, User, Flag, Crosshair } from 'lucide-react';

const API_BASE = "http://localhost:5000";
axios.defaults.withCredentials = true;

// --- STABLE SVG ICON BUILDERS ---
// Using raw SVG strings ensures they render without external assets or React DOM server issues
const createDivIcon = (type) => {
  let content = '';
  let color = '#d4af37';
  
  if (type === 'car') {
    color = '#d4af37';
    content = `<svg viewBox="0 0 24 24" width="28" height="28" fill="white" stroke="black" stroke-width="1.5"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3C13 6.8 11.8 6 10.5 6H5c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h1c0 1.1.9 2 2 2s2-.9 2-2h4c0 1.1.9 2 2 2s2-.9 2-2zM7 18c-.6 0-1-.4-1-1s.4-1 1-1 1 .4 1 1-.4 1-1 1zm10 0c-.6 0-1-.4-1-1s.4-1 1-1 1 .4 1 1-.4 1-1 1z"/></svg>`;
  } else if (type === 'passenger') {
    color = '#3b82f6';
    content = `<svg viewBox="0 0 24 24" width="24" height="24" fill="white" stroke="black" stroke-width="1.5"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`;
  } else if (type === 'flag') {
    color = '#ef4444';
    content = `<svg viewBox="0 0 24 24" width="24" height="24" fill="white" stroke="black" stroke-width="1.5"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>`;
  } else {
    color = '#10b981';
    content = `<svg viewBox="0 0 24 24" width="24" height="24" fill="white" stroke="black" stroke-width="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>`;
  }

  const html = `
    <div style="
      background: ${color};
      width: 42px;
      height: 42px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 3px solid white;
      box-shadow: 0 4px 12px rgba(0,0,0,0.4);
    ">
      ${content}
    </div>
  `;

  return L.divIcon({
    html: html,
    className: '',
    iconSize: [42, 42],
    iconAnchor: [21, 21],
  });
};

const carIcon = createDivIcon('car');
const userIcon = createDivIcon('passenger');
const flagIcon = createDivIcon('flag');
const pinIcon = createDivIcon('pin');

// Auto-center helper component
function RecenterMap({ coords }) {
    const map = useMap();
    useEffect(() => {
        if (coords && coords[0]) map.setView(coords, map.getZoom());
    }, [coords, map]);
    return null;
}

export default function TrackMap() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [myLocation, setMyLocation] = useState(null);
  const [autoFollow, setAutoFollow] = useState(true);
  const [routePolyline, setRoutePolyline] = useState([]);
  const watchIdRef = useRef(null);

  // 1. Initial Load
  useEffect(() => {
    const fetchInit = async () => {
      try {
        const sessionRes = await axios.get(`${API_BASE}/api/session`).catch(() => null);
        if (sessionRes && sessionRes.data) setRole(sessionRes.data.role);

        const res = await axios.get(`${API_BASE}/api/booking_details/${bookingId}`);
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchInit();
  }, [bookingId]);

  // 2. Browser Geolocation Tracking
  useEffect(() => {
    if (navigator.geolocation) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          setMyLocation([pos.coords.latitude, pos.coords.longitude]);
        },
        (err) => console.error("Geolocation Error:", err),
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    }
    return () => {
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, []);

  // 3. Sync Location with Backend
  useEffect(() => {
    if (!data || data.status === 'completed') return;

    const interval = setInterval(async () => {
        try {
            if (myLocation) {
                await axios.post(`${API_BASE}/api/update_location/${bookingId}`, {
                    lat: myLocation[0],
                    lon: myLocation[1]
                });
            }
            const res = await axios.get(`${API_BASE}/api/booking_details/${bookingId}`);
            setData(res.data);
            
            if (res.data.status === 'completed' && role === 'user') navigate('/user_dashboard');
        } catch(e) {
            console.warn("Sync failed");
        }
    }, 4000);

    return () => clearInterval(interval);
  }, [bookingId, myLocation, data?.status, role, navigate]);

  // 4. ROAD ACCURATE ROUTING (OSRM)
  useEffect(() => {
    if (!data) return;

    const fetchRoute = async () => {
        const liveDriver = (data.live_driver_lat && data.live_driver_lon) ? [Number(data.live_driver_lat), Number(data.live_driver_lon)] : null;
        const start = liveDriver || [Number(data.source_lat), Number(data.source_lon)];
        const end = [Number(data.dest_lat), Number(data.dest_lon)];

        if (!start[0] || !end[0]) return;

        try {
            const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`;
            const res = await axios.get(osrmUrl);
            if (res.data.routes && res.data.routes[0]) {
                const geojson = res.data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
                setRoutePolyline(geojson);
            }
        } catch (e) {
            setRoutePolyline([start, end]); // Fallback
        }
    };
    fetchRoute();
  }, [data?.live_driver_lat, data?.dest_lat, data?.source_lat]);

  const handleEndRide = async () => {
      if(!window.confirm("End Voyage?")) return;
      try {
          await axios.post(`${API_BASE}/api/end_ride/${bookingId}`);
          navigate('/driver_dashboard');
      } catch(e) {
          alert("Error ending ride");
      }
  };

  if (loading) return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f2f5' }}>Syncing Voyage...</div>;
  if (!data) return <div style={{ padding: '2rem' }}>Check connection.</div>;

  const startCoords = [Number(data.source_lat), Number(data.source_lon)];
  const destCoords = [Number(data.dest_lat), Number(data.dest_lon)];
  const liveDriver = (data.live_driver_lat && data.live_driver_lon) ? [Number(data.live_driver_lat), Number(data.live_driver_lon)] : null;
  const livePassenger = (data.live_passenger_lat && data.live_passenger_lon) ? [Number(data.live_passenger_lat), Number(data.live_passenger_lon)] : null;

  // Car is ALWAYS visible. If no live location, show at start.
  const displayDriverPos = liveDriver || startCoords;

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      
      {/* HEADER PANEL */}
      <div style={{ position: 'absolute', top: '15px', left: '15px', right: '15px', zIndex: 1000, pointerEvents: 'none' }}>
        <div style={{ pointerEvents: 'auto', background: '#fff', padding: '1rem', borderRadius: '18px', boxShadow: '0 8px 30px rgba(0,0,0,0.12)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button onClick={() => navigate(-1)} style={{ background: '#f0f0f0', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><ArrowLeft size={18}/></button>
                <div>
                   <div style={{ fontSize: '0.65rem', fontWeight: '800', color: '#10b981', textTransform: 'uppercase' }}>Voyage Goal</div>
                   <div style={{ fontWeight: '700', fontSize: '1rem', color: '#1a1a1a' }}>{data.destination?.split(',')[0]}</div>
                </div>
            </div>
            <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.65rem', color: '#666' }}>Pilot</div>
                <div style={{ fontWeight: '700', color: '#d4af37' }}>{data.driver_name}</div>
            </div>
        </div>
      </div>

      {/* MAP CONTAINER */}
      <div style={{ flex: 1 }}>
        <MapContainer 
          center={displayDriverPos} 
          zoom={15} 
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
        >
          <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" attribution="&copy; OpenStreetMap" />
          
          {autoFollow && <RecenterMap coords={displayDriverPos} />}

          {/* REAL ROAD ROUTE (BLUE) */}
          {routePolyline.length > 0 && (
              <Polyline positions={routePolyline} color="#3b82f6" weight={8} opacity={0.8} />
          )}

          {/* DRIVER CAR MARKER (Required) */}
          <Marker position={displayDriverPos} icon={carIcon} zIndexOffset={1000}>
            <Popup><b>{data.driver_name}</b> (Car)</Popup>
          </Marker>

          {/* PASSENGER MARKER */}
          {livePassenger ? (
            <Marker position={livePassenger} icon={userIcon}>
              <Popup>Passenger Location</Popup>
            </Marker>
          ) : (
            <Marker position={[Number(data.user_lat), Number(data.user_lon)]} icon={pinIcon}>
              <Popup>Pickup Point</Popup>
            </Marker>
          )}

          {/* DESTINATION FLAG */}
          <Marker position={destCoords} icon={flagIcon}>
            <Popup>Destination</Popup>
          </Marker>
        </MapContainer>
      </div>

      {/* CONTROLS & STATUS */}
      <div style={{ position: 'absolute', bottom: '25px', left: '15px', right: '15px', zIndex: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px', pointerEvents: 'none' }}>
        <div style={{ pointerEvents: 'auto', display: 'flex', gap: '10px' }}>
            <button onClick={() => setAutoFollow(!autoFollow)} style={{ background: autoFollow ? '#10b981' : '#fff', color: autoFollow ? '#fff' : '#000', border: 'none', padding: '12px 20px', borderRadius: '50px', fontWeight: '800', fontSize: '0.8rem', boxShadow: '0 5px 15px rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <Navigation size={16} /> {autoFollow ? 'Center: Active' : 'Center: Off'}
            </button>
            {role === 'carowner' && data.status?.toLowerCase() === 'started' && (
                <button onClick={handleEndRide} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '12px 25px', borderRadius: '50px', fontWeight: '900', boxShadow: '0 5px 15px rgba(239,68,68,0.3)', cursor: 'pointer' }}>END TRIP</button>
            )}
        </div>
        <div style={{ background: 'rgba(255,255,255,0.95)', border: '1px solid #eee', padding: '8px 20px', borderRadius: '50px', fontSize: '0.7rem', fontWeight: '800', color: '#10b981', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 5px 15px rgba(0,0,0,0.05)' }}>
            <span style={{ width: '8px', height: '8px', background: '#10b981', borderRadius: '50%', display: 'inline-block' }}></span>
            REAL-ROAD NAVIGATION ENABLED
        </div>
      </div>

    </div>
  );
}
