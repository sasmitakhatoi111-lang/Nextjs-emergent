import { v4 as uuidv4 } from 'uuid';

// Notification types
export type NotificationType = 'new_question' | 'new_answer' | 'mention' | 'achievement' | 'system';

export interface Notification {
  notification_id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  is_read: boolean;
  created_at: Date;
  metadata?: Record<string, unknown>;
}

// Helper function to create a single notification
export async function createNotification(
  db: any,
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
  link?: string,
  metadata?: Record<string, unknown>
): Promise<Notification> {
  const notification: Notification = {
    notification_id: `notif_${uuidv4().slice(0, 12)}`,
    user_id: userId,
    type,
    title,
    message,
    link,
    is_read: false,
    created_at: new Date(),
    metadata
  };

  await db.collection('notifications').insertOne({ ...notification });
  return notification;
}

// Helper to notify followers of a topic about new content
export async function notifyTopicFollowers(
  db: any,
  topicSlug: string,
  topicName: string,
  excludeUserId: string,
  questionTitle: string,
  questionSlug: string,
  authorUsername: string
): Promise<number> {
  // Find all users who follow this topic
  const followers = await db.collection('users')
    .find(
      { 
        followed_topics: topicSlug,
        user_id: { $ne: excludeUserId } // Don't notify the author
      },
      { projection: { user_id: 1 } }
    )
    .toArray();

  if (followers.length === 0) return 0;

  // Create notifications for all followers (batch insert)
  const notifications = followers.map((follower: { user_id: string }) => ({
    notification_id: `notif_${uuidv4().slice(0, 12)}`,
    user_id: follower.user_id,
    type: 'new_question' as NotificationType,
    title: `New question in ${topicName}`,
    message: `${authorUsername} asked: "${questionTitle.slice(0, 60)}${questionTitle.length > 60 ? '...' : ''}"`,
    link: `/q/${questionSlug}`,
    is_read: false,
    created_at: new Date(),
    metadata: {
      topic_slug: topicSlug,
      topic_name: topicName,
      question_slug: questionSlug,
      author_username: authorUsername
    }
  }));

  if (notifications.length > 0) {
    await db.collection('notifications').insertMany(notifications);
  }
  
  return notifications.length;
}

// Helper to notify question author about new answer
export async function notifyNewAnswer(
  db: any,
  questionAuthorId: string,
  answererUsername: string,
  questionTitle: string,
  questionSlug: string
): Promise<void> {
  await createNotification(
    db,
    questionAuthorId,
    'new_answer',
    'New answer to your question',
    `${answererUsername} answered your question: "${questionTitle.slice(0, 50)}${questionTitle.length > 50 ? '...' : ''}"`,
    `/q/${questionSlug}`,
    { question_slug: questionSlug, answerer_username: answererUsername }
  );
}

// Helper to notify user about mention
export async function notifyMention(
  db: any,
  mentionedUserId: string,
  mentionerUsername: string,
  context: string,
  link: string
): Promise<void> {
  await createNotification(
    db,
    mentionedUserId,
    'mention',
    `${mentionerUsername} mentioned you`,
    `You were mentioned in: "${context.slice(0, 60)}${context.length > 60 ? '...' : ''}"`,
    link,
    { mentioner_username: mentionerUsername }
  );
}
