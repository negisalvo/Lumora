import React, { useEffect, useState } from 'react';
import {
  Users,
  Search,
  Download,
  Check,
  X,
  Clock,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Award,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../lib/auth-context.tsx';
import { Event, Registration, ReferralStat } from '../types.ts';

interface OrganizerDashboardViewProps {
  onSelectEvent: (eventId: number) => void;
  token: string;
}

export const OrganizerDashboardView: React.FC<OrganizerDashboardViewProps> = ({
  onSelectEvent,
  token,
}) => {
  const { user } = useAuth();
  const [myEvents, setMyEvents] = useState<Event[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  // Active Management State
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [guests, setGuests] = useState<Registration[]>([]);
  const [referralsLeaderboard, setReferralsLeaderboard] = useState<ReferralStat[]>([]);
  const [loadingGuests, setLoadingGuests] = useState(false);
  const [guestSearch, setGuestSearch] = useState('');

  const fetchMyEvents = async () => {
    try {
      setLoadingEvents(true);
      const res = await fetch('/api/events?tab=mine', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMyEvents(data);
      }
    } catch (err) {
      console.error('Failed to load owned events:', err);
    } finally {
      setLoadingEvents(false);
    }
  };

  const loadGuestListAndAnalytics = async (ev: Event) => {
    try {
      setLoadingGuests(true);
      setSelectedEvent(ev);

      // Guest list
      const resGuests = await fetch(`/api/events/${ev.id}/guests?search=${encodeURIComponent(guestSearch)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (resGuests.ok) {
        const guestData = await resGuests.json();
        setGuests(guestData);
      }

      // Referrals leaderboard
      const resRefs = await fetch(`/api/events/${ev.id}/referrals`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (resRefs.ok) {
        const refData = await resRefs.json();
        setReferralsLeaderboard(refData);
      }
    } catch (err) {
      console.error('Failed to load analytics details:', err);
    } finally {
      setLoadingGuests(false);
    }
  };

  useEffect(() => {
    fetchMyEvents();
  }, [token]);

  useEffect(() => {
    if (selectedEvent) {
      loadGuestListAndAnalytics(selectedEvent);
    }
  }, [guestSearch]);

  const handleUpdateStatus = async (regId: number, status: 'approved' | 'waitlisted' | 'rejected') => {
    if (!selectedEvent) return;
    try {
      const res = await fetch(`/api/registrations/${regId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        // Reload guests list to reflect status change
        loadGuestListAndAnalytics(selectedEvent);
      }
    } catch (err) {
      console.error('Guest status update failed:', err);
    }
  };

  const handleExportGuestsCSV = () => {
    if (!selectedEvent || guests.length === 0) return;

    // Compile CSV Rows
    const csvHeaders = ['Registration ID', 'Guest Name', 'Email Address', 'Status', 'Ticket Type', 'Dietary Prefs', 'Referrer UID', 'RSVP Date'];
    const csvRows = guests.map((g) => {
      const answers = g.customAnswers ? JSON.stringify(g.customAnswers).replace(/"/g, '""') : '';
      return [
        g.id,
        `"${g.guestName}"`,
        `"${g.guestEmail}"`,
        g.status,
        g.ticketType,
        `"${answers}"`,
        g.referralCode || '',
        g.createdAt || '',
      ];
    });

    const csvContent = [csvHeaders.join(','), ...csvRows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.setAttribute('href', url);
    link.setAttribute('download', `Lumora_Guests_Event_${selectedEvent.id}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="organizer-dashboard-container">
      {/* Top Welcome Panel */}
      <div className="mb-10 bg-white p-6 sm:p-8 rounded-2xl border border-[#EEEEEE]">
        <h1 className="text-3xl font-black text-black tracking-tight mb-1">
          Organizer Hub
        </h1>
        <p className="text-[#666666] text-xs">
          Track registrations, verify attendance, export guest sheets, and monitor word-of-mouth invitations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Col: Owned Events List */}
        <div className="lg:col-span-4 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#999999] font-mono">
            My Launched Events ({myEvents.length})
          </h3>

          {loadingEvents ? (
            <div className="p-10 text-center bg-white border border-[#EEEEEE] rounded-xl">
              <div className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-xs font-mono text-gray-400">Loading events list...</p>
            </div>
          ) : myEvents.length === 0 ? (
            <div className="p-8 text-center bg-white border border-[#EEEEEE] rounded-xl">
              <Users className="w-8 h-8 text-[#CCCCCC] mx-auto mb-2" />
              <h4 className="text-xs font-bold text-[#111111] uppercase font-mono">No events hosted yet</h4>
              <p className="text-xs text-[#666666] mt-1">Start hosting to see analytics here!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {myEvents.map((ev) => {
                const isSelected = selectedEvent?.id === ev.id;
                return (
                  <div
                    key={ev.id}
                    onClick={() => loadGuestListAndAnalytics(ev)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer text-left ${
                      isSelected
                        ? 'bg-black text-white border-black shadow-xs'
                        : 'bg-white border-[#EEEEEE] hover:border-black text-[#111111]'
                    }`}
                    id={`dashboard-ev-${ev.id}`}
                  >
                    <span className={`block text-[10px] font-bold font-mono uppercase mb-1 ${
                      isSelected ? 'text-[#CCCCCC]' : 'text-black'
                    }`}>
                      {new Date(ev.startDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                    <h4 className="font-bold text-sm font-sans line-clamp-1">
                      {ev.title}
                    </h4>
                    <div className="flex items-center justify-between mt-3 text-xs">
                      <span className={`font-mono text-[10px] ${
                        isSelected ? 'text-white/60' : 'text-[#666666]'
                      }`}>{ev.location}</span>
                      <ChevronRight className={`w-4 h-4 ${isSelected ? 'text-white/40' : 'text-[#CCCCCC]'}`} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Col: Active Guest Management / Analytics details */}
        <div className="lg:col-span-8">
          {selectedEvent ? (
            <div className="space-y-8 animate-fade-in">
              {/* Event detail overview */}
              <div className="bg-white p-6 rounded-2xl border border-[#EEEEEE] flex items-center justify-between flex-wrap gap-4">
                <div>
                  <span className="text-[10px] font-bold text-[#999999] font-mono uppercase">Currently Managing</span>
                  <h2 className="text-xl font-bold text-black font-sans mt-0.5">{selectedEvent.title}</h2>
                </div>
                <button
                  onClick={() => onSelectEvent(selectedEvent.id)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-black border-b border-black hover:opacity-80 transition pb-0.5"
                >
                  View Public Page <ExternalLink className="w-3 h-3" />
                </button>
              </div>

              {/* Referral analytics section */}
              <div className="bg-white p-6 rounded-2xl border border-[#EEEEEE]">
                <h3 className="text-xs font-bold text-black uppercase font-mono tracking-wider flex items-center gap-1.5 mb-5">
                  <TrendingUp className="w-4 h-4 text-black" /> Referral Invite Analytics
                </h3>

                {referralsLeaderboard.length === 0 ? (
                  <p className="text-xs text-[#666666] font-mono text-center py-4 bg-[#F5F5F5] rounded-lg">
                    No word-of-mouth invitations recorded for this event yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <span className="block text-[10px] font-bold text-[#999999] font-mono uppercase tracking-wider mb-2">
                      INFLUENCER LEADERBOARD
                    </span>
                    {referralsLeaderboard.map((stat, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-3 bg-[#F5F5F5] rounded-xl border border-[#EEEEEE]"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-white border border-[#EEEEEE] rounded-lg flex items-center justify-center font-bold text-black text-xs font-mono">
                            {i === 0 ? <Award className="w-4 h-4 text-black" /> : `#${i + 1}`}
                          </div>
                          {stat.referrerPhoto ? (
                            <img
                              src={stat.referrerPhoto}
                              alt={stat.referrerName}
                              className="w-8 h-8 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-black text-white font-bold text-xs flex items-center justify-center">
                              {stat.referrerName.charAt(0)}
                            </div>
                          )}
                          <div>
                            <span className="block text-xs font-bold text-black font-sans">
                              {stat.referrerName}
                            </span>
                            <span className="block text-[10px] text-[#666666] font-mono">{stat.referrerEmail}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 px-3 py-1 bg-black text-white text-[10px] font-bold rounded-full font-mono">
                          <Sparkles className="w-3 h-3" /> {stat.inviteCount} joins referred
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Guest list management queue */}
              <div className="bg-white rounded-2xl border border-[#EEEEEE] overflow-hidden">
                <div className="p-5 border-b border-[#EEEEEE] flex items-center justify-between flex-wrap gap-3">
                  <h3 className="text-xs font-bold text-black uppercase font-mono tracking-wider flex items-center gap-1.5">
                    <Users className="w-4.5 h-4.5 text-black" /> Registered Guests ({guests.length})
                  </h3>

                  <div className="flex items-center gap-2">
                    <div className="relative max-w-xs w-full">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#999999]" />
                      <input
                        type="text"
                        placeholder="Search guests..."
                        value={guestSearch}
                        onChange={(e) => setGuestSearch(e.target.value)}
                        className="pl-8 pr-3 py-1 bg-[#F5F5F5] border-none rounded-lg text-xs outline-none focus:ring-1 focus:ring-black transition"
                      />
                    </div>
                    {guests.length > 0 && (
                      <button
                        onClick={handleExportGuestsCSV}
                        className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#F5F5F5] hover:bg-[#EEEEEE] text-black text-xs font-bold rounded-full transition shrink-0 cursor-pointer"
                        title="Export guest sheet to CSV"
                      >
                        <Download className="w-3 h-3" /> CSV
                      </button>
                    )}
                  </div>
                </div>

                {loadingGuests ? (
                  <div className="py-20 text-center">
                    <div className="w-8 h-8 border-2 border-black border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                    <p className="text-xs font-mono text-[#999999]">Loading guest sheet...</p>
                  </div>
                ) : guests.length === 0 ? (
                  <div className="py-16 text-center text-[#999999] text-xs font-mono">
                    {guestSearch ? 'No guests matching search' : 'No attendees on guest list yet.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#F5F5F5] text-[#999999] uppercase font-mono tracking-wider border-b border-[#EEEEEE] text-[9px]">
                          <th className="p-4 font-bold">Guest Details</th>
                          <th className="p-4 font-bold">RSVP Status</th>
                          <th className="p-4 font-bold">Ticket Tier</th>
                          <th className="p-4 font-bold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {guests.map((g) => (
                          <tr key={g.id} className="border-b border-[#EEEEEE] hover:bg-[#F5F5F5]/40">
                            <td className="p-4">
                              <span className="block font-bold text-black font-sans text-sm">{g.guestName}</span>
                              <span className="block text-[#666666] mt-0.5">{g.guestEmail}</span>
                              {g.customAnswers?.dietary && (
                                <span className="inline-block mt-1 px-2 py-0.5 bg-[#F5F5F5] border border-[#EEEEEE] text-black rounded-md text-[9px] font-mono leading-none">
                                  Diet: {g.customAnswers.dietary}
                                </span>
                              )}
                            </td>
                            <td className="p-4">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase font-mono ${
                                  g.status === 'approved'
                                    ? 'bg-[#E8F5E9] text-[#2E7D32]'
                                    : g.status === 'pending'
                                    ? 'bg-[#F5F5F5] text-[#666666]'
                                    : g.status === 'waitlisted'
                                    ? 'bg-[#FFF9DB] text-[#F08C00]'
                                    : 'bg-[#FFF5F5] text-red-700'
                                }`}
                              >
                                {g.status}
                              </span>
                            </td>
                            <td className="p-4 font-semibold uppercase text-[10px] font-mono text-[#666666]">
                              {g.ticketType}
                            </td>
                            <td className="p-4 text-right shrink-0">
                              <div className="flex items-center justify-end gap-1.5">
                                {g.status !== 'approved' && (
                                  <button
                                    onClick={() => handleUpdateStatus(g.id, 'approved')}
                                    className="p-1.5 bg-[#F5F5F5] hover:bg-[#EEEEEE] text-black border border-[#EEEEEE] rounded-lg transition cursor-pointer"
                                    title="Approve Guest Spot"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {g.status !== 'waitlisted' && (
                                  <button
                                    onClick={() => handleUpdateStatus(g.id, 'waitlisted')}
                                    className="p-1.5 bg-[#F5F5F5] hover:bg-[#EEEEEE] text-black border border-[#EEEEEE] rounded-lg transition cursor-pointer"
                                    title="Move to Waitlist"
                                  >
                                    <Clock className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {g.status !== 'rejected' && (
                                  <button
                                    onClick={() => handleUpdateStatus(g.id, 'rejected')}
                                    className="p-1.5 bg-[#FFF5F5] hover:bg-[#FFE3E3] text-red-600 border border-[#FFE3E3] rounded-lg transition cursor-pointer"
                                    title="Reject Registration"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border-2 border-dashed border-[#EEEEEE] rounded-2xl p-16 text-center text-[#666666] max-w-lg mx-auto">
              <TrendingUp className="w-12 h-12 text-[#CCCCCC] mx-auto mb-4" />
              <h3 className="text-lg font-black text-black font-sans mb-1">Select Event</h3>
              <p className="text-xs text-[#666666] max-w-xs mx-auto mb-6">
                Pick an event from your hosted list on the left to track registrations, review invite stats, and approve guest RSVPs.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
