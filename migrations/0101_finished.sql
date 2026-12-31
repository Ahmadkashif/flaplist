-- When a box was first sent. It stays when the box is opened again, so only an owner can delete the box.
alter table parcel add column finished_at text;
update parcel set finished_at = coalesce(sent_on, updated_at) where status in ('sent', 'delivered', 'held', 'returned');
create trigger parcel_finished after update of status on parcel when new.status in ('sent', 'delivered', 'held', 'returned') and new.finished_at is null
begin update parcel set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.id; end;
create trigger parcel_added_finished after insert on parcel when new.status in ('sent', 'delivered', 'held', 'returned') and new.finished_at is null
begin update parcel set finished_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') where id = new.id; end;
