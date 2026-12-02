const POLITICS_SCHEMA = 1;
const TERM_YEARS = 4;
const MAX_RECORDS = 20;
const ADULT_AGE_DAYS = 18 * 365.2425;
const MONTH_LENGTHS_COMMON = [31,28,31,30,31,30,31,31,30,31,30,31];
const MONTH_LENGTHS_LEAP = [31,29,31,30,31,30,31,31,30,31,30,31];
function assert(condition,message){if(!condition)throw new TypeError(message);}
function clamp(value,minimum,maximum){return Math.max(minimum,Math.min(maximum,value));}
function isLeapYear(year){return year%4===0&&(year%100!==0||year%400===0);}
function daysBeforeYear(year){return 365*year+Math.floor((year+3)/4)-Math.floor((year+99)/100)+Math.floor((year+399)/400);}
function calendarDate(dayIndex){let remaining=dayIndex,year=0;while(remaining>=(isLeapYear(year)?366:365)){remaining-=isLeapYear(year)?366:365;year+=1;}const lengths=isLeapYear(year)?MONTH_LENGTHS_LEAP:MONTH_LENGTHS_COMMON;let month=0;while(remaining>=lengths[month]){remaining-=lengths[month];month+=1;}return {year,month:month+1,day:remaining+1,dayOfYear:dayIndex-daysBeforeYear(year),dayIndex};}
function dayIndexFromDate(year,month,day){const lengths=isLeapYear(year)?MONTH_LENGTHS_LEAP:MONTH_LENGTHS_COMMON;return daysBeforeYear(year)+lengths.slice(0,month-1).reduce((sum,value)=>sum+value,0)+day-1;}
function addCalendarYears(dayIndex,years){const date=calendarDate(dayIndex),targetYear=date.year+years;const lengths=isLeapYear(targetYear)?MONTH_LENGTHS_LEAP:MONTH_LENGTHS_COMMON;return dayIndexFromDate(targetYear,date.month,Math.min(date.day,lengths[date.month-1]));}
function hashUnit(value){const text=String(value);let hash=2166136261;for(let i=0;i<text.length;i+=1){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}return (hash>>>0)/0x100000000;}
function isAdult(person){return person.ageDays>=ADULT_AGE_DAYS;}
export function ensurePolitics(world,settlement){assert(world&&Number.isSafeInteger(world.day)&&settlement?.governance,"Stato politico non valido");const governance=settlement.governance;governance.councilMemberIds??=[];if(!governance.politics)governance.politics={schemaVersion:POLITICS_SCHEMA,termStartedDay:world.day,nextElectionDay:addCalendarYears(world.day,TERM_YEARS),lastElectionDay:null,electionCount:0,records:[]};assert(governance.politics.schemaVersion===POLITICS_SCHEMA,"Versione politica non supportata");return governance.politics;}
function candidateMerit(person,incumbents){const needPressure=(person.needs.food+person.needs.water+person.needs.social)/300;const wealth=person.wealth/(person.wealth+10);return clamp(person.skills.leadership*.38+person.culture.cooperation*.2+person.culture.curiosity*.08+person.health/100*.1+(1-needPressure)*.12+wealth*.04+(incumbents.has(person.id)?0.08:0),0,1);}
function culturalAffinity(voter,candidate){const keys=["cooperation","curiosity","spirituality","tradition"];return clamp(1-keys.reduce((sum,key)=>sum+Math.abs(voter.culture[key]-candidate.culture[key]),0)/keys.length,0,1);}
function socialAffinity(voter,candidate){if(voter.partnerId===candidate.id)return .12;if(voter.parentIds.includes(candidate.id)||voter.childIds.includes(candidate.id))return .09;if(voter.guardianId===candidate.id||candidate.guardianId===voter.id)return .07;return 0;}
function recordEvent(world,type,summary,causes,effects,personIds,settlementId){const event={id:world.nextIds.event++,day:world.day,date:calendarDate(world.day),type,summary,causes:causes.map(item=>({...item})),effects:effects.map(item=>({...item})),personIds:[...new Set(personIds)],settlementIds:[settlementId]};world.events.push(event);return event;}
function postponeElection(world,settlement,state,reason,eligibleVoters){state.nextElectionDay=addCalendarYears(world.day,1);recordEvent(world,"elezione_rinviata","L'elezione del consiglio di "+settlement.name+" è stata rinviata",[{kind:reason,elettoriAmmissibili:eligibleVoters}],[{kind:"nuova_data_elettorale",day:state.nextElectionDay}],[],settlement.id);}
export function advancePolitics(world,settlement,residents){
  const state=ensurePolitics(world,settlement);if(world.day<state.nextElectionDay)return false;
  const adults=residents.filter(p=>p.alive&&p.settlementId===settlement.id&&isAdult(p)).sort((a,b)=>a.id-b.id);
  if(adults.length===0){postponeElection(world,settlement,state,"assenza_di_elettori_maggiorenni",0);return false;}
  const previousTermStartedDay=state.termStartedDay,incumbents=new Set(settlement.governance.councilMemberIds);
  const merits=new Map(adults.map(p=>[p.id,candidateMerit(p,incumbents)]));
  const availableSeats=Math.min(5,Math.max(1,Math.ceil(adults.length/20))),candidateLimit=Math.min(adults.length,Math.max(8,availableSeats*4));
  const candidates=[...adults].sort((a,b)=>merits.get(b.id)-merits.get(a.id)||a.id-b.id).slice(0,candidateLimit);
  const votes=new Map(candidates.map(p=>[p.id,0]));let votesCast=0;
  for(const voter of adults){const turnout=clamp(.55+settlement.governance.publicOrder*.24+voter.culture.cooperation*.1-voter.needs.social*.0015,.25,.97);
    if(hashUnit(world.seed+":"+settlement.id+":"+world.day+":"+voter.id+":turnout")>=turnout)continue;
    let preferred=null,preferredScore=-Infinity;
    for(const candidate of candidates){const score=merits.get(candidate.id)*.68+culturalAffinity(voter,candidate)*.25+socialAffinity(voter,candidate)*.07;
      if(score>preferredScore+1e-12||(Math.abs(score-preferredScore)<=1e-12&&(preferred===null||candidate.id<preferred.id))){preferred=candidate;preferredScore=score;}}
    if(preferred){votes.set(preferred.id,votes.get(preferred.id)+1);votesCast+=1;}}
  if(votesCast===0){postponeElection(world,settlement,state,"assenza_di_voti_validi",adults.length);return false;}
  const results=candidates.map(p=>({personId:p.id,votes:votes.get(p.id),merit:merits.get(p.id)})).sort((a,b)=>b.votes-a.votes||b.merit-a.merit||a.personId-b.personId);
  const winners=results.filter(result=>result.votes>0).slice(0,availableSeats);settlement.governance.councilMemberIds=winners.map(w=>w.personId);
  const turnout=votesCast/adults.length;state.electionCount+=1;state.lastElectionDay=world.day;state.termStartedDay=world.day;state.nextElectionDay=addCalendarYears(world.day,TERM_YEARS);
  const record={day:world.day,eligibleVoters:adults.length,candidateCount:candidates.length,votesCast,turnout,seatCount:winners.length,winners,candidateResults:results};
  state.records.push(record);if(state.records.length>MAX_RECORDS)state.records.splice(0,state.records.length-MAX_RECORDS);
  settlement.governance.legitimacy=clamp(settlement.governance.legitimacy+(turnout-.6)*.08+.01,0,1);
  recordEvent(world,"elezione_comunitaria","Il consiglio di "+settlement.name+" è stato rinnovato tramite elezione",
    [{kind:"scadenza_del_mandato",durataGiorni:world.day-previousTermStartedDay},{kind:"partecipazione",elettoriAmmissibili:adults.length,votiEspressi:votesCast,affluenza:turnout}],
    [{kind:"consiglio_eletto",membri:winners.map(w=>w.personId),seggi:winners.length},{kind:"prossima_elezione",day:state.nextElectionDay}],candidates.map(p=>p.id),settlement.id);
  return true;
}
export function assertPoliticsInvariants(world,settlement){
  const state=settlement.governance?.politics;assert(state&&state.schemaVersion===POLITICS_SCHEMA,"Registro politico mancante nell'insediamento "+settlement.id);
  const peopleById=new Map(world.people.map(p=>[p.id,p]));
  assert(Number.isSafeInteger(state.termStartedDay)&&state.termStartedDay>=settlement.foundedDay&&state.termStartedDay<=world.day,"Inizio del mandato non valido nell'insediamento "+settlement.id);
  assert(Number.isSafeInteger(state.nextElectionDay)&&state.nextElectionDay>=state.termStartedDay,"Prossima elezione non valida nell'insediamento "+settlement.id);
  assert(state.lastElectionDay===null||(Number.isSafeInteger(state.lastElectionDay)&&state.lastElectionDay>=settlement.foundedDay&&state.lastElectionDay<=world.day),"Data dell'ultima elezione non valida nell'insediamento "+settlement.id);
  assert(Number.isSafeInteger(state.electionCount)&&state.electionCount>=0&&Array.isArray(state.records)&&state.records.length<=MAX_RECORDS&&state.electionCount>=state.records.length,"Registro elettorale non valido nell'insediamento "+settlement.id);
  let previousDay=-1;
  for(const record of state.records){assert(Number.isSafeInteger(record.day)&&record.day>previousDay&&record.day<=world.day,"Data elettorale non valida nell'insediamento "+settlement.id);previousDay=record.day;
    assert(Number.isSafeInteger(record.eligibleVoters)&&record.eligibleVoters>0&&Number.isSafeInteger(record.candidateCount)&&record.candidateCount>0&&Number.isSafeInteger(record.votesCast)&&record.votesCast>0&&record.votesCast<=record.eligibleVoters&&Number.isFinite(record.turnout)&&record.turnout>0&&record.turnout<=1&&Math.abs(record.turnout-record.votesCast/record.eligibleVoters)<1e-12,"Partecipazione elettorale non valida nell'insediamento "+settlement.id);
    assert(Number.isSafeInteger(record.seatCount)&&record.seatCount>0&&record.seatCount<=5&&Array.isArray(record.winners)&&record.winners.length===record.seatCount&&Array.isArray(record.candidateResults)&&record.candidateResults.length===record.candidateCount,"Risultato elettorale non valido nell'insediamento "+settlement.id);
    const candidateIds=new Set(),winnerIds=new Set();let voteTotal=0;
    for(const result of record.candidateResults){assert(peopleById.has(result.personId)&&!candidateIds.has(result.personId)&&Number.isSafeInteger(result.votes)&&result.votes>=0&&Number.isFinite(result.merit)&&result.merit>=0&&result.merit<=1,"Candidato elettorale non valido nell'insediamento "+settlement.id);candidateIds.add(result.personId);voteTotal+=result.votes;}
    assert(voteTotal===record.votesCast,"Totale dei voti incoerente nell'insediamento "+settlement.id);
    for(const winner of record.winners){assert(candidateIds.has(winner.personId)&&!winnerIds.has(winner.personId)&&Number.isSafeInteger(winner.votes)&&winner.votes>0&&Number.isFinite(winner.merit),"Eletto non valido nell'insediamento "+settlement.id);winnerIds.add(winner.personId);}}
  if(state.lastElectionDay!==null)assert(state.records.length>0&&state.records[state.records.length-1].day===state.lastElectionDay,"Ultima elezione non coerente con la cronologia nell'insediamento "+settlement.id);
  else assert(state.electionCount===0&&state.records.length===0,"Registro elettorale privo della data dell'ultima elezione nell'insediamento "+settlement.id);
  const councilIds=settlement.governance.councilMemberIds;assert(Array.isArray(councilIds)&&new Set(councilIds).size===councilIds.length,"Consiglio duplicato nell'insediamento "+settlement.id);
  for(const id of councilIds){const member=peopleById.get(id);assert(member&&member.alive&&member.settlementId===settlement.id&&isAdult(member),"Consigliere non eleggibile nell'insediamento "+settlement.id);}
  return true;
}
