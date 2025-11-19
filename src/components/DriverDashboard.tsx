import { useState, useEffect } from 'react';
import { Zap, MapPin, DollarSign, Star, User, LogOut, Menu, X as CloseIcon, Navigation, CheckCircle, Fuel, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Ride, DriverProfile } from '../lib/supabase';

export default function DriverDashboard() {
  const { profile, signOut } = useAuth();
  const [activeView, setActiveView] = useState<'home' | 'rides' | 'earnings' | 'profile'>('home');
  const [driverProfile, setDriverProfile] = useState<DriverProfile | null>(null);
  const [availableRides, setAvailableRides] = useState<Ride[]>([]);
  const [myRides, setMyRides] = useState<Ride[]>([]);
  const [currentRide, setCurrentRide] = useState<Ride | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [showSetupForm, setShowSetupForm] = useState(false);

  const [vehicleMake, setVehicleMake] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleYear, setVehicleYear] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleColor, setVehicleColor] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');

  useEffect(() => {
    fetchDriverProfile();
  }, [profile?.id]);

  useEffect(() => {
    if (driverProfile) {
      setIsOnline(driverProfile.status === 'online');
      if (driverProfile.status === 'online') {
        fetchAvailableRides();
        fetchMyRides();
      }
    }
  }, [driverProfile]);

  useEffect(() => {
    if (!driverProfile) return;

    const subscription = supabase
      .channel('driver_rides_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'rides',
          filter: 'status=eq.pending',
        },
        () => {
          if (isOnline) {
            fetchAvailableRides();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'rides',
          filter: `driver_id=eq.${profile?.id}`,
        },
        (payload) => {
          const updatedRide = payload.new as Ride;
          setMyRides((prev) =>
            prev.map((ride) => (ride.id === updatedRide.id ? updatedRide : ride))
          );
          if (currentRide?.id === updatedRide.id) {
            setCurrentRide(updatedRide);
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [driverProfile, profile?.id, isOnline]);

  const fetchDriverProfile = async () => {
    if (!profile?.id) return;

    const { data, error } = await supabase
      .from('driver_profiles')
      .select('*')
      .eq('id', profile.id)
      .maybeSingle();

    if (!error && data) {
      setDriverProfile(data);
    } else if (!data) {
      setShowSetupForm(true);
    }
  };

  const createDriverProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.id) return;

    const { error } = await supabase.from('driver_profiles').insert([
      {
        id: profile.id,
        license_number: licenseNumber,
        vehicle_make: vehicleMake,
        vehicle_model: vehicleModel,
        vehicle_year: parseInt(vehicleYear),
        vehicle_plate: vehiclePlate,
        vehicle_color: vehicleColor,
        status: 'offline',
      },
    ]);

    if (!error) {
      setShowSetupForm(false);
      fetchDriverProfile();
    }
  };

  const fetchAvailableRides = async () => {
    const { data, error } = await supabase
      .from('rides')
      .select('*')
      .eq('status', 'pending')
      .is('driver_id', null)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setAvailableRides(data);
    }
  };

  const fetchMyRides = async () => {
    const { data, error } = await supabase
      .from('rides')
      .select('*')
      .eq('driver_id', profile?.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setMyRides(data);
      const active = data.find((r) => r.status === 'accepted' || r.status === 'in_progress');
      setCurrentRide(active || null);
    }
  };

  const toggleOnlineStatus = async () => {
    if (!driverProfile) return;

    const newStatus = isOnline ? 'offline' : 'online';
    const { error } = await supabase
      .from('driver_profiles')
      .update({ status: newStatus })
      .eq('id', profile?.id);

    if (!error) {
      setIsOnline(!isOnline);
      setDriverProfile({ ...driverProfile, status: newStatus });
      if (newStatus === 'online') {
        fetchAvailableRides();
        fetchMyRides();
      } else {
        setAvailableRides([]);
      }
    }
  };

  const acceptRide = async (rideId: string) => {
    if (!profile?.id) return;

    const { error } = await supabase
      .from('rides')
      .update({
        driver_id: profile.id,
        status: 'accepted',
        accepted_at: new Date().toISOString(),
      })
      .eq('id', rideId);

    if (!error) {
      await supabase
        .from('driver_profiles')
        .update({ status: 'busy' })
        .eq('id', profile.id);

      fetchAvailableRides();
      fetchMyRides();
    }
  };

  const startRide = async (rideId: string) => {
    const { error } = await supabase
      .from('rides')
      .update({
        status: 'in_progress',
        started_at: new Date().toISOString(),
      })
      .eq('id', rideId);

    if (!error) {
      fetchMyRides();
    }
  };

  const completeRide = async (rideId: string) => {
    const { error } = await supabase
      .from('rides')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', rideId);

    if (!error) {
      const { data: ride } = await supabase
        .from('rides')
        .select('fare')
        .eq('id', rideId)
        .single();

      if (ride && driverProfile) {
        await supabase
          .from('driver_profiles')
          .update({
            status: 'online',
            total_rides: driverProfile.total_rides + 1,
          })
          .eq('id', profile?.id);
      }

      setCurrentRide(null);
      fetchMyRides();
      fetchDriverProfile();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30';
      case 'accepted':
        return 'bg-blue-500/20 text-blue-400 border border-blue-500/30';
      case 'in_progress':
        return 'bg-green-500/20 text-green-400 border border-green-500/30';
      case 'completed':
        return 'bg-purple-500/20 text-purple-400 border border-purple-500/30';
      case 'cancelled':
        return 'bg-red-500/20 text-red-400 border border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border border-gray-500/30';
    }
  };

  const getStatusText = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');
  };

  const totalEarnings = myRides
    .filter((r) => r.status === 'completed')
    .reduce((sum, r) => sum + r.fare, 0);

  if (showSetupForm) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-900 to-slate-900 flex items-center justify-center p-4">
        <div className="bg-gradient-to-br from-slate-900 to-purple-900 rounded-2xl border border-purple-400/30 shadow-2xl p-8 max-w-md w-full">
          <div className="text-center mb-6">
            <div className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <Zap className="text-black" size={32} />
            </div>
            <h2 className="text-2xl font-bold text-white">Complete Your Profile</h2>
            <p className="text-slate-400 mt-2">
              Add your vehicle details to start earning
            </p>
          </div>
          <form onSubmit={createDriverProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                License Number
              </label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                className="w-full px-4 py-2 bg-white/10 border border-purple-400/30 text-white placeholder-slate-400 rounded-lg focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/50"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Vehicle Make
              </label>
              <input
                type="text"
                value={vehicleMake}
                onChange={(e) => setVehicleMake(e.target.value)}
                placeholder="e.g., Toyota"
                className="w-full px-4 py-2 bg-white/10 border border-purple-400/30 text-white placeholder-slate-400 rounded-lg focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/50"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Vehicle Model
              </label>
              <input
                type="text"
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                placeholder="e.g., Camry"
                className="w-full px-4 py-2 bg-white/10 border border-purple-400/30 text-white placeholder-slate-400 rounded-lg focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/50"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Vehicle Year
              </label>
              <input
                type="number"
                value={vehicleYear}
                onChange={(e) => setVehicleYear(e.target.value)}
                placeholder="e.g., 2020"
                min="1990"
                max={new Date().getFullYear() + 1}
                className="w-full px-4 py-2 bg-white/10 border border-purple-400/30 text-white placeholder-slate-400 rounded-lg focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/50"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                License Plate
              </label>
              <input
                type="text"
                value={vehiclePlate}
                onChange={(e) => setVehiclePlate(e.target.value)}
                placeholder="e.g., ABC-1234"
                className="w-full px-4 py-2 bg-white/10 border border-purple-400/30 text-white placeholder-slate-400 rounded-lg focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/50"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Vehicle Color
              </label>
              <input
                type="text"
                value={vehicleColor}
                onChange={(e) => setVehicleColor(e.target.value)}
                placeholder="e.g., Silver"
                className="w-full px-4 py-2 bg-white/10 border border-purple-400/30 text-white placeholder-slate-400 rounded-lg focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/50"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-bold py-3 rounded-lg hover:shadow-lg hover:shadow-yellow-400/50 transition-all"
            >
              Complete Setup
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!driverProfile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <Zap className="mx-auto text-yellow-400 mb-4 animate-pulse" size={48} />
          <p className="text-slate-400">Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-900 to-slate-900">
      {/* Navigation */}
      <nav className="bg-black/40 backdrop-blur-md border-b border-purple-500/20 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Zap className="text-yellow-400 animate-pulse" size={32} />
              <span className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">QuickHail</span>
            </div>
            <div className="hidden md:flex items-center space-x-6">
              <button
                onClick={() => setActiveView('home')}
                className={`font-medium transition-colors ${
                  activeView === 'home' ? 'text-yellow-400' : 'text-slate-300 hover:text-white'
                }`}
              >
                Home
              </button>
              <button
                onClick={() => setActiveView('rides')}
                className={`font-medium transition-colors ${
                  activeView === 'rides' ? 'text-yellow-400' : 'text-slate-300 hover:text-white'
                }`}
              >
                My Rides
              </button>
              <button
                onClick={() => setActiveView('earnings')}
                className={`font-medium transition-colors ${
                  activeView === 'earnings' ? 'text-yellow-400' : 'text-slate-300 hover:text-white'
                }`}
              >
                Earnings
              </button>
              <button
                onClick={() => setActiveView('profile')}
                className={`font-medium transition-colors ${
                  activeView === 'profile' ? 'text-yellow-400' : 'text-slate-300 hover:text-white'
                }`}
              >
                Profile
              </button>
              <div className="flex items-center space-x-2">
                <span className={`text-sm font-medium ${isOnline ? 'text-green-400' : 'text-slate-400'}`}>
                  {isOnline ? 'Online' : 'Offline'}
                </span>
                <button
                  onClick={toggleOnlineStatus}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all ${
                    isOnline ? 'bg-gradient-to-r from-yellow-400 to-orange-500' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isOnline ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <button
                onClick={signOut}
                className="flex items-center space-x-2 text-slate-300 hover:text-red-400 transition-colors"
              >
                <LogOut size={20} />
                <span>Sign Out</span>
              </button>
            </div>
            <button onClick={() => setShowMenu(!showMenu)} className="md:hidden text-yellow-400">
              {showMenu ? <CloseIcon size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
        {showMenu && (
          <div className="md:hidden border-t border-purple-500/20 bg-black/40 backdrop-blur">
            <div className="px-4 py-2 space-y-2">
              <button
                onClick={() => {
                  setActiveView('home');
                  setShowMenu(false);
                }}
                className="block w-full text-left py-2 text-slate-300 hover:text-yellow-400"
              >
                Home
              </button>
              <button
                onClick={() => {
                  setActiveView('rides');
                  setShowMenu(false);
                }}
                className="block w-full text-left py-2 text-slate-300 hover:text-yellow-400"
              >
                My Rides
              </button>
              <button
                onClick={() => {
                  setActiveView('earnings');
                  setShowMenu(false);
                }}
                className="block w-full text-left py-2 text-slate-300 hover:text-yellow-400"
              >
                Earnings
              </button>
              <button
                onClick={() => {
                  setActiveView('profile');
                  setShowMenu(false);
                }}
                className="block w-full text-left py-2 text-slate-300 hover:text-yellow-400"
              >
                Profile
              </button>
              <div className="flex items-center justify-between py-2">
                <span className="text-slate-300">Status</span>
                <button
                  onClick={toggleOnlineStatus}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all ${
                    isOnline ? 'bg-gradient-to-r from-yellow-400 to-orange-500' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isOnline ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <button onClick={signOut} className="block w-full text-left py-2 text-red-400 hover:text-red-300">
                Sign Out
              </button>
            </div>
          </div>
        )}
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeView === 'home' && (
          <div>
            <div className="mb-8">
              <h1 className="text-4xl font-black text-white mb-2">
                Welcome back, {profile?.full_name}
              </h1>
              <p className="text-slate-400">
                {isOnline
                  ? '🟢 You are online and ready to accept rides'
                  : '🔴 Go online to start accepting rides'}
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-8">
              <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-slate-400 text-sm">Total Rides</span>
                  <Navigation className="text-yellow-400" size={24} />
                </div>
                <p className="text-4xl font-black text-white">{driverProfile.total_rides}</p>
              </div>
              <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-slate-400 text-sm">Total Earnings</span>
                  <DollarSign className="text-green-400" size={24} />
                </div>
                <p className="text-4xl font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">${totalEarnings.toFixed(2)}</p>
              </div>
              <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-slate-400 text-sm">Rating</span>
                  <Star className="text-yellow-400" size={24} />
                </div>
                <p className="text-4xl font-black text-white">{driverProfile.rating.toFixed(1)}⭐</p>
              </div>
            </div>

            {currentRide && (
              <div className="bg-gradient-to-br from-yellow-400/10 to-orange-500/10 border-2 border-yellow-400/30 rounded-2xl p-6 mb-8">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-2xl font-black text-white">Current Ride</h3>
                  <span className={`px-4 py-2 rounded-full text-sm font-bold ${getStatusColor(currentRide.status)}`}>
                    {getStatusText(currentRide.status)}
                  </span>
                </div>
                <div className="space-y-4 mb-6">
                  <div className="flex items-start space-x-3">
                    <MapPin className="text-yellow-400 mt-1 flex-shrink-0" size={20} />
                    <div>
                      <p className="text-xs text-slate-400 uppercase tracking-wide">Pickup Location</p>
                      <p className="font-bold text-white">{currentRide.pickup_address}</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <MapPin className="text-green-400 mt-1 flex-shrink-0" size={20} />
                    <div>
                      <p className="text-xs text-slate-400 uppercase tracking-wide">Drop-off Location</p>
                      <p className="font-bold text-white">{currentRide.dropoff_address}</p>
                    </div>
                  </div>
                  <div className="bg-black/50 rounded-xl p-4 flex justify-between items-center">
                    <span className="text-slate-400">Fare</span>
                    <span className="text-3xl font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">${currentRide.fare}</span>
                  </div>
                </div>
                {currentRide.status === 'accepted' && (
                  <button
                    onClick={() => startRide(currentRide.id)}
                    className="w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold py-3 rounded-xl hover:shadow-lg hover:shadow-green-500/50 transition-all"
                  >
                    Start Ride
                  </button>
                )}
                {currentRide.status === 'in_progress' && (
                  <button
                    onClick={() => completeRide(currentRide.id)}
                    className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-bold py-3 rounded-xl hover:shadow-lg hover:shadow-yellow-400/50 transition-all"
                  >
                    Complete Ride
                  </button>
                )}
              </div>
            )}

            {isOnline && !currentRide && (
              <div>
                <h2 className="text-2xl font-black text-white mb-4">Available Rides</h2>
                <div className="space-y-4">
                  {availableRides.length === 0 ? (
                    <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-12 text-center">
                      <Fuel className="mx-auto text-slate-400 mb-4" size={48} />
                      <p className="text-slate-300 text-lg font-medium">No rides available right now</p>
                      <p className="text-slate-500 mt-2">Stay online and new requests will appear instantly</p>
                    </div>
                  ) : (
                    availableRides.map((ride) => (
                      <div key={ride.id} className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 hover:border-yellow-400/50 transition-all p-6">
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex-1 space-y-3">
                            <div className="flex items-start space-x-3">
                              <MapPin className="text-yellow-400 mt-1 flex-shrink-0" size={18} />
                              <div>
                                <p className="text-xs text-slate-400 uppercase tracking-wide">Pickup</p>
                                <p className="font-bold text-white">{ride.pickup_address}</p>
                              </div>
                            </div>
                            <div className="flex items-start space-x-3">
                              <MapPin className="text-green-400 mt-1 flex-shrink-0" size={18} />
                              <div>
                                <p className="text-xs text-slate-400 uppercase tracking-wide">Drop-off</p>
                                <p className="font-bold text-white">{ride.dropoff_address}</p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-4 text-sm text-slate-400 pt-2">
                              <span>📏 {ride.distance} km</span>
                              <span>•</span>
                              <span>⏱️ {ride.estimated_duration} min</span>
                            </div>
                          </div>
                          <div className="text-right flex flex-col items-end gap-3">
                            <div>
                              <p className="text-3xl font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">${ride.fare}</p>
                            </div>
                            <button
                              onClick={() => acceptRide(ride.id)}
                              className="bg-gradient-to-r from-yellow-400 to-orange-500 text-black px-6 py-2 rounded-lg font-bold hover:shadow-lg hover:shadow-yellow-400/50 transition-all whitespace-nowrap"
                            >
                              Accept
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {!isOnline && (
              <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-12 text-center">
                <AlertCircle className="mx-auto text-slate-400 mb-4" size={48} />
                <p className="text-slate-300 text-lg font-medium mb-4">You are currently offline</p>
                <button
                  onClick={toggleOnlineStatus}
                  className="bg-gradient-to-r from-yellow-400 to-orange-500 text-black px-8 py-3 rounded-lg font-bold hover:shadow-2xl hover:shadow-yellow-400/50 transition-all transform hover:scale-105"
                >
                  Go Online Now
                </button>
              </div>
            )}
          </div>
        )}

        {activeView === 'rides' && (
          <div>
            <h1 className="text-4xl font-black text-white mb-8">My Rides</h1>
            <div className="space-y-4">
              {myRides.length === 0 ? (
                <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-12 text-center">
                  <Fuel className="mx-auto text-slate-400 mb-4" size={48} />
                  <p className="text-slate-300 text-lg font-medium">No rides yet</p>
                  <p className="text-slate-500 mt-2">Go online to start accepting rides</p>
                </div>
              ) : (
                myRides.map((ride) => (
                  <div key={ride.id} className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <span className={`px-4 py-2 rounded-full text-sm font-bold ${getStatusColor(ride.status)}`}>
                            {getStatusText(ride.status)}
                          </span>
                          <span className="text-sm text-slate-400">
                            {new Date(ride.created_at).toLocaleDateString()} at {new Date(ride.created_at).toLocaleTimeString()}
                          </span>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-start space-x-2">
                            <MapPin className="text-yellow-400 mt-1 flex-shrink-0" size={18} />
                            <p className="text-white">{ride.pickup_address}</p>
                          </div>
                          <div className="flex items-start space-x-2">
                            <MapPin className="text-green-400 mt-1 flex-shrink-0" size={18} />
                            <p className="text-white">{ride.dropoff_address}</p>
                          </div>
                        </div>
                      </div>
                      <div className="text-right ml-4">
                        <p className="text-3xl font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">${ride.fare}</p>
                        <p className="text-sm text-slate-400">{ride.distance} km</p>
                      </div>
                    </div>
                    {ride.status === 'completed' && (
                      <div className="border-t border-purple-400/20 pt-4 flex items-center space-x-2 text-green-400">
                        <CheckCircle size={20} />
                        <span className="font-bold">Ride completed successfully</span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeView === 'earnings' && (
          <div>
            <h1 className="text-4xl font-black text-white mb-8">Earnings</h1>
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-6">
                <h3 className="text-slate-400 text-sm mb-2">Total Earnings</h3>
                <p className="text-5xl font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">${totalEarnings.toFixed(2)}</p>
              </div>
              <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-6">
                <h3 className="text-slate-400 text-sm mb-2">Completed Rides</h3>
                <p className="text-5xl font-black text-white">{driverProfile.total_rides}</p>
              </div>
            </div>
            <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-6">
              <h2 className="text-2xl font-black text-white mb-4">Ride History</h2>
              <div className="space-y-3">
                {myRides
                  .filter((r) => r.status === 'completed')
                  .map((ride) => (
                    <div key={ride.id} className="flex justify-between items-center py-3 border-b border-purple-400/20 last:border-b-0">
                      <div>
                        <p className="font-bold text-white">{ride.dropoff_address}</p>
                        <p className="text-sm text-slate-400">
                          {new Date(ride.completed_at!).toLocaleDateString()}
                        </p>
                      </div>
                      <p className="text-lg font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">+${ride.fare}</p>
                    </div>
                  ))}
                {myRides.filter((r) => r.status === 'completed').length === 0 && (
                  <p className="text-center text-slate-500 py-8">No completed rides yet</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeView === 'profile' && (
          <div className="max-w-2xl mx-auto">
            <h1 className="text-4xl font-black text-white mb-8">Driver Profile</h1>
            <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-6 mb-6">
              <div className="flex items-center space-x-4 mb-6">
                <div className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full p-4">
                  <User className="text-black" size={48} />
                </div>
                <div>
                  <h2 className="text-3xl font-black text-white">{profile?.full_name}</h2>
                  <p className="text-slate-400">{profile?.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-3xl font-black text-white">{driverProfile.total_rides}</p>
                  <p className="text-sm text-slate-400">Total Rides</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-black text-white">{driverProfile.rating.toFixed(1)}⭐</p>
                  <p className="text-sm text-slate-400">Rating</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">${totalEarnings.toFixed(0)}</p>
                  <p className="text-sm text-slate-400">Earnings</p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-6">
              <h3 className="text-2xl font-black text-white mb-4">Vehicle Information</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-3 border-b border-purple-400/20">
                  <span className="text-slate-400">Make & Model</span>
                  <span className="font-bold text-white">
                    {driverProfile.vehicle_make} {driverProfile.vehicle_model}
                  </span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-purple-400/20">
                  <span className="text-slate-400">Year</span>
                  <span className="font-bold text-white">{driverProfile.vehicle_year}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-purple-400/20">
                  <span className="text-slate-400">License Plate</span>
                  <span className="font-bold text-white">{driverProfile.vehicle_plate}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-purple-400/20">
                  <span className="text-slate-400">Color</span>
                  <span className="font-bold text-white">{driverProfile.vehicle_color}</span>
                </div>
                <div className="flex justify-between items-center py-3">
                  <span className="text-slate-400">License Number</span>
                  <span className="font-bold text-white">{driverProfile.license_number}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}