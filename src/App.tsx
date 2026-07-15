/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './lib/auth-context.tsx';
import { BrowseView } from './components/BrowseView.tsx';
import { EventDetailView } from './components/EventDetailView.tsx';
import { CreateEventView } from './components/CreateEventView.tsx';
import { OrganizerDashboardView } from './components/OrganizerDashboardView.tsx';
import { CalendarsView } from './components/CalendarsView.tsx';
import { Sparkles, LogOut, Calendar, Plus, Compass, LayoutDashboard, User } from 'lucide-react';

type ActiveView = 'browse' | 'detail' | 'create' | 'dashboard' | 'calendars';

function AppShell() {
  const { user, loading, loginWithGoogle, logout, token } = useAuth();
  const [view, setView] = useState<ActiveView>('browse');
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);

  // Sync state with URL hash router if desired, or let simple local state manage view changes
  const handleSelectEvent = (eventId: number) => {
    setSelectedEventId(eventId);
    setView('detail');
  };

  const handleEventCreated = (eventId: number) => {
    setSelectedEventId(eventId);
    setView('detail');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA]" id="lumora-app-shell">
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
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    className="w-7 h-7 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-black text-white font-bold flex items-center justify-center text-[10px]">
                    {user.displayName?.split(' ').map(n => n[0]).join('').substring(0, 2) || 'JD'}
                  </div>
                )}
                <span className="hidden sm:inline text-xs font-semibold text-[#111111] shrink-0">
                  {user.displayName?.split(' ')[0]}
                </span>
                <button
                  onClick={logout}
                  className="p-1 text-[#999999] hover:text-black rounded-full transition"
                  title="Logout"
                  id="header-logout-btn"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={loginWithGoogle}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#F5F5F5] hover:bg-[#EEEEEE] text-[#111111] text-xs font-semibold rounded-full transition"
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
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-black hover:bg-[#222222] text-white text-xs font-semibold rounded-full transition"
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
            token={token}
          />
        )}

        {view === 'detail' && selectedEventId !== null && (
          <EventDetailView
            eventId={selectedEventId}
            onBack={() => setView('browse')}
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
