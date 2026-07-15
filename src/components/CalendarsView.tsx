import React, { useEffect, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  BookOpen,
  ArrowLeft,
  Users,
  Grid,
  Trash2,
  Lock,
  Unlock,
  AlertCircle,
  ExternalLink,
  Search,
} from 'lucide-react';
import { useAuth } from '../lib/auth-context.tsx';
import { CalendarWithEventCount, Event } from '../types.ts';

interface CalendarsViewProps {
  token: string | null;
  onSelectEvent: (eventId: number) => void;
}

export const CalendarsView: React.FC<CalendarsViewProps> = ({
  token,
  onSelectEvent,
}) => {
  const { user } = useAuth();
  const [calendars, setCalendars] = useState<CalendarWithEventCount[]>([]);
  const [loading, setLoading] = useState(true);

  // Creation State
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Active Selected Calendar State
  const [selectedCalendar, setSelectedCalendar] = useState<any | null>(null);
  const [calendarEventsList, setCalendarEventsList] = useState<Event[]>([]);
  const [loadingCalendarDetail, setLoadingCalendarDetail] = useState(false);

  // Add Event to Calendar Selection list
  const [allPublicEvents, setAllPublicEvents] = useState<Event[]>([]);
  const [selectedEventToAdd, setSelectedEventToAdd] = useState<string>('');

  const fetchCalendars = async () => {
    try {
      setLoading(true);
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch('/api/calendars', { headers });
      if (res.ok) {
        const data = await res.json();
        setCalendars(data);
      }
    } catch (err) {
      console.error('Failed to load calendars list:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPublicEventsForMapping = async () => {
    try {
      const res = await fetch('/api/events');
      if (res.ok) {
        const data = await res.json();
        setAllPublicEvents(data);
      }
    } catch (err) {
      console.error('Failed to load events for mapping selection:', err);
    }
  };

  const loadCalendarDetail = async (calId: number) => {
    try {
      setLoadingCalendarDetail(true);
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch(`/api/calendars/${calId}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setSelectedCalendar(data.calendar);
        setCalendarEventsList(data.events);
      }
    } catch (err) {
      console.error('Failed to load calendar events map:', err);
    } finally {
      setLoadingCalendarDetail(false);
    }
  };

  useEffect(() => {
    fetchCalendars();
    fetchPublicEventsForMapping();
  }, [token]);

  const handleCreateCalendar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setCreateError(null);
      const res = await fetch('/api/calendars', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, description, isPrivate }),
      });

      if (res.ok) {
        setName('');
        setDescription('');
        setIsPrivate(false);
        setShowCreateForm(false);
        fetchCalendars(); // Reload list
      } else {
        const errData = await res.json();
        setCreateError(errData.error || 'Failed to create calendar.');
      }
    } catch (err) {
      setCreateError('Connection error. Try again.');
    }
  };

  const handleAddEventToCalendar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCalendar || !selectedEventToAdd) return;

    try {
      const res = await fetch(`/api/calendars/${selectedCalendar.id}/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ eventId: parseInt(selectedEventToAdd) }),
      });

      if (res.ok) {
        setSelectedEventToAdd('');
        loadCalendarDetail(selectedCalendar.id); // Refresh mapped events list
        fetchCalendars(); // Refresh event counts in side-list
      }
    } catch (err) {
      console.error('Failed to add event to calendar:', err);
    }
  };

  const handleRemoveEventFromCalendar = async (eventId: number) => {
    if (!selectedCalendar) return;

    try {
      const res = await fetch(`/api/calendars/${selectedCalendar.id}/events/${eventId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        loadCalendarDetail(selectedCalendar.id); // Refresh list
        fetchCalendars(); // Refresh side counts
      }
    } catch (err) {
      console.error('Failed to delete mapped event:', err);
    }
  };

  const handleMockSubscribe = () => {
    if (!selectedCalendar) return;
    alert(`Subscription Success! Feed URL:\nwebcal://${window.location.host}/feeds/calendar_${selectedCalendar.id}.ics\n\nAdded to your Google Calendar & Apple Calendar!`);
  };

  const isOwner = selectedCalendar && user && selectedCalendar.ownerId === user.uid;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="calendars-view-container">
      {/* Upper info card */}
      <div className="mb-10 bg-white p-6 sm:p-8 rounded-2xl border border-[#EEEEEE]">
        <h1 className="text-3xl font-black text-[#111111] tracking-tight mb-1">
          Calendars Hub
        </h1>
        <p className="text-[#666666] text-xs">
          Subscribe to curated public event feeds, bundle multiple listings into private calendars, or distribute your schedules.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left column: calendars directory */}
        <div className="lg:col-span-4 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#999999] font-mono">
              Available Calendars
            </h3>
            {user && (
              <button
                onClick={() => setShowCreateForm(!showCreateForm)}
                className="inline-flex items-center gap-1 text-xs font-bold text-black hover:underline cursor-pointer"
                id="show-create-calendar-btn"
              >
                <Plus className="w-3.5 h-3.5" /> Create Feed
              </button>
            )}
          </div>

          {/* Creation form */}
          {showCreateForm && (
            <form
              onSubmit={handleCreateCalendar}
              className="p-4 bg-white border border-[#EEEEEE] rounded-2xl space-y-4 animate-fade-in"
              id="create-calendar-form"
            >
              <h4 className="text-xs font-bold text-black">New Calendar Feed</h4>

              {createError && (
                <div className="p-2.5 bg-[#FFF5F5] border border-[#FFE3E3] text-red-600 text-[11px] rounded-lg">
                  {createError}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-[#666666] font-mono uppercase mb-1">Feed Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SF Design Week Sessions"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#666666] font-mono uppercase mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Details about this feed..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none"
                ></textarea>
              </div>

              {/* Privacy option */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="cal-privacy-checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="w-3.5 h-3.5 text-black border-[#EEEEEE] rounded focus:ring-black cursor-pointer"
                />
                <label htmlFor="cal-privacy-checkbox" className="text-xs text-[#666666] select-none cursor-pointer flex items-center gap-1">
                  Private Feed (My Eyes Only)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EEEEEE]">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-3 py-1.5 bg-[#F5F5F5] text-[#666666] text-xs font-semibold rounded-full hover:bg-[#EEEEEE]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-black text-white text-xs font-semibold rounded-full hover:bg-[#222222]"
                >
                  Create
                </button>
              </div>
            </form>
          )}

          {/* Directory list of feeds */}
          {loading ? (
            <div className="p-8 text-center bg-white border border-[#EEEEEE] rounded-2xl">
              <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-xs font-mono text-[#999999]">Loading directories...</p>
            </div>
          ) : calendars.length === 0 ? (
            <div className="p-8 text-center bg-white border border-[#EEEEEE] rounded-2xl text-[#999999] text-xs font-mono">
              No calendar feeds created yet.
            </div>
          ) : (
            <div className="space-y-3">
              {calendars.map((cal) => (
                <div
                  key={cal.id}
                  onClick={() => loadCalendarDetail(cal.id)}
                  className={`p-4 rounded-2xl border transition text-left cursor-pointer ${
                    selectedCalendar?.id === cal.id
                      ? 'bg-black text-white border-black shadow-xs'
                      : 'bg-white border-[#EEEEEE] hover:border-black'
                  }`}
                  id={`cal-sidebar-card-${cal.id}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <h4 className={`font-bold text-xs line-clamp-1 ${selectedCalendar?.id === cal.id ? 'text-white' : 'text-black'}`}>{cal.name}</h4>
                    {cal.isPrivate ? (
                      <Lock className={`w-3.5 h-3.5 shrink-0 ${selectedCalendar?.id === cal.id ? 'text-gray-400' : 'text-[#999999]'}`} />
                    ) : (
                      <Unlock className={`w-3.5 h-3.5 shrink-0 ${selectedCalendar?.id === cal.id ? 'text-gray-500' : 'text-[#CCCCCC]'}`} />
                    )}
                  </div>
                  <p className={`text-[11px] line-clamp-1 mb-3 ${selectedCalendar?.id === cal.id ? 'text-gray-300' : 'text-[#666666]'}`}>{cal.description || 'No description'}</p>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-mono ${selectedCalendar?.id === cal.id ? 'bg-[#222222] border border-[#333333] text-gray-300' : 'bg-[#F5F5F5] border border-[#EEEEEE] text-[#666666]'}`}>
                    <BookOpen className="w-3 h-3" /> {cal.eventCount || 0} mapped events
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right column: calendar detailed view */}
        <div className="lg:col-span-8">
          {selectedCalendar ? (
            <div className="space-y-8 animate-fade-in" id="calendar-detail-section">
              {/* Feed Meta Card */}
              <div className="bg-white p-6 rounded-2xl border border-[#EEEEEE] space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <span className="block text-[10px] font-bold text-[#999999] font-mono uppercase tracking-wider">CURATED FEED DETAILS</span>
                    <h2 className="text-xl font-black text-black mt-0.5 flex items-center gap-2">
                      <CalendarIcon className="w-5 h-5 text-black" /> {selectedCalendar.name}
                    </h2>
                  </div>
                  <button
                    onClick={handleMockSubscribe}
                    className="px-4 py-2 bg-black hover:bg-[#222222] text-white text-xs font-semibold rounded-full transition cursor-pointer"
                    id="mock-subscribe-btn"
                  >
                    Subscribe Feed
                  </button>
                </div>
                <p className="text-[#666666] text-xs leading-relaxed">{selectedCalendar.description || 'No detailed description added.'}</p>
              </div>

              {/* Event Adding Manager for Owner */}
              {isOwner && (
                <div className="bg-white p-6 rounded-2xl border border-[#EEEEEE] space-y-4">
                  <div>
                    <h3 className="text-xs font-bold text-black uppercase tracking-wider">Manage Feed: Map Event</h3>
                    <p className="text-xs text-[#666666] mt-0.5">As the owner of this curated feed, you can map public events to compile schedules.</p>
                  </div>

                  <form onSubmit={handleAddEventToCalendar} className="flex gap-2.5">
                    <select
                      required
                      value={selectedEventToAdd}
                      onChange={(e) => setSelectedEventToAdd(e.target.value)}
                      className="flex-1 px-3 py-2 bg-[#F5F5F5] border-none rounded-xl text-xs focus:ring-1 focus:ring-black outline-none"
                    >
                      <option value="">-- Choose a Public Event to Map --</option>
                      {allPublicEvents
                        .filter((ev) => !calendarEventsList.some((p) => p.id === ev.id))
                        .map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.title} (Starts: {new Date(ev.startDate).toLocaleDateString()})
                          </option>
                        ))}
                    </select>
                    <button
                      type="submit"
                      disabled={!selectedEventToAdd}
                      className="px-4 py-2 bg-black hover:bg-[#222222] disabled:opacity-50 text-white text-xs font-semibold rounded-full transition shrink-0 cursor-pointer"
                    >
                      Map Event
                    </button>
                  </form>
                </div>
              )}

              {/* Curated Events Map Listing */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#999999] font-mono">
                  CURATED TIMELINE ({calendarEventsList.length})
                </h3>

                {loadingCalendarDetail ? (
                  <div className="p-10 text-center bg-white border border-[#EEEEEE] rounded-2xl">
                    <div className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    <p className="text-xs font-mono text-[#999999]">Loading timeline...</p>
                  </div>
                ) : calendarEventsList.length === 0 ? (
                  <div className="p-10 text-center bg-white border border-dashed border-[#EEEEEE] rounded-2xl text-[#999999] text-xs font-mono">
                    There are no events currently curated into this timeline feed.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {calendarEventsList.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-4 bg-white border border-[#EEEEEE] rounded-2xl flex items-center justify-between gap-4"
                        id={`cal-detail-ev-${ev.id}`}
                      >
                        <div className="flex gap-4 items-start">
                          <div className="w-12 h-12 rounded-lg bg-[#F5F5F5] border border-[#EEEEEE] flex flex-col items-center justify-center font-mono shrink-0">
                            <span className="text-[10px] font-bold text-black leading-none uppercase">
                              {new Date(ev.startDate).toLocaleDateString([], { month: 'short' })}
                            </span>
                            <span className="text-xs font-black text-black leading-none mt-1">
                              {new Date(ev.startDate).toLocaleDateString([], { day: 'numeric' })}
                            </span>
                          </div>

                          <div>
                            <h4
                              onClick={() => onSelectEvent(ev.id)}
                              className="font-bold text-black text-xs hover:underline transition cursor-pointer"
                            >
                              {ev.title}
                            </h4>
                            <p className="text-[10px] text-[#666666] mt-1 flex items-center gap-1.5 font-mono">
                              <span>{new Date(ev.startDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              <span>•</span>
                              <span className="line-clamp-1">{ev.location}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onSelectEvent(ev.id)}
                            className="p-1.5 hover:bg-[#F5F5F5] text-black rounded-lg transition cursor-pointer"
                            title="Inspect Event details"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </button>
                          {isOwner && (
                            <button
                              onClick={() => handleRemoveEventFromCalendar(ev.id)}
                              className="p-1.5 hover:bg-black hover:text-white text-[#666666] rounded-lg transition cursor-pointer"
                              title="Remove Event from curated Feed"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-dashed border-[#EEEEEE] rounded-2xl p-16 text-center text-[#666666] max-w-lg mx-auto">
              <CalendarIcon className="w-12 h-12 text-[#CCCCCC] mx-auto mb-4" />
              <h3 className="text-sm font-bold text-black mb-1">Select Curated Feed</h3>
              <p className="text-xs text-[#666666] max-w-xs mx-auto leading-relaxed">
                Explore custom curations from the directory listings, create custom event bundles, and subscribe to standard calendar calendars.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
