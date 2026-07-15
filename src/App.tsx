/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthProvider, useAuth } from './lib/auth-context.tsx';
import { BrowseView } from './components/BrowseView.tsx';
import { EventDetailView } from './components/EventDetailView.tsx';
import { CreateEventView } from './components/CreateEventView.tsx';
import { OrganizerDashboardView } from './components/OrganizerDashboardView.tsx';
import { CalendarsView } from './components/CalendarsView.tsx';
import { Sparkles, LogOut, Calendar, Plus, Compass, LayoutDashboard, User } from 'lucide-react';

type ActiveView = 'browse' | 'detail' | 'create' | 'dashboard' | 'calendars';

function AppShell() {
  const { user, loading, login, register, logout, token } = useAuth();
  const [view, setView] = useState<ActiveView>('browse');
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);

  // Auth modal interactive states
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSelectEvent = (eventId: number) => {
    setSelectedEventId(eventId);
    setView('detail');
  };

  const handleEventCreated = (eventId: number) => {
    setSelectedEventId(eventId);
    setView('detail');
  };

  const openAuthModal = (tab: 'login' | 'register' = 'login') => {
    setAuthModalTab(tab);
    setLocalError(null);
    setIsAuthModalOpen(true);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    try {
      if (authModalTab === 'login') {
        await login(email, password);
      } else {
        await register(email, password, name || undefined, photoUrl || undefined);
      }
      setIsAuthModalOpen(false);
      // Reset form fields
      setEmail('');
      setPassword('');
      setName('');
      setPhotoUrl('');
    } catch (err: any) {
      setLocalError(err.message || 'Authentication process failed.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA]" id="lumora-app-shell">
      
      {/* Dynamic Native Login / Register Modal */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs animate-fade-in" id="auth-form-modal">
          <div className="bg-white rounded-2xl border border-[#EEEEEE] shadow-2xl max-w-sm w-full overflow-hidden">
            {/* Decorative Top Accent */}
            <div className="h-2 bg-black"></div>
            
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-sm font-bold text-black uppercase font-mono tracking-wider">
                  {authModalTab === 'login' ? 'Welcome Back' : 'Create Account'}
                </h3>
                <button
                  onClick={() => {
                    setIsAuthModalOpen(false);
                    setLocalError(null);
                  }}
                  className="text-[#999999] hover:text-black font-mono font-bold text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {localError && (
                <div className="p-3 mb-4 bg-[#FFF5F5] border border-[#FFE3E3] text-red-600 text-xs rounded-lg font-sans">
                  {localError}
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authModalTab === 'register' && (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Alex Green"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none transition"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1">
                        Photo URL (Optional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://images.unsplash.com/..."
                        value={photoUrl}
                        onChange={(e) => setPhotoUrl(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none transition"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="alex@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none transition"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-black text-white text-xs font-semibold rounded-full hover:bg-[#222222] transition mt-2 cursor-pointer"
                >
                  {authModalTab === 'login' ? 'Sign In' : 'Register Now'}
                </button>
              </form>

              <div className="mt-6 pt-4 border-t border-[#EEEEEE] text-center">
                <button
                  onClick={() => {
                    setAuthModalTab(authModalTab === 'login' ? 'register' : 'login');
                    setLocalError(null);
                  }}
                  className="text-xs text-black font-semibold hover:underline cursor-pointer"
                >
                  {authModalTab === 'login' ? "Don't have an account? Sign Up" : 'Already have an account? Sign In'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. Header Navigation Bar */}
      <header className="sticky top-0 z-40 w-full bg-white border-b border-[#EEEEEE] shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo Brand */}
          <div
            onClick={() => {
              setView('browse');
              setSelectedEventId(null);
            }}
            className="flex items-center gap-2 cursor-pointer select-none shrink-0"
            id="brand-logo"
          >
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white font-bold italic">
              L
            </div>
            <span className="text-xl font-bold tracking-tight text-[#111111]">
              Lumora
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-2">
            <button
              onClick={() => {
                setView('browse');
                setSelectedEventId(null);
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition ${
                view === 'browse' || (view === 'detail' && selectedEventId !== null)
                  ? 'bg-black text-white'
                  : 'text-[#666666] hover:text-black'
              }`}
              id="nav-explore"
            >
              <Compass className="w-4 h-4" /> EXPLORE
            </button>

            <button
              onClick={() => {
                setView('calendars');
                setSelectedEventId(null);
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition ${
                view === 'calendars' ? 'bg-black text-white' : 'text-[#666666] hover:text-black'
              }`}
              id="nav-calendars"
            >
              <Calendar className="w-4 h-4" /> CALENDARS
            </button>

            {user && (
              <button
                onClick={() => {
                  setView('dashboard');
                  setSelectedEventId(null);
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition ${
                  view === 'dashboard' ? 'bg-black text-white' : 'text-[#666666] hover:text-black'
                }`}
                id="nav-dashboard"
              >
                <LayoutDashboard className="w-4 h-4" /> ORGANIZER HUB
              </button>
            )}
          </nav>

          {/* User Auth Portal */}
          <div className="flex items-center gap-3">
            {loading ? (
              <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
            ) : user ? (
              <div className="flex items-center gap-2 bg-[#F5F5F5] p-1 pr-3 rounded-full border border-[#EEEEEE]">
                {user.photoUrl ? (
                  <img
                    src={user.photoUrl}
                    alt={user.name || 'User'}
                    className="w-7 h-7 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-black text-white font-bold flex items-center justify-center text-[10px]">
                    {user.name?.split(' ').map(n => n[0]).join('').substring(0, 2) || 'U'}
                  </div>
                )}
                <span className="hidden sm:inline text-xs font-semibold text-[#111111] shrink-0">
                  {user.name?.split(' ')[0]}
                </span>
                <button
                  onClick={logout}
                  className="p-1 text-[#999999] hover:text-black rounded-full transition cursor-pointer"
                  title="Logout"
                  id="header-logout-btn"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => openAuthModal('login')}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#F5F5F5] hover:bg-[#EEEEEE] text-[#111111] text-xs font-semibold rounded-full transition cursor-pointer"
                id="header-login-btn"
              >
                <User className="w-3.5 h-3.5" /> Log In
              </button>
            )}

            {/* Quick Action (Create Event) */}
            {user && (
              <button
                onClick={() => {
                  setView('create');
                  setSelectedEventId(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-black hover:bg-[#222222] text-white text-xs font-semibold rounded-full transition cursor-pointer"
                id="header-create-btn"
              >
                <Plus className="w-3.5 h-3.5" /> Create Event
              </button>
            )}
          </div>
        </div>

        {/* Mobile Nav Header Bar */}
        <div className="md:hidden flex border-t border-[#EEEEEE] bg-white">
          <button
            onClick={() => {
              setView('browse');
              setSelectedEventId(null);
            }}
            className={`flex-1 py-3 text-center text-[10px] font-semibold uppercase tracking-wider ${
              view === 'browse' || view === 'detail' ? 'text-black border-b-2 border-black' : 'text-[#666666]'
            }`}
          >
            Explore
          </button>
          <button
            onClick={() => {
              setView('calendars');
              setSelectedEventId(null);
            }}
            className={`flex-1 py-3 text-center text-[10px] font-semibold uppercase tracking-wider ${
              view === 'calendars' ? 'text-black border-b-2 border-black' : 'text-[#666666]'
            }`}
          >
            Calendars
          </button>
          {user && (
            <button
              onClick={() => {
                setView('dashboard');
                setSelectedEventId(null);
              }}
              className={`flex-1 py-3 text-center text-[10px] font-semibold uppercase tracking-wider ${
                view === 'dashboard' ? 'text-black border-b-2 border-black' : 'text-[#666666]'
              }`}
            >
              Organizer Hub
            </button>
          )}
        </div>
      </header>

      {/* 2. Main Canvas Body */}
      <main className="flex-1 w-full bg-[#FAFAFA]" id="main-content-canvas">
        {view === 'browse' && (
          <BrowseView
            onSelectEvent={handleSelectEvent}
            onNavigateToCreate={() => setView('create')}
            onOpenAuthModal={() => openAuthModal('login')}
            token={token}
          />
        )}

        {view === 'detail' && selectedEventId !== null && (
          <EventDetailView
            eventId={selectedEventId}
            onBack={() => setView('browse')}
            onOpenAuthModal={() => openAuthModal('login')}
            token={token}
          />
        )}

        {view === 'create' && token !== null && (
          <CreateEventView
            onBack={() => setView('browse')}
            onEventCreated={handleEventCreated}
            token={token}
          />
        )}

        {view === 'dashboard' && token !== null && (
          <OrganizerDashboardView
            onSelectEvent={handleSelectEvent}
            token={token}
          />
        )}

        {view === 'calendars' && (
          <CalendarsView
            token={token}
            onSelectEvent={handleSelectEvent}
          />
        )}
      </main>

      {/* 3. Footer Section */}
      <footer className="bg-white border-t border-gray-100 py-8 shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-gray-400 font-mono flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <span>&copy; {new Date().getFullYear()} Lumora platform clone. All rights reserved.</span>
          <span className="flex items-center gap-1.5 justify-center">
            <Sparkles className="w-3.5 h-3.5 text-blue-500" /> Inspired by Luma
          </span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
