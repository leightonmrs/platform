CREATE TABLE `quiz_sessions` (
	`user_id` text NOT NULL,
	`course_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`version` text NOT NULL,
	`id` text NOT NULL,
	`answers` text NOT NULL,
	`started_at` integer NOT NULL,
	`deadline_at` integer NOT NULL,
	`submitted_at` integer,
	`correct_count` integer,
	`score` integer,
	`passed` integer,
	PRIMARY KEY(`user_id`, `course_id`, `lesson_id`, `version`)
);
