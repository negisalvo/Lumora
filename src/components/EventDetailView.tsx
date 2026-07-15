import React, { useEffect, useState, useRef } from 'react';
import {
  Calendar,
  MapPin,
  Users,
  MessageSquare,
  Share2,
  Clock,
  Lock,
  ArrowLeft,
  ChevronRight,
  Send,
  Ticket,
  CheckCircle,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../lib/auth-context.tsx';
import { EventWithStats, Message } from '../types.ts';

interface EventDetailViewProps {
  eventId: number;
  onBack: () => void;
  token: string | null;
  onOpenAuthModal?: () => void;
}

export const EventDetailView: React.FC<EventDetailViewProps> = ({
  eventId,
  onBack,
  token,
  onOpenAuthModal,
}) => {
  const { user } = useAuth();
  const [event, setEvent] = useState<EventWithStats | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatMessage, setChatMessage] = useState('');
  const [loading, setLoading] = useState(true);

  // RSVP Form State
  const [guestName, setGuestName] = useState(user?.name || '');
  const [guestEmail, setGuestEmail] = useState(user?.email || '');
  const [dietary, setDietary] = useState('');
  const [ticketType, setTicketType] = useState<'free' | 'paid'>('free');
  const [referralCode, setReferralCode] = useState('');
  const [rsvpSuccess, setRsvpSuccess] = useState<any>(null);
  const [submittingRsvp, setSubmittingRsvp] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);

  // Paid Ticket Mock Card Popup
  const [showPaidCardPopup, setShowPaidCardPopup] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  // Referral system tracking state
  const [showReferralInfo, setShowReferralInfo] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const fetchEventDetails = async () => {
    try {
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch(`/api/events/${eventId}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setEvent(data);
      }
    } catch (err) {
      console.error('Error loading event:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchChatMessages = async () => {
    try {
      const res = await fetch(`/api/chat/${eventId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (err) {
      console.error('Chat messages fetch failed:', err);
    }
  };

  // Sync user info with RSVP inputs
  useEffect(() => {
    if (user) {
      setGuestName(user.name || '');
      setGuestEmail(user.email || '');
    }
  }, [user]);

  // Read referrer code from URL query string if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      setReferralCode(ref);
    }
  }, []);

  useEffect(() => {
    fetchEventDetails();
    fetchChatMessages();

    // Establish dynamic polling for event chat messages
    const interval = setInterval(fetchChatMessages, 4000);
    return () => clearInterval(interval);
  }, [eventId, token]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handlePostMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !chatMessage.trim()) return;

    try {
      const res = await fetch(`/api/chat/${eventId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: chatMessage }),
      });

      if (res.ok) {
        const newMessage = await res.json();
        setMessages((prev) => [...prev, newMessage]);
        setChatMessage('');
      }
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  const executeRsvpSubmission = async () => {
    try {
      setSubmittingRsvp(true);
      setRsvpError(null);

      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          eventId,
          guestName,
          guestEmail,
          customAnswers: { dietary },
          referralCode: referralCode || null,
          ticketType,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setRsvpSuccess(data);
        fetchEventDetails(); // Reload statistics
      } else {
        const data = await res.json();
        setRsvpError(data.error || 'RSVP registration failed.');
      }
    } catch (err) {
      setRsvpError('Connection error. Try again.');
    } finally {
      setSubmittingRsvp(false);
      setShowPaidCardPopup(false);
    }
  };

  const handleRsvpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName || !guestEmail) {
      setRsvpError('Guest Name and Email are mandatory.');
      return;
    }

    if (ticketType === 'paid') {
      setShowPaidCardPopup(true);
    } else {
      executeRsvpSubmission();
    }
  };

  const handlePaidSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardNumber || !cardExpiry || !cardCvc) {
      alert('Please fill out card details to process payment.');
      return;
    }
    // Card simulation verified, proceed to database register
    executeRsvpSubmission();
  };

  const formatFullDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getCopyReferralLink = () => {
    if (!user) return '';
    return `${window.location.origin}/?ref=${user.id}`;
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(getCopyReferralLink());
    alert('Referral invitation link copied to clipboard!');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-40">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-500 mt-4 font-mono text-sm">Loading event details...</p>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-900 font-display mb-2">Event Not Found</h3>
        <p className="text-gray-500 mb-6">The event you are looking for does not exist or has been deleted.</p>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-gray-900 text-white rounded-xl text-sm font-medium hover:bg-gray-800 transition"
        >
          Back to Browse
        </button>
      </div>
    );
  }

  const capacityWarning = event.capacity && event.guestCount >= event.capacity;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="event-detail-container">
      {/* Back button */}
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#666666] hover:text-black transition mb-6"
        id="detail-back-btn"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Discover
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Event Card Landing Info */}
        <div className="lg:col-span-8 space-y-8">
          {/* Main Visual Header */}
          <div className="bg-white rounded-2xl border border-[#EEEEEE] overflow-hidden">
            {/* Banner cover */}
            <div className="h-64 sm:h-80 bg-[#F5F5F5] relative">
              {event.coverImage ? (
                <img
                  src={event.coverImage}
                  alt={event.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center text-[#999999]"
                  style={{
                    background: `linear-gradient(135deg, ${event.themeColor || '#CCCCCC'} 0%, #E5E7EB 100%)`,
                  }}
                >
                  <span className="text-4xl font-black italic tracking-widest uppercase opacity-40">
                    LUMORA
                  </span>
                </div>
              )}
            </div>

            {/* Event core info */}
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold text-white font-mono uppercase tracking-wider"
                  style={{ backgroundColor: event.themeColor || '#000000' }}
                >
                  <Clock className="w-3.5 h-3.5" /> Upcoming Experience
                </span>
                {event.capacity && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#F5F5F5] text-black border border-[#EEEEEE] font-mono uppercase tracking-wider">
                    <Users className="w-3.5 h-3.5" /> Max {event.capacity} spots
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl font-black text-[#111111] tracking-tight mb-6">
                {event.title}
              </h1>

              {/* Grid Metadata details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 bg-[#F5F5F5] rounded-2xl mb-8 border border-[#EEEEEE]">
                <div className="flex gap-3">
                  <div className="w-10 h-10 bg-white border border-[#EEEEEE] rounded-xl flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5 text-black" />
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-[#666666] font-mono uppercase tracking-wider">Date & Time</span>
                    <span className="block text-xs font-semibold text-black leading-tight mt-0.5">
                      {formatFullDate(event.startDate)}
                    </span>
                    <span className="block text-[10px] text-[#666666] mt-0.5 font-mono">
                      to {formatFullDate(event.endDate)}
                    </span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-10 h-10 bg-white border border-[#EEEEEE] rounded-xl flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-black" />
                  </div>
                  <div>
                    <span className="block text-[10px] font-bold text-[#666666] font-mono uppercase tracking-wider">Venue / Spot</span>
                    <span className="block text-xs font-semibold text-black leading-tight mt-0.5">
                      {event.location}
                    </span>
                  </div>
                </div>
              </div>

              {/* Event Description */}
              <div className="prose prose-neutral max-w-none">
                <h3 className="text-sm font-bold text-black uppercase tracking-wider mb-3">About this Event</h3>
                <p className="text-[#666666] text-xs leading-relaxed whitespace-pre-wrap">
                  {event.description}
                </p>
              </div>

              <hr className="border-[#EEEEEE] my-8" />

              {/* Organizer Card info */}
              <div className="flex items-center gap-3.5 p-4 bg-[#F5F5F5] border border-[#EEEEEE] rounded-2xl">
                {event.organizerPhoto ? (
                  <img
                    src={event.organizerPhoto}
                    alt={event.organizerName || ''}
                    className="w-11 h-11 rounded-full object-cover border border-white"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-black text-white flex items-center justify-center font-bold text-sm">
                    {event.organizerName?.charAt(0) || 'O'}
                  </div>
                )}
                <div>
                  <span className="block text-[10px] font-bold text-[#666666] font-mono uppercase tracking-wider">Hosted by</span>
                  <span className="block text-xs font-bold text-[#111111]">
                    {event.organizerName}
                  </span>
                  <span className="block text-[10px] text-[#666666] font-mono mt-0.5">{event.organizerEmail}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Referral Incentive Box */}
          {user && (
            <div className="p-6 bg-[#F5F5F5] border border-[#EEEEEE] rounded-2xl relative overflow-hidden">
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-black text-white font-mono uppercase">
                    <Sparkles className="w-3 h-3" /> referral program
                  </span>
                  <h4 className="text-sm font-bold text-black">
                    Invite Friends & Get Credited!
                  </h4>
                  <p className="text-xs text-[#666666] max-w-md leading-relaxed">
                    Copy and share your unique invite code. The organizer will see you referred them in the guest list dashboard!
                  </p>
                </div>
                <button
                  onClick={() => setShowReferralInfo(!showReferralInfo)}
                  className="px-4 py-2 bg-black hover:bg-[#222222] text-white text-xs font-semibold rounded-full transition shrink-0 cursor-pointer"
                >
                  {showReferralInfo ? 'Hide My Link' : 'Generate Invite Link'}
                </button>
              </div>

              {showReferralInfo && (
                <div className="mt-5 p-4 bg-white rounded-xl border border-[#EEEEEE] space-y-3 animate-fade-in">
                  <span className="block text-[10px] font-bold text-[#999999] font-mono uppercase">YOUR EXCLUSIVE SHARING LINK</span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={getCopyReferralLink()}
                      className="flex-1 bg-[#F5F5F5] px-3 py-1.5 rounded-lg text-xs font-mono text-gray-600 outline-none"
                    />
                    <button
                      onClick={handleCopyLink}
                      className="px-3 py-1.5 bg-black hover:bg-[#222222] text-white text-xs font-semibold rounded-lg transition cursor-pointer"
                    >
                      Copy Link
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: RSVP Registration & Chat Panels */}
        <div className="lg:col-span-4 space-y-8">
          {/* Panel A: RSVP Register */}
          <div className="bg-white rounded-2xl border border-[#EEEEEE] p-6 relative">
            <h3 className="text-sm font-bold text-black uppercase tracking-wider mb-4 flex items-center gap-1.5 border-b border-[#EEEEEE] pb-3">
              <Ticket className="w-4 h-4 text-black" /> Tickets & RSVP
            </h3>

            {rsvpSuccess ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-black">
                    {rsvpSuccess.status === 'waitlisted' ? 'Added to Waitlist!' : 'Registration Confirmed!'}
                  </h4>
                  <p className="text-xs text-[#666666] mt-1 max-w-xs mx-auto leading-relaxed">
                    {rsvpSuccess.status === 'waitlisted'
                      ? 'The event is currently full. We will notify you if a slot frees up and the organizer approves your spot!'
                      : rsvpSuccess.status === 'pending'
                      ? 'Your registration is pending organizer approval. Check back soon!'
                      : 'You are officially on the guest list! See you at the event.'}
                  </p>
                </div>
                <div className="p-3.5 bg-[#F5F5F5] border border-[#EEEEEE] rounded-xl space-y-1">
                  <span className="block text-[10px] text-[#999999] font-mono uppercase font-bold">Ticket Code</span>
                  <span className="block text-xs font-semibold text-black font-mono tracking-wider">LUM-{rsvpSuccess.id}-{eventId}</span>
                </div>
              </div>
            ) : event.isRegistered ? (
              <div className="p-4 bg-[#F5F5F5] border border-[#EEEEEE] rounded-xl text-center space-y-2">
                <CheckCircle className="w-8 h-8 text-black mx-auto" />
                <h4 className="text-xs font-bold text-black">You have RSVP'd</h4>
                <p className="text-xs text-[#666666]">
                  Status: <span className="font-semibold uppercase text-black">{event.registrationStatus}</span>
                </p>
              </div>
            ) : (
              <form onSubmit={handleRsvpSubmit} className="space-y-4">
                {capacityWarning && (
                  <div className="p-3 bg-[#FFF9E6] border border-[#FFE0B2] text-amber-800 text-xs rounded-lg flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>The event is currently at full capacity. Registering now will place you on the <strong>Waitlist</strong>.</span>
                  </div>
                )}

                {event.approvalRequired && (
                  <div className="p-3 bg-[#F5F5F5] border border-[#EEEEEE] text-black text-xs rounded-lg flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>Organizer approval is required. Your RSVP will show as pending until approved.</span>
                  </div>
                )}

                {rsvpError && (
                  <div className="p-3 bg-[#FFF5F5] border border-[#FFE3E3] text-red-600 text-xs rounded-lg">
                    {rsvpError}
                  </div>
                )}

                {/* Name */}
                <div>
                  <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1">Your Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alex Green"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1">Your Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="alex@example.com"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none"
                  />
                </div>

                {/* Custom RSVP Question */}
                <div>
                  <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1">Dietary / Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Vegetarian, None, etc."
                    value={dietary}
                    onChange={(e) => setDietary(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none"
                  />
                </div>

                {/* Ticket Tier */}
                <div>
                  <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-2">Ticket Tier</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTicketType('free')}
                      className={`px-3 py-2 text-xs font-bold rounded-lg border transition cursor-pointer ${
                        ticketType === 'free'
                          ? 'border-black bg-black text-white'
                          : 'border-[#EEEEEE] bg-[#F5F5F5] text-[#666666]'
                      }`}
                    >
                      Free Standard
                    </button>
                    <button
                      type="button"
                      onClick={() => setTicketType('paid')}
                      className={`px-3 py-2 text-xs font-bold rounded-lg border transition cursor-pointer ${
                        ticketType === 'paid'
                          ? 'border-black bg-black text-white'
                          : 'border-[#EEEEEE] bg-[#F5F5F5] text-[#666666]'
                      }`}
                    >
                      Paid VIP ($15.00)
                    </button>
                  </div>
                </div>

                {/* Friend Inviter Code (optional) */}
                <div>
                  <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1">Inviter Code (Optional)</label>
                  <input
                    type="text"
                    placeholder="Referrer Code"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none font-mono"
                  />
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={submittingRsvp}
                  className="w-full mt-2 py-2.5 bg-black hover:bg-[#222222] text-white rounded-full text-xs font-semibold transition cursor-pointer"
                >
                  {submittingRsvp ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto"></div>
                  ) : ticketType === 'paid' ? (
                    'Buy VIP Ticket ($15.00)'
                  ) : (
                    'Claim Free Spot'
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Panel B: Live Chat Space */}
          <div className="bg-white rounded-2xl border border-[#EEEEEE] overflow-hidden flex flex-col h-[400px]">
            <div className="p-4 bg-[#F5F5F5] border-b border-[#EEEEEE] flex items-center justify-between shrink-0">
              <h3 className="text-xs font-bold text-black uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-black" /> Live Event Chat
              </h3>
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" title="Connected"></span>
            </div>

            {/* Chat list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-4">
                  <MessageSquare className="w-8 h-8 text-[#CCCCCC] mb-2" />
                  <p className="text-xs text-[#666666] font-mono">No chat messages yet. Spark the discussion!</p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div key={msg.id} className="flex gap-2.5 items-start">
                    {msg.userPhoto ? (
                      <img
                        src={msg.userPhoto}
                        alt={msg.userName || ''}
                        className="w-8 h-8 rounded-full object-cover shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                        {msg.userName?.charAt(0) || 'U'}
                      </div>
                    )}
                    <div className="flex-1 bg-[#F5F5F5] p-2.5 rounded-xl text-xs max-w-[85%]">
                      <div className="flex items-center justify-between gap-1 mb-1 font-mono text-[9px] text-[#999999] font-bold">
                        <span>{msg.userName}</span>
                        <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="text-[#333333] leading-relaxed break-words">{msg.message}</p>
                    </div>
                  </div>
                ))
              )}
              <div ref={chatEndRef}></div>
            </div>

            {/* Chat Send Input */}
            <div className="p-3 border-t border-[#EEEEEE] shrink-0 bg-white">
              {user ? (
                <form onSubmit={handlePostMessage} className="flex gap-1.5">
                  <input
                    type="text"
                    required
                    placeholder="Post to live chat..."
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    className="flex-1 px-3 py-1.5 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none"
                  />
                  <button
                    type="submit"
                    className="p-2 bg-black text-white rounded-lg hover:bg-[#222222] transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <div className="text-center py-1">
                  <button
                    onClick={onOpenAuthModal}
                    className="text-xs text-black font-semibold hover:underline cursor-pointer"
                  >
                    Log In to Live Chat
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mock Paid Ticket Popup Dialog */}
      {showPaidCardPopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#EEEEEE] p-6 sm:p-8 w-full max-w-md shadow-2xl relative">
            <h3 className="text-base font-bold text-black mb-2 flex items-center gap-1.5">
              Secure Checkout Simulation
            </h3>
            <p className="text-xs text-[#666666] mb-6 leading-relaxed">
              You are purchasing 1x VIP Ticket to <strong className="text-black">{event.title}</strong>. Enter fake credentials to complete the mock purchase.
            </p>

            <form onSubmit={handlePaidSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-[#666666] font-mono uppercase mb-1">Card Number</label>
                <input
                  type="text"
                  required
                  placeholder="4111 2222 3333 4444"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3 py-1.5 bg-[#F5F5F5] border-none rounded-lg text-xs font-mono focus:ring-1 focus:ring-black outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#666666] font-mono uppercase mb-1">Expiry Date</label>
                  <input
                    type="text"
                    required
                    placeholder="MM/YY"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[#F5F5F5] border-none rounded-lg text-xs font-mono text-center focus:ring-1 focus:ring-black outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#666666] font-mono uppercase mb-1">CVC Code</label>
                  <input
                    type="password"
                    required
                    maxLength={3}
                    placeholder="123"
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value)}
                    className="w-full px-3 py-1.5 bg-[#F5F5F5] border-none rounded-lg text-xs font-mono text-center focus:ring-1 focus:ring-black outline-none"
                  />
                </div>
              </div>

              <div className="p-4 bg-[#F5F5F5] border border-[#EEEEEE] rounded-xl flex items-start gap-2.5 my-6">
                <Sparkles className="w-4 h-4 text-black shrink-0 mt-0.5 animate-pulse" />
                <span className="text-[10px] text-[#666666] leading-normal">
                  Mock billing details are processed on-screen only. No actual funds are charged.
                </span>
              </div>

              <div className="flex gap-3 justify-end pt-2 border-t border-[#EEEEEE]">
                <button
                  type="button"
                  onClick={() => setShowPaidCardPopup(false)}
                  className="px-4 py-1.5 bg-[#F5F5F5] text-black text-xs font-semibold rounded-full hover:bg-[#EEEEEE] transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 bg-black text-white text-xs font-semibold rounded-full hover:bg-[#222222] transition cursor-pointer"
                >
                  Pay $15.00 USD
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
