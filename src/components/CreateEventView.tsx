import React, { useState } from 'react';
import { Calendar, MapPin, Sparkles, ArrowLeft, Image, Lock, ShieldCheck, Palette, Users } from 'lucide-react';
import { useAuth } from '../lib/auth-context.tsx';

interface CreateEventViewProps {
  onBack: () => void;
  onEventCreated: (eventId: number) => void;
  token: string;
}

const THEME_COLORS = [
  { name: 'Classic Blue', hex: '#3b82f6' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Sunset Orange', hex: '#f97316' },
  { name: 'Grape Purple', hex: '#8b5cf6' },
  { name: 'Crimson Rose', hex: '#f43f5e' },
  { name: 'Slate Gray', hex: '#4b5563' },
];

export const CreateEventView: React.FC<CreateEventViewProps> = ({
  onBack,
  onEventCreated,
  token,
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form Fields State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [location, setLocation] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [capacity, setCapacity] = useState('');
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [themeColor, setThemeColor] = useState('#3b82f6');

  // Cover image suggestion templates
  const SUGGESTED_COVERS = [
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=60', // Conference
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&auto=format&fit=crop&q=60', // Party
    'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&auto=format&fit=crop&q=60', // Meetup
    'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&auto=format&fit=crop&q=60', // Workspace
    'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=800&auto=format&fit=crop&q=60', // Team/Social
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !startDate || !endDate || !location) {
      setError('Please fill in all mandatory fields.');
      return;
    }

    if (new Date(startDate) >= new Date(endDate)) {
      setError('Start Date must be before End Date.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const res = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          description,
          coverImage: coverImage || null,
          startDate,
          endDate,
          location,
          isPrivate,
          capacity: capacity ? parseInt(capacity) : null,
          approvalRequired,
          themeColor,
        }),
      });

      if (res.ok) {
        const createdEvent = await res.json();
        onEventCreated(createdEvent.id);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to create event. Please verify parameters.');
      }
    } catch (err: any) {
      setError('Network communication issue. Try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10" id="create-event-container">
      {/* Back link */}
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#666666] hover:text-black transition mb-6"
        id="create-back-btn"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Discover
      </button>

      <div className="bg-white rounded-2xl border border-[#EEEEEE] overflow-hidden">
        {/* Decorative Top Accent */}
        <div
          className="h-2 transition-colors duration-300"
          style={{ backgroundColor: themeColor || '#111111' }}
        ></div>

        <div className="p-6 sm:p-10">
          <div className="mb-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-[#F5F5F5] border border-[#EEEEEE] text-black mb-3 font-mono uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> HOST AN EXPERIENCE
            </span>
            <h1 className="text-3xl font-black text-black tracking-tight">
              Create New Event
            </h1>
            <p className="text-[#666666] text-xs mt-1">
              Provide the details below to launch your event page.
            </p>
          </div>

          {error && (
            <div className="p-3 mb-8 bg-[#FFF5F5] border border-[#FFE3E3] text-red-600 text-xs rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8" id="create-event-form">
            {/* Block 1: Essentials */}
            <div className="space-y-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#999999] font-mono flex items-center gap-2">
                <Palette className="w-4 h-4" /> 1. Aesthetics & Details
              </h3>

              <div>
                <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1.5">
                  Event Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lumora Tech Summit"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none transition"
                  id="create-title-input"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1.5">
                  Description / Rich-Text Info <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="What is this event about? Write speaker lineups, details, or schedule info."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none transition"
                  id="create-desc-input"
                ></textarea>
              </div>

              {/* Theme Presets */}
              <div>
                <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-2">
                  Theme Signature Color
                </label>
                <div className="flex flex-wrap gap-3">
                  {THEME_COLORS.map((tc) => (
                    <button
                      key={tc.hex}
                      type="button"
                      onClick={() => setThemeColor(tc.hex)}
                      className={`w-8 h-8 rounded-full border-2 transition-all duration-200 flex items-center justify-center shrink-0 ${
                        themeColor === tc.hex
                          ? 'border-black scale-105 shadow-xs'
                          : 'border-transparent hover:scale-105'
                      }`}
                      style={{ backgroundColor: tc.hex }}
                      title={tc.name}
                    >
                      {themeColor === tc.hex && (
                        <span className="w-2 h-2 bg-white rounded-full"></span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Block 2: Schedule & Spot */}
            <div className="space-y-5 pt-4 border-t border-[#EEEEEE]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#999999] font-mono flex items-center gap-2">
                <Calendar className="w-4 h-4" /> 2. Schedule & Location
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1.5">
                    Start Date & Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-4 py-2 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none transition font-mono"
                    id="create-start-input"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1.5">
                    End Date & Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-4 py-2 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none transition font-mono"
                    id="create-end-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1.5">
                  Location / Venue Spot <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#999999]" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. 100 Main St, San Francisco, CA or Online (Zoom)"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none transition"
                    id="create-location-input"
                  />
                </div>
              </div>
            </div>

            {/* Block 3: Cover Gallery */}
            <div className="space-y-5 pt-4 border-t border-[#EEEEEE]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#999999] font-mono flex items-center gap-2">
                <Image className="w-4 h-4" /> 3. Cover Banner Art
              </h3>

              <div>
                <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1.5">
                  Cover Image URL (Optional)
                </label>
                <input
                  type="url"
                  placeholder="Paste an Unsplash image URL or choose a template below"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  className="w-full px-4 py-2 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none transition"
                  id="create-cover-input"
                />
              </div>

              <div>
                <span className="block text-[10px] font-bold text-[#999999] mb-2 font-mono uppercase tracking-wider">
                  CHOOSE A BANNER TEMPLATE
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {SUGGESTED_COVERS.map((cov, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setCoverImage(cov)}
                      className={`h-16 rounded-lg overflow-hidden border-2 transition relative group cursor-pointer ${
                        coverImage === cov ? 'border-black scale-102 shadow-xs' : 'border-transparent hover:border-[#EEEEEE]'
                      }`}
                    >
                      <img
                        src={cov}
                        alt={`Preset cover ${i + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition"
                      />
                      {coverImage === cov && (
                        <div className="absolute inset-0 bg-black/10 flex items-center justify-center">
                          <span className="w-3.5 h-3.5 bg-black rounded-full flex items-center justify-center text-[8px] text-white">✓</span>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Block 4: Access Controls */}
            <div className="space-y-5 pt-4 border-t border-[#EEEEEE]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#999999] font-mono flex items-center gap-2">
                <Lock className="w-4 h-4" /> 4. Capacity & Access Controls
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-bold text-[#666666] uppercase font-mono mb-1.5">
                    Ticket Capacity Limit (Leave empty for Unlimited)
                  </label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#999999]" />
                    <input
                      type="number"
                      min="1"
                      placeholder="e.g. 100"
                      value={capacity}
                      onChange={(e) => setCapacity(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-[#F5F5F5] border-none rounded-lg text-xs focus:ring-1 focus:ring-black outline-none transition"
                      id="create-capacity-input"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Approval Checkbox */}
                  <div className="flex items-start gap-3 p-3.5 bg-[#F5F5F5] rounded-xl border border-[#EEEEEE]">
                    <input
                      type="checkbox"
                      id="approval-checkbox"
                      checked={approvalRequired}
                      onChange={(e) => setApprovalRequired(e.target.checked)}
                      className="mt-1 w-4 h-4 text-black border-[#EEEEEE] rounded focus:ring-black cursor-pointer"
                    />
                    <label htmlFor="approval-checkbox" className="select-none cursor-pointer">
                      <span className="block text-xs font-bold text-black flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-black" /> Approval Required (RSVP Queue)
                      </span>
                      <span className="block text-[11px] text-[#666666] mt-0.5 leading-relaxed">
                        If checked, you must manually approve registrations before guests can attend.
                      </span>
                    </label>
                  </div>

                  {/* Private Checkbox */}
                  <div className="flex items-start gap-3 p-3.5 bg-[#F5F5F5] rounded-xl border border-[#EEEEEE]">
                    <input
                      type="checkbox"
                      id="private-checkbox"
                      checked={isPrivate}
                      onChange={(e) => setIsPrivate(e.target.checked)}
                      className="mt-1 w-4 h-4 text-black border-[#EEEEEE] rounded focus:ring-black cursor-pointer"
                    />
                    <label htmlFor="private-checkbox" className="select-none cursor-pointer">
                      <span className="block text-xs font-bold text-black flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5 text-black" /> Private Event (Invite Only)
                      </span>
                      <span className="block text-[11px] text-[#666666] mt-0.5 leading-relaxed">
                        Private events won't show up on the public Explore page.
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Submission Actions */}
            <div className="flex items-center justify-end gap-4 pt-6 border-t border-[#EEEEEE]">
              <button
                type="button"
                onClick={onBack}
                disabled={loading}
                className="px-4 py-1.5 bg-[#F5F5F5] text-black text-xs font-semibold rounded-full hover:bg-[#EEEEEE] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-1.5 text-xs font-semibold text-white rounded-full transition shadow-xs cursor-pointer"
                style={{ backgroundColor: themeColor || '#000000' }}
                id="create-submit-btn"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Launching...
                  </>
                ) : (
                  'Launch Event Page'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
