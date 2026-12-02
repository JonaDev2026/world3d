import test from "node:test";
import assert from "node:assert/strict";
import {advanceDays,assertWorldInvariants,createWorld,deserializeWorld,serializeWorld,worldSummary} from "../engine.mjs";

test("il consiglio iniziale è composto soltanto da adulti residenti",()=>{
  const world=createWorld({seed:"politics-initial-council",population:80});
  const settlement=world.settlements[0];
  for(const id of settlement.governance.councilMemberIds){
    const person=world.people.find(p=>p.id===id);
    assert.ok(person&&person.alive&&person.settlementId===settlement.id);
    assert.ok(person.ageDays>=18*365.2425);
  }
  assertWorldInvariants(world);
});
test("l'elezione comunitaria rinnova il consiglio alla scadenza del mandato",()=>{
  const world=createWorld({seed:"politics-election",population:80}),settlement=world.settlements[0];
  settlement.resources.food=1_000_000;settlement.resources.water=1_000_000;
  const electionDay=settlement.governance.politics.nextElectionDay;
  advanceDays(world,electionDay+1);
  const politics=settlement.governance.politics;
  assert.equal(politics.electionCount,1);assert.equal(politics.lastElectionDay,electionDay);
  assert.ok(politics.nextElectionDay>world.day&&settlement.governance.councilMemberIds.length>0);
  assert.ok(world.events.some(e=>e.type==="elezione_comunitaria"&&e.day===electionDay));
  for(const id of settlement.governance.councilMemberIds){
    const person=world.people.find(p=>p.id===id);
    assert.ok(person&&person.alive&&person.settlementId===settlement.id&&person.ageDays>=18*365.2425);
  }
  assert.equal(worldSummary(world).elections,1);assertWorldInvariants(world);
});
test("l'elezione viene rinviata se la comunità non ha elettori maggiorenni",()=>{
  const world=createWorld({seed:"politics-no-adults",population:12}),settlement=world.settlements[0];
  for(const person of world.people)person.ageDays=0;
  settlement.governance.councilMemberIds=[];
  const dueDay=settlement.governance.politics.nextElectionDay;
  advanceDays(world,dueDay+1);
  assert.equal(settlement.governance.politics.electionCount,0);
  assert.ok(settlement.governance.politics.nextElectionDay>world.day);
  assert.ok(world.events.some(e=>e.type==="elezione_rinviata"));assertWorldInvariants(world);
});
test("il risultato elettorale resta deterministico dopo checkpoint e ripristino",()=>{
  const whole=createWorld({seed:"politics-checkpoint",population:48}),split=createWorld({seed:"politics-checkpoint",population:48});
  for(const world of [whole,split]){world.settlements[0].resources.food=1_000_000;world.settlements[0].resources.water=1_000_000;}
  const totalDays=whole.settlements[0].governance.politics.nextElectionDay+1;
  advanceDays(whole,totalDays);advanceDays(split,500);
  const restored=deserializeWorld(serializeWorld(split));advanceDays(restored,totalDays-500);
  assert.equal(serializeWorld(restored),serializeWorld(whole));
});
test("i checkpoint schema 9 ricevono un mandato politico iniziale",()=>{
  const world=createWorld({seed:"politics-migration",population:16}),legacy=JSON.parse(serializeWorld(world));
  legacy.schemaVersion=9;for(const settlement of legacy.settlements)delete settlement.governance.politics;
  const restored=deserializeWorld(JSON.stringify(legacy));
  assert.equal(restored.schemaVersion,10);assert.equal(restored.settlements[0].governance.politics.electionCount,0);
  assert.ok(restored.settlements[0].governance.politics.nextElectionDay>restored.day);assertWorldInvariants(restored);
});
