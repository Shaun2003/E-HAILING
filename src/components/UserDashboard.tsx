import { useState, useEffect } from 'react';
import { MapPin, Clock, DollarSign, Star, User, LogOut, Zap, Menu, X as CloseIcon, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, Ride } from '../lib/supabase';

export default function UserDashboard() {
  const { profile, signOut } = useAuth();
  const [activeView, setActiveView] = useState<'book' | 'rides' | 'profile'>('book');
  const [pickupAddress, setPickupAddress] = useState('');
  const [dropoffAddress, setDropoffAddress] = useState('');
  const [estimatedFare, setEstimatedFare] = useState(0);
  const [estimatedDuration, setEstimatedDuration] = useState(0);
  const [distance, setDistance] = useState(0);
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [currentRide, setCurrentRide] = useState<Ride | null>(null);

  useEffect(() => {
    if (activeView === 'rides') {
      fetchRides();
    }
  }, [activeView]);

  useEffect(() => {
    const subscription = supabase
      .channel('rides_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'rides',
          filter: `user_id=eq.${profile?.id}`,
        },
        (payload) => {
          if (payload.eventType === 'UPDATE') {
            setRides((prev) =>
              prev.map((ride) =>
                ride.id === payload.new.id ? (payload.new as Ride) : ride
              )
            );
            if (currentRide?.id === payload.new.id) {
              setCurrentRide(payload.new as Ride);
            }
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [profile?.id, currentRide?.id]);

  const fetchRides = async () => {
    const { data, error } = await supabase
      .from('rides')
      .select('*')
      .eq('user_id', profile?.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setRides(data);
      const active = data.find(
        (r) => r.status === 'pending' || r.status === 'accepted' || r.status === 'in_progress'
      );
      setCurrentRide(active || null);
    }
  };

  const calculateFare = () => {
    if (pickupAddress && dropoffAddress) {
      const randomDistance = Math.random() * 10 + 2;
      const randomDuration = Math.floor(randomDistance * 3 + 5);
      const fare = randomDistance * 2.5 + 3;

      setDistance(Number(randomDistance.toFixed(2)));
      setEstimatedDuration(randomDuration);
      setEstimatedFare(Number(fare.toFixed(2)));
    }
  };

  const bookRide = async () => {
    if (!pickupAddress || !dropoffAddress || !profile) return;

    setLoading(true);
    try {
      const pickupLat = 40.7128 + Math.random() * 0.1;
      const pickupLng = -74.006 + Math.random() * 0.1;
      const dropoffLat = pickupLat + Math.random() * 0.05;
      const dropoffLng = pickupLng + Math.random() * 0.05;

      const { data, error } = await supabase
        .from('rides')
        .insert([
          {
            user_id: profile.id,
            pickup_latitude: pickupLat,
            pickup_longitude: pickupLng,
            pickup_address: pickupAddress,
            dropoff_latitude: dropoffLat,
            dropoff_longitude: dropoffLng,
            dropoff_address: dropoffAddress,
            fare: estimatedFare,
            distance,
            estimated_duration: estimatedDuration,
            status: 'pending',
          },
        ])
        .select()
        .single();

      if (error) throw error;

      setCurrentRide(data);
      setPickupAddress('');
      setDropoffAddress('');
      setEstimatedFare(0);
      setDistance(0);
      setEstimatedDuration(0);
      setActiveView('rides');
    } catch (error) {
      console.error('Error booking ride:', error);
    } finally {
      setLoading(false);
    }
  };

  const cancelRide = async (rideId: string) => {
    try {
      await supabase
        .from('rides')
        .update({ status: 'cancelled' })
        .eq('id', rideId);

      setCurrentRide(null);
      fetchRides();
    } catch (error) {
      console.error('Error cancelling ride:', error);
    }
  };

  const rateRide = async (rideId: string, rating: number) => {
    try {
      await supabase
        .from('rides')
        .update({ rating })
        .eq('id', rideId);

      fetchRides();
    } catch (error) {
      console.error('Error rating ride:', error);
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
                onClick={() => setActiveView('book')}
                className={`font-medium transition-colors ${
                  activeView === 'book' ? 'text-yellow-400' : 'text-slate-300 hover:text-white'
                }`}
              >
                Book Ride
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
                onClick={() => setActiveView('profile')}
                className={`font-medium transition-colors ${
                  activeView === 'profile' ? 'text-yellow-400' : 'text-slate-300 hover:text-white'
                }`}
              >
                Profile
              </button>
              <button
                onClick={signOut}
                className="flex items-center space-x-2 text-slate-300 hover:text-red-400 transition-colors"
              >
                <LogOut size={20} />
                <span>Sign Out</span>
              </button>
            </div>
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="md:hidden text-yellow-400"
            >
              {showMenu ? <CloseIcon size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
        {showMenu && (
          <div className="md:hidden border-t border-purple-500/20 bg-black/40 backdrop-blur">
            <div className="px-4 py-2 space-y-2">
              <button
                onClick={() => {
                  setActiveView('book');
                  setShowMenu(false);
                }}
                className="block w-full text-left py-2 text-slate-300 hover:text-yellow-400"
              >
                Book Ride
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
                  setActiveView('profile');
                  setShowMenu(false);
                }}
                className="block w-full text-left py-2 text-slate-300 hover:text-yellow-400"
              >
                Profile
              </button>
              <button
                onClick={signOut}
                className="block w-full text-left py-2 text-red-400 hover:text-red-300"
              >
                Sign Out
              </button>
            </div>
          </div>
        )}
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeView === 'book' && (
          <div className="max-w-2xl mx-auto">
            <h1 className="text-4xl font-black text-white mb-8">Book Your Ride</h1>

            {currentRide && currentRide.status !== 'completed' && currentRide.status !== 'cancelled' && (
              <div className="bg-gradient-to-br from-yellow-400/10 to-orange-500/10 border-2 border-yellow-400/30 rounded-2xl p-6 mb-6">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-black text-white">Ride in Progress</h3>
                  <span className={`px-4 py-2 rounded-full text-sm font-bold ${getStatusColor(currentRide.status)}`}>
                    {getStatusText(currentRide.status)}
                  </span>
                </div>
                <div className="space-y-3 mb-4">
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
                </div>
                {currentRide.status === 'pending' && (
                  <button
                    onClick={() => cancelRide(currentRide.id)}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-all"
                  >
                    Cancel Ride
                  </button>
                )}
              </div>
            )}

            <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-8 space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-300 mb-3 uppercase tracking-wide">
                  Pickup Location
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3.5 text-yellow-400" size={20} />
                  <input
                    type="text"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    onBlur={calculateFare}
                    placeholder="Where are you?"
                    className="w-full pl-10 pr-4 py-3 bg-white/10 border border-purple-400/30 text-white placeholder-slate-400 rounded-xl focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-300 mb-3 uppercase tracking-wide">
                  Drop-off Location
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3.5 text-green-400" size={20} />
                  <input
                    type="text"
                    value={dropoffAddress}
                    onChange={(e) => setDropoffAddress(e.target.value)}
                    onBlur={calculateFare}
                    placeholder="Where to?"
                    className="w-full pl-10 pr-4 py-3 bg-white/10 border border-purple-400/30 text-white placeholder-slate-400 rounded-xl focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-400/50"
                  />
                </div>
              </div>

              {estimatedFare > 0 && (
                <div className="bg-black/50 rounded-xl p-4 space-y-4 border border-purple-400/20">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                      <DollarSign className="text-yellow-400" size={20} />
                      <span className="text-slate-300 font-medium">Estimated Fare</span>
                    </div>
                    <span className="text-3xl font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">${estimatedFare}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-2 border-t border-purple-400/20">
                    <div className="flex items-center space-x-2">
                      <Clock className="text-slate-400" size={18} />
                      <div>
                        <p className="text-xs text-slate-400">Estimated Time</p>
                        <span className="text-lg font-bold text-white">{estimatedDuration} min</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <MapPin className="text-slate-400" size={18} />
                      <div>
                        <p className="text-xs text-slate-400">Distance</p>
                        <span className="text-lg font-bold text-white">{distance} km</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <button
                onClick={bookRide}
                disabled={!pickupAddress || !dropoffAddress || loading || estimatedFare === 0}
                className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-black font-black py-4 rounded-xl hover:shadow-2xl hover:shadow-yellow-400/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-lg"
              >
                {loading ? 'Finding Driver...' : 'Book Ride Now'}
              </button>
            </div>
          </div>
        )}

        {activeView === 'rides' && (
          <div>
            <h1 className="text-4xl font-black text-white mb-8">My Rides</h1>
            <div className="space-y-4">
              {rides.length === 0 ? (
                <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-12 text-center">
                  <AlertCircle className="mx-auto text-slate-400 mb-4" size={48} />
                  <p className="text-slate-300 text-lg font-medium">No rides yet</p>
                  <button
                    onClick={() => setActiveView('book')}
                    className="mt-4 text-yellow-400 hover:text-yellow-300 font-bold transition-colors"
                  >
                    Book your first ride
                  </button>
                </div>
              ) : (
                rides.map((ride) => (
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
                    {ride.status === 'completed' && !ride.rating && (
                      <div className="border-t border-purple-400/20 pt-4 mt-4">
                        <p className="text-sm font-bold text-slate-300 mb-3 uppercase tracking-wide">Rate this ride</p>
                        <div className="flex space-x-2">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              onClick={() => rateRide(ride.id, star)}
                              className="text-slate-400 hover:text-yellow-400 transition-colors transform hover:scale-110"
                            >
                              <Star size={28} fill="currentColor" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {ride.rating && (
                      <div className="border-t border-purple-400/20 pt-4 mt-4">
                        <p className="text-sm font-bold text-slate-300 mb-2 uppercase tracking-wide">Your rating</p>
                        <div className="flex space-x-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={24}
                              fill={star <= ride.rating! ? 'currentColor' : 'none'}
                              className={star <= ride.rating! ? 'text-yellow-400' : 'text-slate-500'}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeView === 'profile' && (
          <div className="max-w-2xl mx-auto">
            <h1 className="text-4xl font-black text-white mb-8">Profile</h1>
            <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl border border-purple-400/30 p-8">
              <div className="flex items-center space-x-4 mb-6">
                <div className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full p-4">
                  <User className="text-black" size={48} />
                </div>
                <div>
                  <h2 className="text-3xl font-black text-white">{profile?.full_name}</h2>
                  <p className="text-slate-400">{profile?.email}</p>
                </div>
              </div>
              <div className="space-y-4 border-t border-purple-400/20 pt-6">
                <div>
                  <label className="block text-sm font-bold text-slate-400 mb-2 uppercase tracking-wide">
                    Full Name
                  </label>
                  <p className="text-lg font-medium text-white">{profile?.full_name}</p>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-400 mb-2 uppercase tracking-wide">
                    Email
                  </label>
                  <p className="text-lg font-medium text-white">{profile?.email}</p>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-400 mb-2 uppercase tracking-wide">
                    Phone
                  </label>
                  <p className="text-lg font-medium text-white">{profile?.phone || 'Not provided'}</p>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-400 mb-2 uppercase tracking-wide">
                    Account Type
                  </label>
                  <p className="text-lg font-medium bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent capitalize">
                    {profile?.role}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}