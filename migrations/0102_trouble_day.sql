-- The day that customs held a box or sent it back, as the store gave it. Older rows keep the day that was shown until now.
alter table trouble add column happened_on text;
update trouble set happened_on = substr(created_at, 1, 10);
