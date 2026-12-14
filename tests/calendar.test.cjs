'use strict';
process.env.TZ='America/Guayaquil';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const parse=require('../app/src/main/assets/calendar.js');
const sample=readFileSync(join(__dirname,'../ejemplos/calendario.ics'),'utf8');
const wrap=body=>'BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'+body+'\r\nEND:VCALENDAR';
const one=(props,kind='VEVENT')=>'BEGIN:'+kind+'\n'+props+'\nEND:'+kind+'\n';
const row='UID:1\nSUMMARY:Tarea\nDTSTART:20270201T130000Z';
test('El ejemplo importa dos entregas en hora de Quito',()=>{
  const {changes}=parse(sample);
  assert.deepEqual(changes.map(x=>x.time),['11:00','13:00']);
});
test('Reimportar sin cambios conserva la agenda',()=>{
  const {changes}=parse(sample);changes[0].done=true;
  const again=parse(sample,changes);
  assert.equal(again.unchanged,2);assert.equal(again.changes.length,0);
  assert.equal(changes[0].done,true);
});
test('Reprogramar mantiene el estado y usa el UID',()=>{
  const old=parse(sample).changes;old[0].done=true;
  const updates=parse(sample.replace('20270202T160000Z','20270203T160000Z'),old).changes;
  assert.equal(updates.length,1);assert.equal(updates[0].date,'2027-02-03');assert.equal(updates[0].done,true);
});
test('DUE prima sobre DTSTART, incluso con TZID',()=>{
  const a=parse(wrap(one(row+'\nDUE;TZID=America/Guayaquil:20270202T193000','VTODO')));
  assert.equal(a.changes[0].time,'19:30');
});
test('Fechas completas y texto plegado con comas',()=>{
  const a=parse(wrap(one('SUMMARY:Guía\\, parte \n dos\nDTSTART;VALUE=DATE:20270201')));
  assert.equal(a.changes[0].time,'23:59');assert.equal(a.changes[0].name,'Guía, parte dos');
});
test('Se conserva la mayor secuencia y se ignora la alarma interna',()=>{
  const a=parse(wrap(one(row+'\nSEQUENCE:4\nBEGIN:VALARM\nSUMMARY:Aviso\nEND:VALARM')+one(row.replace('Tarea','Anterior')+'\nSEQUENCE:2')));
  assert.equal(a.duplicates,1);assert.equal(a.changes[0].name,'Tarea');
});
test('Explica omisiones y no borra tareas ausentes',()=>{
  const before=parse(sample).changes;
  const a=parse(wrap(one(row+'\nSTATUS:CANCELLED')+one('RRULE:FREQ=WEEKLY')+one('SUMMARY:Sin fecha')+one('SUMMARY:Fecha\nDTSTART:20270230')),before);
  assert.deepEqual([a.total,a.cancelled,a.recurring,a.invalid,a.changes.length,before.length],[4,1,1,2,0,2]);
});
test('Se rechazan páginas HTML y calendarios incompletos',()=>{
  assert.throws(()=>parse('<html>Inicia sesión</html>'));assert.throws(()=>parse('BEGIN:VCALENDAR\n'));
});
