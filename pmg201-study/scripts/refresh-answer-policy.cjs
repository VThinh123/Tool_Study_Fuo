const fs=require('node:fs'),path=require('node:path'),B=require('../lib/banks.cjs');
let total=0;
for(const m of B.listManifests()){
 if(!B.hasBank(m.id))continue;
 const old=B.loadBank(m.id),bank=B.saveBank(m,old.questions,old.failures||[]);
 total+=bank.questions.length;
}
console.log('Updated answer policy for '+total+' cached questions; source images and study progress are preserved.');
