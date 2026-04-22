import { Migration } from '@mikro-orm/migrations';

export class Migration20260419000100 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      'create table "pricing_table_entries" ("id" uuid not null, "seniority" text not null, "hourly_cost" numeric(14,2) not null, "hourly_price" numeric(14,2) not null, "target_margin_percentage" numeric(5,2) not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, constraint "pricing_table_entries_pkey" primary key ("id"));',
    );
    this.addSql(
      'alter table "pricing_table_entries" add constraint "pricing_table_entries_seniority_unique" unique ("seniority");',
    );
    this.addSql(
      'create table "proposals" ("id" uuid not null, "client" text not null, "description" text not null, "start_date" date not null, "end_date" date not null, "status" text not null, "total_discount_percentage" numeric(5,2) not null, "alerts" text[] null, "created_at" timestamptz not null, "updated_at" timestamptz not null, constraint "proposals_pkey" primary key ("id"));',
    );
    this.addSql('create index "proposals_client_index" on "proposals" ("client");');
    this.addSql('create index "proposals_start_date_index" on "proposals" ("start_date");');
    this.addSql('create index "proposals_end_date_index" on "proposals" ("end_date");');
    this.addSql('create index "proposals_status_index" on "proposals" ("status");');
    this.addSql(
      'create index "proposals_filters_index" on "proposals" ("status", "client", "start_date", "end_date");',
    );
    this.addSql(
      'create table "proposal_professionals" ("id" uuid not null, "proposal_id" uuid not null, "name" text not null, "seniority" text not null, "estimated_hours" int not null, constraint "proposal_professionals_pkey" primary key ("id"));',
    );
    this.addSql(
      'create table "approval_records" ("id" uuid not null, "proposal_id" uuid not null, "approver_name" text not null, "approver_level" text not null, "applied_discount_percentage" numeric(5,2) not null, "created_at" timestamptz not null, constraint "approval_records_pkey" primary key ("id"));',
    );
    this.addSql(
      'alter table "proposal_professionals" add constraint "proposal_professionals_proposal_id_foreign" foreign key ("proposal_id") references "proposals" ("id") on update cascade on delete cascade;',
    );
    this.addSql(
      'alter table "approval_records" add constraint "approval_records_proposal_id_foreign" foreign key ("proposal_id") references "proposals" ("id") on update cascade on delete cascade;',
    );
  }

  override async down(): Promise<void> {
    this.addSql('drop table if exists "approval_records" cascade;');
    this.addSql('drop table if exists "proposal_professionals" cascade;');
    this.addSql('drop table if exists "proposals" cascade;');
    this.addSql('drop table if exists "pricing_table_entries" cascade;');
  }
}
