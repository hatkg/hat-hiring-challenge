import { Migration } from '@mikro-orm/migrations';

export class Migration20260422000200 extends Migration {
  override async up(): Promise<void> {
    this.addSql('alter table "proposals" add column "version" int not null default 1;');
  }

  override async down(): Promise<void> {
    this.addSql('alter table "proposals" drop column "version";');
  }
}
