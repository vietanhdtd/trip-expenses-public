INSERT INTO `categories` (`id`, `name`, `color`, `icon`, `is_default`, `user_id`, `created_at`, `updated_at`)
SELECT 'default_food_' || `users`.`id`, 'Food', '#F97316', 'food', 1, `users`.`id`, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM `users`
WHERE NOT EXISTS (
  SELECT 1
  FROM `categories`
  WHERE `categories`.`id` = 'default_food_' || `users`.`id`
);
--> statement-breakpoint
INSERT INTO `categories` (`id`, `name`, `color`, `icon`, `is_default`, `user_id`, `created_at`, `updated_at`)
SELECT 'default_transport_' || `users`.`id`, 'Transport', '#3B82F6', 'car', 1, `users`.`id`, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM `users`
WHERE NOT EXISTS (
  SELECT 1
  FROM `categories`
  WHERE `categories`.`id` = 'default_transport_' || `users`.`id`
);
--> statement-breakpoint
INSERT INTO `categories` (`id`, `name`, `color`, `icon`, `is_default`, `user_id`, `created_at`, `updated_at`)
SELECT 'default_stay_' || `users`.`id`, 'Stay', '#8B5CF6', 'bed', 1, `users`.`id`, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM `users`
WHERE NOT EXISTS (
  SELECT 1
  FROM `categories`
  WHERE `categories`.`id` = 'default_stay_' || `users`.`id`
);
--> statement-breakpoint
INSERT INTO `categories` (`id`, `name`, `color`, `icon`, `is_default`, `user_id`, `created_at`, `updated_at`)
SELECT 'default_activities_' || `users`.`id`, 'Activities', '#10B981', 'star', 1, `users`.`id`, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM `users`
WHERE NOT EXISTS (
  SELECT 1
  FROM `categories`
  WHERE `categories`.`id` = 'default_activities_' || `users`.`id`
);
