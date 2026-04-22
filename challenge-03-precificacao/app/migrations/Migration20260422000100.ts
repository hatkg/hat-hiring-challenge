import { Migration } from '@mikro-orm/migrations';

export class Migration20260422000100 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      'alter table "proposals" alter column "alerts" type jsonb using case when "alerts" is null then null else to_jsonb("alerts") end;',
    );
  }

  override async down(): Promise<void> {
    this.addSql(
      'alter table "proposals" alter column "alerts" type text[] using case when "alerts" is null then null else array(select jsonb_array_elements_text("alerts")) end;',
    );
  }
}
