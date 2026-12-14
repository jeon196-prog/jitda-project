import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import path from 'node:path';

/** Development-only D1 adapter. It never connects to Cloudflare. */
export class LocalD1 {
  constructor(filename, migrationDirectory) {
    this.sql=new DatabaseSync(filename);
    this.sql.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000');
    this.sql.exec('CREATE TABLE IF NOT EXISTS __local_migrations (name TEXT PRIMARY KEY, sha256 TEXT NOT NULL, applied_at TEXT NOT NULL)');
    for(const name of readdirSync(migrationDirectory).filter(name=>name.endsWith('.sql')).sort()){
      const source=readFileSync(path.join(migrationDirectory,name),'utf8');
      const sha256=createHash('sha256').update(source).digest('hex');
      const applied=this.sql.prepare('SELECT sha256 FROM __local_migrations WHERE name=?').get(name);
      if(applied){if(applied.sha256!==sha256)throw new Error('Applied local migration changed: '+name);continue;}
      this.sql.exec('BEGIN IMMEDIATE');
      try{
        this.sql.exec(source);
        this.sql.prepare('INSERT INTO __local_migrations VALUES (?,?,?)').run(name,sha256,new Date().toISOString());
        this.sql.exec('COMMIT');
      }catch(error){this.sql.exec('ROLLBACK');throw error;}
    }
  }
  prepare(sql){
    const owner=this;
    const prepared={
      sql,args:[],
      bind(...args){return {...this,args};},
      async first(column){const row=owner.sql.prepare(sql).get(...this.args)||null;return column?(row?.[column]??null):row;},
      async all(){return {success:true,results:owner.sql.prepare(sql).all(...this.args)};},
      async run(){const result=owner.sql.prepare(sql).run(...this.args);return {success:true,meta:{changes:Number(result.changes),last_row_id:Number(result.lastInsertRowid)}};}
    };
    return prepared;
  }
  async batch(statements){
    this.sql.exec('BEGIN IMMEDIATE');
    try{
      const results=statements.map(statement=>{
        const result=this.sql.prepare(statement.sql).run(...statement.args);
        return {success:true,meta:{changes:Number(result.changes)}};
      });
      this.sql.exec('COMMIT');return results;
    }catch(error){this.sql.exec('ROLLBACK');throw error;}
  }
  close(){this.sql.close();}
}
