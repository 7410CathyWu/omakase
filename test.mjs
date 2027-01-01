import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source = readFileSync(new URL('./src/application_checklist.js',import.meta.url),'utf8');
function mount(fetch) {
  const context = {
    document:{addEventListener(){},querySelector:()=>null,dispatchEvent(){}},
    CSS:{escape:String}, URL, Event, state:{module:'test'}, applicationRequirementCatalog:{programs:{}},
    api:async()=>({programs:{}}),fetch
  };
  runInNewContext(source,context);
  return context;
}
test('pending writes are visible and the same click is saved once',async()=>{
  const writes = [];
  const app = mount(async (_,request)=>{
    writes.push(JSON.parse(request.body));
    return {ok:true,json:async()=>({checks:{draft:{checked:true}}})};
  });
  app.saveApplicationCheck('1','draft',true);
  app.saveApplicationCheck('1','draft',true);
  assert.ok(app.checklistChecked('1','draft'));
  await app.flushApplicationChecklists();
  assert.equal(writes.length,1);
  assert.equal(app.applicationChecklistPending(),false);
});
test('an unsuccessful write prevents a silent exit',async()=>{
  const app = mount(async()=>{throw Error('Offline')});
  app.saveApplicationCheck('1','draft',true);
  await assert.rejects(app.flushApplicationChecklists(),/not saved/);
  assert.ok(app.applicationChecklistPending());
});
