import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  users,
  events,
  registrations,
  calendars,
  calendarEvents,
  messages,
  referrals,
} from './src/db/schema.ts';
import { requireAuth, optionalAuth, AuthRequest } from './src/middleware/auth.ts';
import { eq, and, or, like, desc, sql } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'lumora-super-jwt-secret-key-1337-prod';

async function initializeDatabase() {
  console.log('[Lumora DB] Checking & initializing database schema...');
  
  let execDb: any = db;
  let adminPool: any = null;

  if (process.env.SQL_ADMIN_USER && process.env.SQL_HOST) {
    console.log('[Lumora DB] Using admin credentials for DDL/schema initialization...');
    const pkg = await import('pg');
    const { Pool } = pkg;
    adminPool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_ADMIN_USER,
      password: process.env.SQL_ADMIN_PASSWORD,
      database: process.env.SQL_DB_NAME,
      connectionTimeoutMillis: 15000,
    });
    const { drizzle } = await import('drizzle-orm/node-postgres');
    execDb = drizzle(adminPool);
  }

  try {
    // 1. Create Users Table
    await execDb.execute(sql`
      CREATE TABLE IF NOT EXISTS "users" (
        "id" SERIAL PRIMARY KEY,
        "email" TEXT NOT NULL UNIQUE,
        "password_hash" TEXT NOT NULL,
        "name" TEXT,
        "photo_url" TEXT,
        "created_at" TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('[Lumora DB] Verified "users" table.');

    // 2. Create Events Table
    await execDb.execute(sql`
      CREATE TABLE IF NOT EXISTS "events" (
        "id" SERIAL PRIMARY KEY,
        "title" TEXT NOT NULL,
        "description" TEXT NOT NULL,
        "cover_image" TEXT,
        "start_date" TIMESTAMP NOT NULL,
        "end_date" TIMESTAMP NOT NULL,
        "location" TEXT NOT NULL,
        "is_private" BOOLEAN DEFAULT false NOT NULL,
        "capacity" INTEGER,
        "approval_required" BOOLEAN DEFAULT false NOT NULL,
        "organizer_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
        "theme_color" TEXT DEFAULT '#3b82f6' NOT NULL,
        "created_at" TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('[Lumora DB] Verified "events" table.');

    // 3. Create Registrations Table
    await execDb.execute(sql`
      CREATE TABLE IF NOT EXISTS "registrations" (
        "id" SERIAL PRIMARY KEY,
        "event_id" INTEGER NOT NULL REFERENCES "events"("id") ON DELETE CASCADE,
        "user_id" INTEGER REFERENCES "users"("id") ON DELETE CASCADE,
        "guest_name" TEXT NOT NULL,
        "guest_email" TEXT NOT NULL,
        "status" TEXT DEFAULT 'approved' NOT NULL,
        "ticket_type" TEXT DEFAULT 'free' NOT NULL,
        "custom_answers" JSONB,
        "referral_code" TEXT,
        "created_at" TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('[Lumora DB] Verified "registrations" table.');

    // 4. Create Calendars Table
    await execDb.execute(sql`
      CREATE TABLE IF NOT EXISTS "calendars" (
        "id" SERIAL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "description" TEXT,
        "is_private" BOOLEAN DEFAULT false NOT NULL,
        "owner_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
        "created_at" TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('[Lumora DB] Verified "calendars" table.');

    // 5. Create Calendar Events Table
    await execDb.execute(sql`
      CREATE TABLE IF NOT EXISTS "calendar_events" (
        "id" SERIAL PRIMARY KEY,
        "calendar_id" INTEGER NOT NULL REFERENCES "calendars"("id") ON DELETE CASCADE,
        "event_id" INTEGER NOT NULL REFERENCES "events"("id") ON DELETE CASCADE
      );
    `);
    console.log('[Lumora DB] Verified "calendar_events" table.');

    // 6. Create Messages Table
    await execDb.execute(sql`
      CREATE TABLE IF NOT EXISTS "messages" (
        "id" SERIAL PRIMARY KEY,
        "event_id" INTEGER NOT NULL REFERENCES "events"("id") ON DELETE CASCADE,
        "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "message" TEXT NOT NULL,
        "created_at" TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('[Lumora DB] Verified "messages" table.');

    // 7. Create Referrals Table
    await execDb.execute(sql`
      CREATE TABLE IF NOT EXISTS "referrals" (
        "id" SERIAL PRIMARY KEY,
        "event_id" INTEGER NOT NULL REFERENCES "events"("id") ON DELETE CASCADE,
        "referrer_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
        "referee_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
        "created_at" TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('[Lumora DB] Verified "referrals" table.');

    console.log('[Lumora DB] All database tables are verified and ready.');
    
    if (adminPool) {
      await adminPool.end();
      console.log('[Lumora DB] Closed admin pool connection.');
    }
  } catch (error) {
    console.error('[Lumora DB] Fatal error initializing database tables:', error);
    if (adminPool) {
      try {
        await adminPool.end();
      } catch (e) {}
    }
    throw error;
  }
}

async function startServer() {
  console.log('[Lumora Backend] Initiating server startup sequences...');
  try {
    await initializeDatabase();
  } catch (dbError) {
    console.error('[Lumora Backend] Database initialization failed. Aborting startup.', dbError);
    process.exit(1);
  }

  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- API ROUTES ---

  // 1. Authentication Endpoints

  // Register New User
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { email, password, name, photoUrl } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }

      const normalizedEmail = email.trim().toLowerCase();

      // Check if user already exists
      const existingUser = await db
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail));

      if (existingUser.length > 0) {
        return res.status(400).json({ error: 'An account with this email already exists' });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Create user record
      const newUsers = await db
        .insert(users)
        .values({
          email: normalizedEmail,
          passwordHash,
          name: name ? name.trim() : null,
          photoUrl: photoUrl || null,
        })
        .returning();

      const createdUser = newUsers[0];

      // Sign JWT
      const token = jwt.sign(
        { id: createdUser.id, email: createdUser.email, name: createdUser.name },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.status(201).json({
        success: true,
        token,
        user: {
          id: createdUser.id,
          email: createdUser.email,
          name: createdUser.name,
          photoUrl: createdUser.photoUrl,
          createdAt: createdUser.createdAt,
        },
      });
    } catch (err: any) {
      console.error('Registration failed:', err);
      return res.status(500).json({ error: 'Registration failed: ' + err.message });
    }
  });

  // Login Existing User
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }

      const normalizedEmail = email.trim().toLowerCase();

      // Fetch user
      const foundUsers = await db
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail));

      if (foundUsers.length === 0) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const userRecord = foundUsers[0];

      // Compare password
      const isPasswordValid = await bcrypt.compare(password, userRecord.passwordHash);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      // Sign JWT
      const token = jwt.sign(
        { id: userRecord.id, email: userRecord.email, name: userRecord.name },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.json({
        success: true,
        token,
        user: {
          id: userRecord.id,
          email: userRecord.email,
          name: userRecord.name,
          photoUrl: userRecord.photoUrl,
          createdAt: userRecord.createdAt,
        },
      });
    } catch (err: any) {
      console.error('Login failed:', err);
      return res.status(500).json({ error: 'Login failed: ' + err.message });
    }
  });

  // Get Current Profile Details
  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const userProfile = await db
        .select()
        .from(users)
        .where(eq(users.id, req.user!.id));

      if (userProfile.length === 0) {
        return res.status(404).json({ error: 'User profile not found' });
      }

      const profile = userProfile[0];
      return res.json({
        user: {
          id: profile.id,
          email: profile.email,
          name: profile.name,
          photoUrl: profile.photoUrl,
          createdAt: profile.createdAt,
        },
      });
    } catch (err: any) {
      console.error('Fetch profile failed:', err);
      return res.status(500).json({ error: 'Failed to retrieve profile data' });
    }
  });

  // 2. Events Endpoints

  // Get single event details with full status and guest statistics
  app.get('/api/events/:id', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      if (isNaN(eventId)) {
        return res.status(400).json({ error: 'Invalid event ID' });
      }

      // Fetch event
      const eventList = await db.select().from(events).where(eq(events.id, eventId));
      if (eventList.length === 0) {
        return res.status(404).json({ error: 'Event not found' });
      }
      const eventItem = eventList[0];

      // Fetch organizer
      const organizerList = await db
        .select()
        .from(users)
        .where(eq(users.id, eventItem.organizerId));
      const organizer = organizerList[0] || null;

      // Guest stats
      const allRegs = await db
        .select()
        .from(registrations)
        .where(eq(registrations.eventId, eventId));

      const approvedCount = allRegs.filter((r) => r.status === 'approved').length;
      const pendingCount = allRegs.filter((r) => r.status === 'pending').length;
      const waitlistCount = allRegs.filter((r) => r.status === 'waitlisted').length;

      // Current user registration status
      let userRegStatus: string | null = null;
      let isUserRegistered = false;

      if (req.user) {
        const userReg = allRegs.find((r) => r.userId === req.user!.id);
        if (userReg) {
          isUserRegistered = true;
          userRegStatus = userReg.status;
        }
      }

      return res.json({
        ...eventItem,
        organizerName: organizer?.name || 'Anonymous Organizer',
        organizerEmail: organizer?.email || '',
        organizerPhoto: organizer?.photoUrl || null,
        guestCount: approvedCount,
        pendingCount,
        waitlistCount,
        isRegistered: isUserRegistered,
        registrationStatus: userRegStatus,
      });
    } catch (err: any) {
      console.error('Fetch event failed:', err);
      return res.status(500).json({ error: 'Failed to fetch event: ' + err.message });
    }
  });

  // Query/Browse events
  app.get('/api/events', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const search = (req.query.search as string) || '';
      const tab = (req.query.tab as string) || 'all'; // 'all', 'mine', 'attending'

      let queryCondition: any;

      if (req.user && tab === 'mine') {
        // Organizer events
        queryCondition = eq(events.organizerId, req.user.id);
      } else if (req.user && tab === 'attending') {
        // Events current user RSVP'd for
        const rsvps = await db
          .select({ eventId: registrations.eventId })
          .from(registrations)
          .where(eq(registrations.userId, req.user.id));

        const eventIds = rsvps.map((r) => r.eventId);
        if (eventIds.length === 0) {
          return res.json([]);
        }

        // Filter events by registered IDs
        queryCondition = sql`${events.id} IN (${sql.join(eventIds, sql`, `)})`;
      } else {
        // Public/discovery events
        if (search) {
          queryCondition = and(
            eq(events.isPrivate, false),
            or(like(events.title, `%${search}%`), like(events.location, `%${search}%`))
          );
        } else {
          queryCondition = eq(events.isPrivate, false);
        }
      }

      const rawEvents = await db
        .select()
        .from(events)
        .where(queryCondition)
        .orderBy(desc(events.startDate));

      // Append stats to each event
      const enrichedEvents = await Promise.all(
        rawEvents.map(async (ev) => {
          const orgList = await db.select().from(users).where(eq(users.id, ev.organizerId));
          const org = orgList[0] || null;

          const approvedRegs = await db
            .select()
            .from(registrations)
            .where(and(eq(registrations.eventId, ev.id), eq(registrations.status, 'approved')));

          return {
            ...ev,
            organizerName: org?.name || 'Anonymous',
            organizerPhoto: org?.photoUrl || null,
            guestCount: approvedRegs.length,
          };
        })
      );

      return res.json(enrichedEvents);
    } catch (err: any) {
      console.error('Fetch events list failed:', err);
      return res.status(500).json({ error: 'Failed to fetch events: ' + err.message });
    }
  });

  // Create Event
  app.post('/api/events', requireAuth, async (req: AuthRequest, res) => {
    try {
      const {
        title,
        description,
        coverImage,
        startDate,
        endDate,
        location,
        isPrivate,
        capacity,
        approvalRequired,
        themeColor,
      } = req.body;

      if (!title || !startDate || !endDate || !location) {
        return res.status(400).json({ error: 'Missing required event fields' });
      }

      const newEvent = await db
        .insert(events)
        .values({
          title,
          description: description || '',
          coverImage: coverImage || null,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          location,
          isPrivate: !!isPrivate,
          capacity: capacity ? parseInt(capacity) : null,
          approvalRequired: !!approvalRequired,
          organizerId: req.user!.id,
          themeColor: themeColor || '#3b82f6',
        })
        .returning();

      return res.status(201).json(newEvent[0]);
    } catch (err: any) {
      console.error('Create event failed:', err);
      return res.status(500).json({ error: 'Failed to create event: ' + err.message });
    }
  });

  // Edit Event
  app.put('/api/events/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const {
        title,
        description,
        coverImage,
        startDate,
        endDate,
        location,
        isPrivate,
        capacity,
        approvalRequired,
        themeColor,
      } = req.body;

      const existing = await db.select().from(events).where(eq(events.id, eventId));
      if (existing.length === 0) {
        return res.status(404).json({ error: 'Event not found' });
      }

      if (existing[0].organizerId !== req.user!.id) {
        return res.status(403).json({ error: 'Unauthorized: Only organizers can edit' });
      }

      const updated = await db
        .update(events)
        .set({
          title: title ?? existing[0].title,
          description: description ?? existing[0].description,
          coverImage: coverImage ?? existing[0].coverImage,
          startDate: startDate ? new Date(startDate) : existing[0].startDate,
          endDate: endDate ? new Date(endDate) : existing[0].endDate,
          location: location ?? existing[0].location,
          isPrivate: isPrivate !== undefined ? !!isPrivate : existing[0].isPrivate,
          capacity: capacity !== undefined ? (capacity ? parseInt(capacity) : null) : existing[0].capacity,
          approvalRequired: approvalRequired !== undefined ? !!approvalRequired : existing[0].approvalRequired,
          themeColor: themeColor ?? existing[0].themeColor,
        })
        .where(eq(events.id, eventId))
        .returning();

      return res.json(updated[0]);
    } catch (err: any) {
      console.error('Update event failed:', err);
      return res.status(500).json({ error: 'Failed to update event: ' + err.message });
    }
  });

  // Delete Event
  app.delete('/api/events/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const existing = await db.select().from(events).where(eq(events.id, eventId));

      if (existing.length === 0) {
        return res.status(404).json({ error: 'Event not found' });
      }

      if (existing[0].organizerId !== req.user!.id) {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      await db.delete(events).where(eq(events.id, eventId));
      return res.json({ success: true, message: 'Event deleted successfully' });
    } catch (err: any) {
      console.error('Delete event failed:', err);
      return res.status(500).json({ error: 'Failed to delete event: ' + err.message });
    }
  });

  // 3. RSVP & Guest Management Endpoints

  // RSVP registration submission
  app.post('/api/registrations', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const { eventId, guestName, guestEmail, customAnswers, referralCode, ticketType } = req.body;

      if (!eventId || !guestName || !guestEmail) {
        return res.status(400).json({ error: 'Missing required RSVP details' });
      }

      const evList = await db.select().from(events).where(eq(events.id, eventId));
      if (evList.length === 0) {
        return res.status(404).json({ error: 'Event not found' });
      }
      const eventItem = evList[0];

      // Check capacity
      if (eventItem.capacity !== null) {
        const approvedCountResult = await db
          .select()
          .from(registrations)
          .where(and(eq(registrations.eventId, eventId), eq(registrations.status, 'approved')));

        if (approvedCountResult.length >= eventItem.capacity) {
          // Put on waitlist automatically
          const newReg = await db
            .insert(registrations)
            .values({
              eventId,
              userId: req.user?.id || null,
              guestName,
              guestEmail,
              status: 'waitlisted',
              ticketType: ticketType || 'free',
              customAnswers: customAnswers || null,
              referralCode: referralCode || null,
            })
            .returning();

          return res.status(201).json({
            ...newReg[0],
            message: 'Event is at capacity. You have been placed on the waitlist!',
          });
        }
      }

      // Determine initial status based on approval flow
      const initialStatus = eventItem.approvalRequired ? 'pending' : 'approved';

      const newReg = await db
        .insert(registrations)
        .values({
          eventId,
          userId: req.user?.id || null,
          guestName,
          guestEmail,
          status: initialStatus,
          ticketType: ticketType || 'free',
          customAnswers: customAnswers || null,
          referralCode: referralCode || null,
        })
        .returning();

      // Log invitation referral if applicable
      if (referralCode && req.user && referralCode !== String(req.user.id)) {
        const referrerId = parseInt(referralCode);
        if (!isNaN(referrerId)) {
          await db
            .insert(referrals)
            .values({
              eventId,
              referrerId,
              refereeId: req.user.id,
            })
            .catch((err) => console.warn('Referral logging caught error:', err));
        }
      }

      return res.status(201).json(newReg[0]);
    } catch (err: any) {
      console.error('RSVP submission failed:', err);
      return res.status(500).json({ error: 'Failed to submit RSVP: ' + err.message });
    }
  });

  // Get current user's RSVP list
  app.get('/api/registrations/my', requireAuth, async (req: AuthRequest, res) => {
    try {
      const myRegs = await db
        .select()
        .from(registrations)
        .where(eq(registrations.userId, req.user!.id));

      const enriched = await Promise.all(
        myRegs.map(async (reg) => {
          const ev = await db.select().from(events).where(eq(events.id, reg.eventId));
          return {
            ...reg,
            event: ev[0] || null,
          };
        })
      );

      return res.json(enriched);
    } catch (err: any) {
      console.error('Fetch personal RSVPs failed:', err);
      return res.status(500).json({ error: 'Failed to fetch personal registrations' });
    }
  });

  // Organizer: View Guest List for an Event
  app.get('/api/events/:id/guests', requireAuth, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const search = (req.query.search as string) || '';

      const evList = await db.select().from(events).where(eq(events.id, eventId));
      if (evList.length === 0) {
        return res.status(404).json({ error: 'Event not found' });
      }

      if (evList[0].organizerId !== req.user!.id) {
        return res.status(403).json({ error: 'Unauthorized access to guest list' });
      }

      let condition = eq(registrations.eventId, eventId);
      if (search) {
        condition = and(
          eq(registrations.eventId, eventId),
          or(
            like(registrations.guestName, `%${search}%`),
            like(registrations.guestEmail, `%${search}%`)
          )
        ) as any;
      }

      const guests = await db.select().from(registrations).where(condition);
      return res.json(guests);
    } catch (err: any) {
      console.error('Fetch guest list failed:', err);
      return res.status(500).json({ error: 'Failed to load guest list' });
    }
  });

  // Organizer: Update Guest Status (approve/waitlist/reject)
  app.put('/api/registrations/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const regId = parseInt(req.params.id);
      const { status } = req.body; // 'approved', 'waitlisted', 'rejected'

      if (!status) {
        return res.status(400).json({ error: 'Missing status' });
      }

      const regList = await db.select().from(registrations).where(eq(registrations.id, regId));
      if (regList.length === 0) {
        return res.status(404).json({ error: 'Registration not found' });
      }
      const reg = regList[0];

      const evList = await db.select().from(events).where(eq(events.id, reg.eventId));
      if (evList.length === 0 || evList[0].organizerId !== req.user!.id) {
        return res.status(403).json({ error: 'Unauthorized to update registration' });
      }

      const updated = await db
        .update(registrations)
        .set({ status })
        .where(eq(registrations.id, regId))
        .returning();

      return res.json(updated[0]);
    } catch (err: any) {
      console.error('Update guest status failed:', err);
      return res.status(500).json({ error: 'Failed to update guest status' });
    }
  });

  // 4. Calendars Endpoints

  // Fetch calendars list
  app.get('/api/calendars', optionalAuth, async (req: AuthRequest, res) => {
    try {
      let conditions = eq(calendars.isPrivate, false);

      if (req.user) {
        conditions = or(eq(calendars.isPrivate, false), eq(calendars.ownerId, req.user.id)) as any;
      }

      const list = await db.select().from(calendars).where(conditions);

      const enriched = await Promise.all(
        list.map(async (cal) => {
          const map = await db
            .select()
            .from(calendarEvents)
            .where(eq(calendarEvents.calendarId, cal.id));
          return {
            ...cal,
            eventCount: map.length,
          };
        })
      );

      return res.json(enriched);
    } catch (err: any) {
      console.error('Fetch calendars failed:', err);
      return res.status(500).json({ error: 'Failed to load calendars' });
    }
  });

  // Create Calendar
  app.post('/api/calendars', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { name, description, isPrivate } = req.body;
      if (!name) {
        return res.status(400).json({ error: 'Calendar name is required' });
      }

      const newCal = await db
        .insert(calendars)
        .values({
          name,
          description: description || '',
          isPrivate: !!isPrivate,
          ownerId: req.user!.id,
        })
        .returning();

      return res.status(201).json(newCal[0]);
    } catch (err: any) {
      console.error('Create calendar failed:', err);
      return res.status(500).json({ error: 'Failed to create calendar' });
    }
  });

  // Fetch single calendar + its mapped events
  app.get('/api/calendars/:id', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const calId = parseInt(req.params.id);
      const calList = await db.select().from(calendars).where(eq(calendars.id, calId));

      if (calList.length === 0) {
        return res.status(404).json({ error: 'Calendar not found' });
      }
      const cal = calList[0];

      if (cal.isPrivate && (!req.user || cal.ownerId !== req.user.id)) {
        return res.status(403).json({ error: 'Private calendar access restricted' });
      }

      // Fetch mapped events
      const mappings = await db
        .select()
        .from(calendarEvents)
        .where(eq(calendarEvents.calendarId, calId));

      const eventIds = mappings.map((m) => m.eventId);
      let mappedEventsList: any[] = [];

      if (eventIds.length > 0) {
        mappedEventsList = await db
          .select()
          .from(events)
          .where(sql`${events.id} IN (${sql.join(eventIds, sql`, `)})`);
      }

      return res.json({
        calendar: cal,
        events: mappedEventsList,
      });
    } catch (err: any) {
      console.error('Fetch single calendar failed:', err);
      return res.status(500).json({ error: 'Failed to load calendar info' });
    }
  });

  // Add event to calendar
  app.post('/api/calendars/:id/events', requireAuth, async (req: AuthRequest, res) => {
    try {
      const calId = parseInt(req.params.id);
      const { eventId } = req.body;

      if (!eventId) {
        return res.status(400).json({ error: 'Missing event ID' });
      }

      const calList = await db.select().from(calendars).where(eq(calendars.id, calId));
      if (calList.length === 0) {
        return res.status(404).json({ error: 'Calendar not found' });
      }

      if (calList[0].ownerId !== req.user!.id) {
        return res.status(403).json({ error: 'Unauthorized to add to this calendar' });
      }

      // Avoid duplicates
      const dup = await db
        .select()
        .from(calendarEvents)
        .where(and(eq(calendarEvents.calendarId, calId), eq(calendarEvents.eventId, eventId)));

      if (dup.length > 0) {
        return res.json({ success: true, message: 'Event already in calendar' });
      }

      await db.insert(calendarEvents).values({
        calendarId: calId,
        eventId,
      });

      return res.json({ success: true });
    } catch (err: any) {
      console.error('Add event to calendar failed:', err);
      return res.status(500).json({ error: 'Failed to add event to calendar' });
    }
  });

  // Delete event from calendar
  app.delete('/api/calendars/:id/events/:eventId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const calId = parseInt(req.params.id);
      const eventId = parseInt(req.params.eventId);

      const calList = await db.select().from(calendars).where(eq(calendars.id, calId));
      if (calList.length === 0) {
        return res.status(404).json({ error: 'Calendar not found' });
      }

      if (calList[0].ownerId !== req.user!.id) {
        return res.status(403).json({ error: 'Unauthorized to edit this calendar' });
      }

      await db
        .delete(calendarEvents)
        .where(and(eq(calendarEvents.calendarId, calId), eq(calendarEvents.eventId, eventId)));

      return res.json({ success: true });
    } catch (err: any) {
      console.error('Delete calendar event failed:', err);
      return res.status(500).json({ error: 'Failed to remove event from calendar' });
    }
  });

  // 5. Chat Endpoints

  // Fetch chat messages
  app.get('/api/chat/:eventId', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.eventId);
      if (isNaN(eventId)) {
        return res.status(400).json({ error: 'Invalid event ID' });
      }

      const list = await db
        .select()
        .from(messages)
        .where(eq(messages.eventId, eventId))
        .orderBy(desc(messages.createdAt));

      const enriched = await Promise.all(
        list.map(async (msg) => {
          const usrList = await db.select().from(users).where(eq(users.id, msg.userId));
          const usr = usrList[0] || null;
          return {
            ...msg,
            userName: usr?.name || 'Anonymous User',
            userPhoto: usr?.photoUrl || null,
          };
        })
      );

      return res.json(enriched.reverse());
    } catch (err: any) {
      console.error('Fetch chat failed:', err);
      return res.status(500).json({ error: 'Failed to load chat messages' });
    }
  });

  // Post chat message
  app.post('/api/chat/:eventId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.eventId);
      const { message } = req.body;

      if (!message || message.trim() === '') {
        return res.status(400).json({ error: 'Message cannot be empty' });
      }

      const saved = await db
        .insert(messages)
        .values({
          eventId,
          userId: req.user!.id,
          message: message.trim(),
        })
        .returning();

      const userProfile = await db
        .select()
        .from(users)
        .where(eq(users.id, req.user!.id));

      return res.status(201).json({
        ...saved[0],
        userName: userProfile[0]?.name || 'Anonymous User',
        userPhoto: userProfile[0]?.photoUrl || null,
      });
    } catch (err: any) {
      console.error('Post message failed:', err);
      return res.status(500).json({ error: 'Failed to post message' });
    }
  });

  // 6. Referral Leaderboard Endpoints
  app.get('/api/events/:id/referrals', requireAuth, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);

      const evList = await db.select().from(events).where(eq(events.id, eventId));
      if (evList.length === 0) {
        return res.status(404).json({ error: 'Event not found' });
      }

      if (evList[0].organizerId !== req.user!.id) {
        return res.status(403).json({ error: 'Unauthorized access to analytics' });
      }

      // Group referrals count by referrer code (which represents a user ID as a string)
      const referralsList = await db
        .select()
        .from(registrations)
        .where(and(eq(registrations.eventId, eventId), sql`${registrations.referralCode} IS NOT NULL`));

      const tallies: Record<string, number> = {};
      referralsList.forEach((r) => {
        if (r.referralCode) {
          tallies[r.referralCode] = (tallies[r.referralCode] || 0) + 1;
        }
      });

      const leaderboard = await Promise.all(
        Object.keys(tallies).map(async (refCode) => {
          const referrerId = parseInt(refCode);
          if (isNaN(referrerId)) {
            return {
              referrerName: 'Anonymous Friend',
              referrerEmail: '',
              referrerPhoto: null,
              inviteCount: tallies[refCode],
            };
          }

          const usrList = await db.select().from(users).where(eq(users.id, referrerId));
          const usr = usrList[0] || null;
          return {
            referrerName: usr?.name || 'Anonymous Friend',
            referrerEmail: usr?.email || '',
            referrerPhoto: usr?.photoUrl || null,
            inviteCount: tallies[refCode],
          };
        })
      );

      // Sort desc
      leaderboard.sort((a, b) => b.inviteCount - a.inviteCount);

      return res.json(leaderboard);
    } catch (err: any) {
      console.error('Fetch referral leaderboard failed:', err);
      return res.status(500).json({ error: 'Failed to calculate referral data' });
    }
  });

  // --- VITE MIDDLEWARE / STATIC SERVING ---

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Lumora Backend] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
