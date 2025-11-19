import { useState } from 'react';
import { Zap, Shield, Clock, DollarSign, Star, MapPin } from 'lucide-react';
import AuthModal from './AuthModal';

type LandingPageProps = {
  onGetStarted: () => void;
};

export default function LandingPage({ onGetStarted }: LandingPageProps) {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signup');
  const [authRole, setAuthRole] = useState<'user' | 'driver'>('user');

  const handleOpenAuth = (mode: 'signin' | 'signup', role: 'user' | 'driver') => {
    setAuthMode(mode);
    setAuthRole(role);
    setShowAuthModal(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-900 to-slate-900">
      {/* Navigation */}
      <nav className="bg-black/40 backdrop-blur-md border-b border-purple-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Zap className="text-yellow-400 animate-pulse" size={32} />
              <span className="text-2xl font-bold bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">QuickHail</span>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => handleOpenAuth('signin', 'user')}
                className="text-slate-300 hover:text-white font-medium transition-colors"
              >
                Sign In
              </button>
              <button
                onClick={() => handleOpenAuth('signup', 'user')}
                className="bg-gradient-to-r from-yellow-400 to-orange-500 text-black px-6 py-2 rounded-lg font-semibold hover:shadow-lg hover:shadow-yellow-400/50 transition-all"
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-6xl font-black text-white mb-6 leading-tight">
              Hail Your Ride<br />
              <span className="bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">Instantly</span>
            </h1>
            <p className="text-xl text-slate-300 mb-8">
              Lightning-fast pickups, transparent pricing, and drivers you can trust. The modern way to get around your city.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => handleOpenAuth('signup', 'user')}
                className="bg-gradient-to-r from-yellow-400 to-orange-500 text-black px-8 py-4 rounded-lg font-bold text-lg hover:shadow-2xl hover:shadow-yellow-400/50 transition-all transform hover:scale-105"
              >
                Book a Ride Now
              </button>
              <button
                onClick={() => handleOpenAuth('signup', 'driver')}
                className="bg-white/10 text-white border-2 border-purple-400/50 px-8 py-4 rounded-lg font-bold text-lg hover:bg-white/20 hover:border-purple-400 transition-all backdrop-blur"
              >
                Drive with Us
              </button>
            </div>
          </div>

          {/* Hero Card */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-3xl blur-2xl opacity-20 animate-pulse"></div>
            <div className="relative bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-xl rounded-3xl p-8 border border-purple-400/30 shadow-2xl">
              <div className="bg-black/50 backdrop-blur-sm rounded-2xl p-6 space-y-4 border border-purple-400/20">
                <div className="flex items-center space-x-3">
                  <MapPin className="text-yellow-400 animate-pulse" size={24} />
                  <div className="flex-1">
                    <p className="text-sm text-slate-400">Pickup Location</p>
                    <p className="font-semibold text-white">Downtown Central</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <MapPin className="text-orange-400" size={24} />
                  <div className="flex-1">
                    <p className="text-sm text-slate-400">Drop-off Location</p>
                    <p className="font-semibold text-white">Airport Terminal 2</p>
                  </div>
                </div>
                <div className="border-t border-purple-400/20 pt-4 flex justify-between items-center">
                  <div>
                    <p className="text-sm text-slate-400">Fare Estimate</p>
                    <p className="text-3xl font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">$18.50</p>
                  </div>
                  <button className="bg-gradient-to-r from-yellow-400 to-orange-500 text-black px-6 py-3 rounded-lg font-bold hover:shadow-lg hover:shadow-yellow-400/50 transition-all">
                    Confirm
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 border-t border-purple-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-black text-center text-white mb-12">
            Why QuickHail Wins
          </h2>
          <div className="grid md:grid-cols-4 gap-8">
            <div className="text-center group">
              <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:shadow-lg group-hover:shadow-yellow-400/30 transition-all border border-purple-400/30">
                <Shield className="text-yellow-400" size={32} />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Verified Safe</h3>
              <p className="text-slate-400">
                Every driver vetted with advanced background checks and AI verification
              </p>
            </div>
            <div className="text-center group">
              <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:shadow-lg group-hover:shadow-yellow-400/30 transition-all border border-purple-400/30">
                <DollarSign className="text-orange-400" size={32} />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Fair Pricing</h3>
              <p className="text-slate-400">
                Zero hidden fees, dynamic rates, instant price transparency
              </p>
            </div>
            <div className="text-center group">
              <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:shadow-lg group-hover:shadow-yellow-400/30 transition-all border border-purple-400/30">
                <Zap className="text-yellow-400" size={32} />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Lightning Fast</h3>
              <p className="text-slate-400">
                Average pickup in 2 minutes across major metros
              </p>
            </div>
            <div className="text-center group">
              <div className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:shadow-lg group-hover:shadow-yellow-400/30 transition-all border border-purple-400/30">
                <Star className="text-orange-400" size={32} />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Excellence</h3>
              <p className="text-slate-400">
                4.9★ rated drivers dedicated to your ride experience
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Driver CTA Section */}
      <section className="bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-black text-black mb-6">
            Earn Big with QuickHail
          </h2>
          <p className="text-lg text-black/80 mb-8 max-w-2xl mx-auto">
            Join 50K+ drivers making serious money on flexible schedules. Work when you want, earn what you deserve.
          </p>
          <button
            onClick={() => handleOpenAuth('signup', 'driver')}
            className="bg-black text-yellow-400 px-8 py-4 rounded-lg font-bold text-lg hover:shadow-2xl hover:shadow-black/50 transition-all transform hover:scale-105"
          >
            Start Earning Today
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-black/80 backdrop-blur text-white py-12 border-t border-purple-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Zap size={28} className="text-yellow-400" />
            <span className="text-2xl font-black bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">QuickHail</span>
          </div>
          <p className="text-slate-400">
            The next-gen e-hailing platform
          </p>
          <p className="text-slate-500 text-sm mt-4">
            © 2024 QuickHail. All rights reserved.
          </p>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        initialMode={authMode}
        initialRole={authRole}
      />
    </div>
  );
}