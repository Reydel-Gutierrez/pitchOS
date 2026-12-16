ALTER TABLE `match_events` ADD `assist_player_id` text REFERENCES players(id);--> statement-breakpoint
ALTER TABLE `players` ADD `photo_asset_id` text REFERENCES assets(id);