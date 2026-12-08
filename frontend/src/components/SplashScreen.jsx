import React, { useEffect, useState } from 'react';
import '../index.css';

const SplashScreen = ({ onComplete }) => {
  const [stage, setStage] = useState('driving'); // driving -> smoke -> fadeOut -> complete

  useEffect(() => {
    // Stage 1: Car drives forward
    const timer1 = setTimeout(() => setStage('smoke'), 1500);
    
    // Stage 2: Hold text inside smoke for 2.5 seconds, then fade out everything
    const timer2 = setTimeout(() => setStage('fadeOut'), 4200);

    // Stage 3: Animation complete, unmount
    const timer3 = setTimeout(() => {
      setStage('complete');
      onComplete();
    }, 4900);

    return () => { clearTimeout(timer1); clearTimeout(timer2); clearTimeout(timer3); };
  }, [onComplete]);

  if (stage === 'complete') return null;

  return (
    <div className={`splash-container ${stage === 'fadeOut' ? 'splash-fade' : ''}`}>
      <div className="splash-content-3d">
        <div className="smoke-cloud" />
        
        <div className="splash-text-smoke">
          Trip<span>zo</span>
        </div>

        <div className="splash-car-3d">
          <img 
            src="https://freepngimg.com/thumb/car/7-2-car-png-file.png" 
            onError={(e) => { e.target.src = "https://pngimg.com/uploads/sports_car/sports_car_PNG64.png"; }} 
            alt="Tripzo Ride" 
            style={{ width: '400px', filter: 'drop-shadow(0 20px 20px rgba(0,0,0,0.8))' }} 
          />
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
