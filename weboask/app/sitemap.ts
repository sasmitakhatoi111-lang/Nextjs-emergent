import { getDb } from '@/lib/db';
import { MetadataRoute } from 'next';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  
  try {
    const db = await getDb();

    // Get all questions
    const questions = await db.collection('questions')
      .find({ is_deleted: { $ne: true } }, { projection: { slug: 1, updated_at: 1, _id: 0 } })
      .toArray();

    // Get all topics
    const topics = await db.collection('topics')
      .find({}, { projection: { slug: 1, _id: 0 } })
      .toArray();

    // Get all users
    const users = await db.collection('users')
      .find({ is_deleted: { $ne: true } }, { projection: { username: 1, _id: 0 } })
      .toArray();

    const sitemap: MetadataRoute.Sitemap = [
      // Static pages
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1,
      },
      {
        url: `${baseUrl}/topics`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.8,
      },
      {
        url: `${baseUrl}/leaderboard`,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 0.7,
      },
      {
        url: `${baseUrl}/about`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.5,
      },
      // Question pages
      ...questions.map((q) => ({
        url: `${baseUrl}/questions/${q.slug}`,
        lastModified: q.updated_at ? new Date(q.updated_at) : new Date(),
        changeFrequency: 'weekly' as const,
        priority: 0.9,
      })),
      // Topic pages
      ...topics.map((t) => ({
        url: `${baseUrl}/topics/${t.slug}`,
        lastModified: new Date(),
        changeFrequency: 'daily' as const,
        priority: 0.8,
      })),
      // User profile pages
      ...users.map((u) => ({
        url: `${baseUrl}/profile/${u.username}`,
        lastModified: new Date(),
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      })),
    ];

    return sitemap;
  } catch (error) {
    console.error('Sitemap generation error:', error);
    return [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1,
      },
    ];
  }
}
