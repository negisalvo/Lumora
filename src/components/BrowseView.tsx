import React, { useEffect, useState } from 'react';
import { Calendar, MapPin, Users, Search, Plus, Sparkles, Filter, Lock, Unlock } from 'lucide-react';
import { useAuth } from '../lib/auth-context.tsx';
import { EventWithStats } from '../types.ts';

interface BrowseViewProps {
  onSelectEvent: (eventId: number) => void;
  onNavigateToCreate: () => void;
  onOpenAuthModal?: () => void;
  token: string | null;
}

export const BrowseView: React.FC<BrowseViewProps> = ({
  onSelectEvent,
  onNavigateToCreate,
  onOpenAuthModal,
  token,
}) => {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventWithStats[]>([]);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'mine' | 'attending'>('all');
  const [loading, setLoading] = useState(true);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch(`/api/events?search=${encodeURIComponent(search)}&tab=${tab}`, {
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        setEvents(data);
      }
    } catch (err) {
      console.error('Error fetching events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [search, tab, token]);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="browse-view-container">
      {/* Hero Header */}
      <div className="text-center py-12 sm:py-16 bg-white rounded-2xl border border-[#EEEEEE] mb-10 overflow-hidden relative">
        <div className="relative z-10 max-w-2xl mx-auto px-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-[#F5F5F5] text-black mb-4 font-mono">
            <Sparkles className="w-3.5 h-3.5" /> THE NEW STANDARD FOR EVENTS
          </span>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-[#111111] mb-4">
            Lumora Events
          </h1>
          <p className="text-sm text-[#666666] mb-8 leading-relaxed max-w-xl mx-auto">
            Create memorable landing pages, coordinate registrations, collect payments, host calendar calendars, and chat live with your community.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            {user ? (
              <button
                onClick={onNavigateToCreate}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-black hover:bg-[#222222] text-white font-semibold text-xs rounded-full transition"
                id="hero-create-btn"
              >
                <Plus className="w-4 h-4" /> Create Your First Event
              </button>
            ) : (
              <button
                onClick={onOpenAuthModal}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-black hover:bg-[#222222] text-white font-semibold text-xs rounded-full transition"
                id="hero-login-btn"
              >
                Sign In to Host Events
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Discovery Workspace */}
      <div className="bg-white rounded-2xl border border-[#EEEEEE] p-6">
        {/* Controls Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          {/* Tabs */}
          <div className="flex bg-[#F5F5F5] p-1 rounded-xl self-start border border-[#EEEEEE]">
            <button
              onClick={() => setTab('all')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                tab === 'all'
                  ? 'bg-white text-black shadow-xs'
                  : 'text-[#666666] hover:text-black'
              }`}
              id="tab-all-events"
            >
              Explore Events
            </button>
            {user && (
              <>
                <button
                  onClick={() => setTab('mine')}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    tab === 'mine'
                      ? 'bg-white text-black shadow-xs'
                      : 'text-[#666666] hover:text-black'
                  }`}
                  id="tab-my-events"
                >
                  My Events
                </button>
                <button
                  onClick={() => setTab('attending')}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    tab === 'attending'
                      ? 'bg-white text-black shadow-xs'
                      : 'text-[#666666] hover:text-black'
                  }`}
                  id="tab-attending-events"
                >
                  My RSVPs
                </button>
              </>
            )}
          </div>

          {/* Search */}
          <div className="relative flex-1 max-w-md w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#999999]" />
            <input
              type="text"
              placeholder="Search by event title or city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#F5F5F5] border-none rounded-full py-2 pl-9 pr-4 text-xs focus:ring-1 focus:ring-black outline-none transition"
              id="search-events-input"
            />
          </div>
        </div>

        {/* List of Events */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[#666666] mt-4 font-mono text-xs">Synchronizing Events...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-[#EEEEEE] rounded-xl bg-[#FAFAFA]">
            <Filter className="w-12 h-12 text-[#CCCCCC] mx-auto mb-4" />
            <h3 className="text-sm font-bold text-black mb-1">
              No Events Found
            </h3>
            <p className="text-[#666666] max-w-xs mx-auto text-xs mb-6">
              {search
                ? "We couldn't find anything matching your search. Try adjusting your terms!"
                : "There are no events registered yet. Be the first to launch an event!"}
            </p>
            {user && (
              <button
                onClick={onNavigateToCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-black hover:bg-[#222222] text-white text-xs font-semibold rounded-full transition"
                id="create-first-event-empty-btn"
              >
                <Plus className="w-4 h-4" /> Create Event
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <div
                key={event.id}
                onClick={() => onSelectEvent(event.id)}
                className="group flex flex-col bg-white border border-[#EEEEEE] hover:border-black rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 relative"
                id={`event-card-${event.id}`}
              >
                {/* Cover Image Placeholder */}
                <div className="h-44 bg-[#F5F5F5] relative overflow-hidden">
                  {event.coverImage ? (
                    <img
                      src={event.coverImage}
                      alt={event.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-102 transition duration-500"
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center text-[#999999]"
                      style={{
                        background: `linear-gradient(135deg, ${event.themeColor || '#CCCCCC'} 0%, #E5E7EB 100%)`,
                      }}
                    >
                      <span className="text-2xl font-black italic tracking-widest uppercase opacity-40">
                        LUMORA
                      </span>
                    </div>
                  )}
                  {/* Status Badges */}
                  <div className="absolute top-3 right-3 flex flex-col gap-1.5">
                    {event.isPrivate ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold bg-black text-white uppercase tracking-wider">
                        <Lock className="w-3 h-3" /> Private
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold bg-white text-black border border-[#EEEEEE] uppercase tracking-wider">
                        <Unlock className="w-3 h-3" /> Public
                      </span>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 flex flex-col flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider font-mono text-[#666666] mb-1.5">
                    {formatDate(event.startDate)}
                  </span>
                  <h3 className="text-base font-bold text-black group-hover:underline transition mb-2 line-clamp-1">
                    {event.title}
                  </h3>
                  <p className="text-xs text-[#666666] leading-relaxed line-clamp-2 mb-6 flex-1">
                    {event.description}
                  </p>

                  <hr className="border-[#EEEEEE] mb-4" />

                  {/* Metadata Row */}
                  <div className="flex items-center justify-between text-[#666666] text-xs font-mono">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#999999] shrink-0" />
                      <span className="line-clamp-1">{event.location}</span>
                    </div>
                    <div className="flex items-center gap-1 px-2.5 py-1 bg-[#F5F5F5] border border-[#EEEEEE] rounded-lg shrink-0">
                      <Users className="w-3 h-3 text-[#999999]" />
                      <span className="text-[10px] font-bold text-black">{event.guestCount || 0} attending</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
