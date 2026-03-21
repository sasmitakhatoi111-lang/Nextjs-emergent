import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { getDb } from './db';
import { v4 as uuidv4 } from 'uuid';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret');
const COOKIE_NAME = 'session_token';

export interface User {
  user_id: string;
  username: string;
  email: string;
  full_name?: string;
  bio?: string;
  avatar_url?: string;
  reputation: number;
  is_verified: boolean;
  is_admin: boolean;
  is_deleted: boolean;
  created_at: Date;
  updated_at: Date;
  settings?: {
    email_notifications?: boolean;
    new_answers?: boolean;
    upvotes?: boolean;
    achievements?: boolean;
    profile_visibility?: string;
    show_email?: boolean;
    activity_visibility?: boolean;
  };
  employment?: string;
  education?: string;
  current_city?: string;
  home_city?: string;
  website?: string;
  followed_topics?: string[];
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

export async function createToken(userId: string): Promise<string> {
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<{ userId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return { userId: payload.userId as string };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  const db = await getDb();
  const user = await db.collection('users').findOne(
    { user_id: payload.userId, is_deleted: { $ne: true } },
    { projection: { _id: 0, password: 0 } }
  );

  return user as User | null;
}

export async function createUser(data: {
  username: string;
  email: string;
  password: string;
  full_name?: string;
}): Promise<User> {
  const db = await getDb();

  // Check if email or username already exists
  const existingUser = await db.collection('users').findOne({
    $or: [{ email: data.email.toLowerCase() }, { username: data.username.toLowerCase() }],
    is_deleted: { $ne: true }
  });

  if (existingUser) {
    if (existingUser.email === data.email.toLowerCase()) {
      throw new Error('Email already registered');
    }
    throw new Error('Username already taken');
  }

  const hashedPassword = await hashPassword(data.password);
  const userId = `user_${uuidv4().replace(/-/g, '').slice(0, 12)}`;
  const now = new Date();

  const newUser = {
    user_id: userId,
    username: data.username.toLowerCase(),
    email: data.email.toLowerCase(),
    password: hashedPassword,
    full_name: data.full_name || data.username,
    bio: '',
    avatar_url: '',
    reputation: 0,
    is_verified: false,
    is_admin: false,
    is_deleted: false,
    created_at: now,
    updated_at: now,
    settings: {
      email_notifications: true,
      new_answers: true,
      upvotes: true,
      achievements: true,
      profile_visibility: 'public',
      show_email: false,
      activity_visibility: true
    }
  };

  await db.collection('users').insertOne(newUser);

  // Award reputation for joining
  await db.collection('reputation_events').insertOne({
    event_id: `rep_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
    user_id: userId,
    event_type: 'join',
    points: 1,
    created_at: now
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _pwd, ...userWithoutPassword } = newUser;
  return userWithoutPassword as User;
}

export async function loginUser(email: string, password: string): Promise<{ user: User; token: string }> {
  const db = await getDb();
  const user = await db.collection('users').findOne({
    email: email.toLowerCase(),
    is_deleted: { $ne: true }
  });

  if (!user) {
    throw new Error('Invalid email or password');
  }

  const isValid = await verifyPassword(password, user.password);
  if (!isValid) {
    throw new Error('Invalid email or password');
  }

  const token = await createToken(user.user_id);

  // Store session
  await db.collection('user_sessions').insertOne({
    session_id: `session_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
    user_id: user.user_id,
    session_token: token,
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    created_at: new Date()
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _pwd, _id: _oid, ...userWithoutPassword } = user;
  return { user: userWithoutPassword as User, token };
}

export async function createOrUpdateOAuthUser(data: {
  email: string;
  name: string;
  picture?: string;
  session_token: string;
}): Promise<User> {
  const db = await getDb();
  const now = new Date();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let user: any = await db.collection('users').findOne(
    { email: data.email.toLowerCase() },
    { projection: { _id: 0, password: 0 } }
  );

  if (!user) {
    // Create new user
    const username = data.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    let uniqueUsername = username;
    let counter = 1;

    while (await db.collection('users').findOne({ username: uniqueUsername })) {
      uniqueUsername = `${username}${counter}`;
      counter++;
    }

    const userId = `user_${uuidv4().replace(/-/g, '').slice(0, 12)}`;

    const newUser = {
      user_id: userId,
      username: uniqueUsername,
      email: data.email.toLowerCase(),
      password: '', // OAuth users don't have passwords
      full_name: data.name,
      bio: '',
      avatar_url: data.picture || '',
      reputation: 0,
      is_verified: true, // OAuth users are auto-verified
      is_admin: false,
      is_deleted: false,
      created_at: now,
      updated_at: now,
      oauth_provider: 'google',
      settings: {
        email_notifications: true,
        new_answers: true,
        upvotes: true,
        achievements: true,
        profile_visibility: 'public',
        show_email: false,
        activity_visibility: true
      }
    };

    await db.collection('users').insertOne(newUser);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _pass, ...userWithoutPassword } = newUser;
    user = userWithoutPassword;
  } else {
    // Update existing user
    await db.collection('users').updateOne(
      { email: data.email.toLowerCase() },
      {
        $set: {
          full_name: data.name,
          avatar_url: data.picture || user.avatar_url,
          updated_at: now
        }
      }
    );
    user = { ...user, full_name: data.name, avatar_url: data.picture || user.avatar_url };
  }

  // Store session
  await db.collection('user_sessions').insertOne({
    session_id: `session_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
    user_id: user.user_id,
    session_token: data.session_token,
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    created_at: now
  });

  return user as User;
}

export async function logout(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (token) {
    const db = await getDb();
    await db.collection('user_sessions').deleteOne({ session_token: token });
  }
}

export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 100);
}

export async function generateUniqueSlug(title: string, collection: string): Promise<string> {
  const db = await getDb();
  let slug = generateSlug(title);
  let counter = 1;

  while (await db.collection(collection).findOne({ slug })) {
    slug = `${generateSlug(title)}-${counter}`;
    counter++;
  }

  return slug;
}
