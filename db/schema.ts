import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';
export const authUsers=sqliteTable('auth_users',{
 userId:text('user_id').primaryKey(),email:text('email').notNull().unique(),name:text('name').notNull(),passwordHash:text('password_hash').notNull(),createdAt:integer('created_at').notNull(),passwordChangedAt:integer('password_changed_at').notNull(),
});
export const authSessions=sqliteTable('auth_sessions',{
 tokenHash:text('token_hash').primaryKey(),userId:text('user_id').notNull(),createdAt:integer('created_at').notNull(),expiresAt:integer('expires_at').notNull(),
});
export const authRateLimits=sqliteTable('auth_rate_limits',{
 key:text('key').primaryKey(),windowStart:integer('window_start').notNull(),count:integer('count').notNull(),expiresAt:integer('expires_at').notNull(),
});
export const authPasswordResets=sqliteTable('auth_password_resets',{
 tokenHash:text('token_hash').primaryKey(),userId:text('user_id').notNull(),issuedBy:text('issued_by').notNull(),createdAt:integer('created_at').notNull(),expiresAt:integer('expires_at').notNull(),usedAt:integer('used_at'),
});
export const courses = sqliteTable('courses', {
  id: text('id').primaryKey(), ownerId: text('owner_id').notNull(),
  data: text('data').notNull(), revision: integer('revision').notNull().default(1), updatedAt: text('updated_at').notNull(),
});
export const progress = sqliteTable('progress', {
  userId: text('user_id').notNull(), lessonId: text('lesson_id').notNull(), completedAt: text('completed_at').notNull(),
}, t => [primaryKey({ columns: [t.userId, t.lessonId] })]);
export const notes = sqliteTable('notes', {
  userId: text('user_id').notNull(), lessonId: text('lesson_id').notNull(), body: text('body').notNull(), updatedAt: text('updated_at').notNull(),
}, t => [primaryKey({ columns: [t.userId, t.lessonId] })]);
export const attempts = sqliteTable('attempts', {
  id: text('id').primaryKey(), userId: text('user_id').notNull(), lessonId: text('lesson_id').notNull(),
  score: integer('score').notNull(), passed: integer('passed').notNull(), createdAt: text('created_at').notNull(),
});
export const quizSessions = sqliteTable('quiz_sessions', {
  userId: text('user_id').notNull(), courseId: text('course_id').notNull(), lessonId: text('lesson_id').notNull(), version: text('version').notNull(),
  id: text('id').notNull(), answers: text('answers').notNull(), startedAt: integer('started_at').notNull(), deadlineAt: integer('deadline_at').notNull(),
  submittedAt: integer('submitted_at'), correctCount: integer('correct_count'), score: integer('score'), passed: integer('passed'),
}, t => [primaryKey({ columns: [t.userId, t.courseId, t.lessonId, t.version] })]);
export const learners = sqliteTable('learners', {
  userId: text('user_id').primaryKey(), name: text('name').notNull(), joinedAt: text('joined_at').notNull(),
});
export const assets = sqliteTable('assets', {
  id: text('id').primaryKey(), courseId: text('course_id').notNull().default('main'), name: text('name').notNull(), contentType: text('content_type').notNull(),
  size: integer('size').notNull(), createdAt: text('created_at').notNull(),
});
export const enrollments = sqliteTable('enrollments', {
  courseId: text('course_id').notNull(), userId: text('user_id').notNull(),
  joinedAt: text('joined_at').notNull(), source: text('source').notNull(),
}, t => [primaryKey({ columns: [t.courseId, t.userId] })]);
export const orders = sqliteTable('orders', {
  id: text('id').primaryKey(), courseId: text('course_id').notNull(), userId: text('user_id').notNull(),
  name: text('name').notNull(), amountKzt: integer('amount_kzt').notNull(),
  status: text('status').notNull(), createdAt: text('created_at').notNull(), paidAt: text('paid_at'),
});
export const selfCheckAttempts = sqliteTable('self_check_attempts', {
  id: text('id').primaryKey(), userId: text('user_id').notNull(),
  courseId: text('course_id').notNull(), lessonId: text('lesson_id').notNull(),
  exerciseId: text('exercise_id').notNull(), version: text('version').notNull(),
  answers: text('answers').notNull(), correctCount: integer('correct_count').notNull(),
  totalCount: integer('total_count').notNull(), createdAt: text('created_at').notNull(),
});
export const caseSubmissions = sqliteTable('case_submissions', {
 id: text('id').primaryKey(), userId: text('user_id').notNull(),
 courseId: text('course_id').notNull(), lessonId: text('lesson_id').notNull(),
 caseId: text('case_id').notNull(), version: text('version').notNull(),
 answers: text('answers').notNull(), createdAt: text('created_at').notNull(),
});
