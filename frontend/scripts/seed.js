// Database seed script for WeboAsk
// Run with: npx ts-node --skip-project scripts/seed.ts

const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'test_database';

async function seed() {
  console.log('🌱 Starting database seed...');
  
  const client = await MongoClient.connect(MONGODB_URI);
  const db = client.db(DB_NAME);

  // Create indexes
  console.log('📇 Creating indexes...');
  await db.collection('users').createIndex({ user_id: 1 }, { unique: true });
  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('users').createIndex({ username: 1 }, { unique: true });
  await db.collection('questions').createIndex({ question_id: 1 }, { unique: true });
  await db.collection('questions').createIndex({ slug: 1 }, { unique: true });
  await db.collection('questions').createIndex({ 'topic.slug': 1 });
  await db.collection('answers').createIndex({ answer_id: 1 }, { unique: true });
  await db.collection('answers').createIndex({ question_id: 1 });
  await db.collection('topics').createIndex({ topic_id: 1 }, { unique: true });
  await db.collection('topics').createIndex({ slug: 1 }, { unique: true });
  await db.collection('notifications').createIndex({ user_id: 1 });
  await db.collection('likes').createIndex({ user_id: 1, target_type: 1, target_id: 1 }, { unique: true });

  // Check if data already exists
  const existingUsers = await db.collection('users').countDocuments();
  if (existingUsers > 0) {
    console.log('✅ Database already has data. Skipping seed.');
    await client.close();
    return;
  }

  // Create admin user
  console.log('👤 Creating admin user...');
  const adminPassword = await bcrypt.hash('Santosh@7751', 12);
  await db.collection('users').insertOne({
    user_id: 'user_admin001',
    username: 'admin',
    email: 'admin@weboask.com',
    password: adminPassword,
    full_name: 'WeboAsk Admin',
    bio: 'Platform administrator',
    avatar_url: '',
    reputation: 1000,
    is_verified: true,
    is_admin: true,
    is_deleted: false,
    created_at: new Date(),
    updated_at: new Date(),
    settings: {
      email_notifications: true,
      new_answers: true,
      upvotes: true,
      achievements: true,
      profile_visibility: 'public',
      show_email: false,
      activity_visibility: true
    }
  });

  // Create sample users
  console.log('👥 Creating sample users...');
  const sampleUsers = [
    { username: 'johndoe', email: 'john@example.com', full_name: 'John Doe', reputation: 250 },
    { username: 'janedoe', email: 'jane@example.com', full_name: 'Jane Doe', reputation: 450 },
    { username: 'techguru', email: 'tech@example.com', full_name: 'Tech Guru', reputation: 820 },
  ];

  for (const u of sampleUsers) {
    const password = await bcrypt.hash('password123', 12);
    await db.collection('users').insertOne({
      user_id: `user_${u.username}`,
      username: u.username,
      email: u.email,
      password,
      full_name: u.full_name,
      bio: `Hello, I'm ${u.full_name}!`,
      avatar_url: '',
      reputation: u.reputation,
      is_verified: true,
      is_admin: false,
      is_deleted: false,
      created_at: new Date(),
      updated_at: new Date(),
      settings: {
        email_notifications: true,
        new_answers: true,
        upvotes: true,
        achievements: true,
        profile_visibility: 'public',
        show_email: false,
        activity_visibility: true
      }
    });
  }

  // Create topics
  console.log('📁 Creating topics...');
  const topics = [
    { name: 'Technology', slug: 'technology', icon: '💻', color: '#e0e7ff', description: 'Questions about technology, software, and hardware', is_featured: true },
    { name: 'Programming', slug: 'programming', icon: '👨‍💻', color: '#dbeafe', description: 'Coding, development, and programming languages', is_featured: true },
    { name: 'Science', slug: 'science', icon: '🔬', color: '#dcfce7', description: 'Scientific discoveries and research', is_featured: true },
    { name: 'Health', slug: 'health', icon: '🏥', color: '#fce7f3', description: 'Health, wellness, and medical topics', is_featured: true },
    { name: 'Business', slug: 'business', icon: '💼', color: '#fef3c7', description: 'Business, entrepreneurship, and finance', is_featured: false },
    { name: 'Education', slug: 'education', icon: '📚', color: '#f3e8ff', description: 'Learning, education, and academia', is_featured: false },
  ];

  for (const t of topics) {
    await db.collection('topics').insertOne({
      topic_id: `topic_${t.slug}`,
      name: t.name,
      slug: t.slug,
      description: t.description,
      icon: t.icon,
      color: t.color,
      question_count: 0,
      follower_count: 0,
      is_featured: t.is_featured,
      created_at: new Date()
    });
  }

  // Create sample questions
  console.log('❓ Creating sample questions...');
  const questions = [
    {
      title: 'What is the best programming language to learn in 2024?',
      slug: 'best-programming-language-2024',
      content: '<p>I\'m new to programming and want to learn a language that will give me the best career opportunities. What would you recommend and why?</p><p>I\'m interested in web development and possibly mobile apps.</p>',
      topic: { name: 'Programming', slug: 'programming' },
      tags: ['programming', 'career', 'learning'],
      user_id: 'user_johndoe'
    },
    {
      title: 'How does artificial intelligence actually work?',
      slug: 'how-does-ai-work',
      content: '<p>I keep hearing about AI and machine learning, but I don\'t really understand how it works. Can someone explain it in simple terms?</p>',
      topic: { name: 'Technology', slug: 'technology' },
      tags: ['ai', 'machine-learning', 'technology'],
      user_id: 'user_janedoe'
    },
    {
      title: 'What are the health benefits of daily meditation?',
      slug: 'health-benefits-meditation',
      content: '<p>I\'ve been thinking about starting a meditation practice. What are the proven health benefits? And how long should I meditate each day to see results?</p>',
      topic: { name: 'Health', slug: 'health' },
      tags: ['meditation', 'health', 'wellness'],
      user_id: 'user_techguru'
    }
  ];

  for (const q of questions) {
    const qId = `q_${q.slug.replace(/-/g, '').slice(0, 12)}`;
    await db.collection('questions').insertOne({
      question_id: qId,
      title: q.title,
      slug: q.slug,
      content: q.content,
      topic: q.topic,
      topic_id: `topic_${q.topic.slug}`,
      tags: q.tags,
      user_id: q.user_id,
      view_count: Math.floor(Math.random() * 100) + 10,
      like_count: Math.floor(Math.random() * 20),
      answer_count: 1,
      comment_count: 0,
      has_accepted_answer: false,
      is_deleted: false,
      created_at: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
      updated_at: new Date()
    });

    // Update topic question count
    await db.collection('topics').updateOne(
      { slug: q.topic.slug },
      { $inc: { question_count: 1 } }
    );
  }

  // Create sample answers
  console.log('💬 Creating sample answers...');
  const answers = [
    {
      question_id: 'q_bestprogram',
      content: '<p>For web development, I\'d highly recommend starting with <strong>JavaScript</strong>. Here\'s why:</p><ul><li>It\'s used both on the frontend (React, Vue) and backend (Node.js)</li><li>Huge job market demand</li><li>Great community and learning resources</li></ul><p>Python is also excellent for beginners due to its readable syntax, and it\'s versatile for data science, AI, and web development.</p>',
      user_id: 'user_techguru'
    },
    {
      question_id: 'q_howdoesaiwo',
      content: '<p>AI works by using algorithms to find patterns in data. Think of it like this:</p><p><strong>1. Training:</strong> The AI is shown thousands of examples (like pictures of cats)</p><p><strong>2. Learning:</strong> It identifies patterns that define what a "cat" looks like</p><p><strong>3. Predicting:</strong> When shown a new image, it uses those patterns to guess if it\'s a cat</p><p>Machine learning is a subset of AI that focuses on this pattern-recognition approach.</p>',
      user_id: 'user_johndoe'
    },
    {
      question_id: 'q_healthbenef',
      content: '<p>Meditation has numerous scientifically-proven benefits:</p><ul><li><strong>Reduces stress and anxiety</strong> - lowers cortisol levels</li><li><strong>Improves focus</strong> - enhances attention span</li><li><strong>Better sleep</strong> - helps with insomnia</li><li><strong>Emotional health</strong> - reduces symptoms of depression</li></ul><p>Even 10-15 minutes daily can make a difference. Start small and build up gradually!</p>',
      user_id: 'user_janedoe'
    }
  ];

  for (const a of answers) {
    await db.collection('answers').insertOne({
      answer_id: `a_${a.question_id.slice(2, 10)}`,
      question_id: a.question_id,
      user_id: a.user_id,
      content: a.content,
      like_count: Math.floor(Math.random() * 15),
      comment_count: 0,
      is_accepted: false,
      is_deleted: false,
      created_at: new Date(),
      updated_at: new Date()
    });
  }

  console.log('✅ Database seeded successfully!');
  await client.close();
}

seed().catch(console.error);
