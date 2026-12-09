import {test} from "node:test";
import assert from "node:assert/strict";
import {promises as fs} from "node:fs";
import path from "node:path";
import {tmpdir} from "node:os";
import {topicActivity} from "../shared/topic-activity";
import {publishData} from "../tools/publication";
import {cleanupTopics} from "../tools/collection-maintenance";
import {refreshCollectionSources,collectionActors} from "../tools/collection-sources";
import {blueskyPages} from "../tools/bluesky";
import {collectSocial} from "../tools/social-collection";
import {dailyCollection} from "../tools/daily-collection";
const now=new Date("2026-12-09T12:00:00Z"),date="2026-12-08T10:00:00Z";
const actor={id:1,name:"Source",slug:"source",actor_type:"independants",feed_url:"https://source.example/",created_at:date,updated_at:date,libAutor:1,indivCol:2,natioMon:3,progCons:4,source_qualification:{status:"website_only",reference_url:"https://source.example/"}};
const topic={id:1,slug:"topic",title:"Topic",summary:null,angleNote:null,startAt:"2026-10-01T10:00:00Z",created_at:"2026-12-08T10:00:00Z",updatedAt:date};
const article={id:1,actorId:1,topicId:1,url:"https://source.example/article",title:"Article",published_at:"2026-11-09T10:00:00Z",created_at:date};
async function fixture(){const dir=await fs.mkdtemp(path.join(tmpdir(),"curios-maintenance-"));return {dir,data:path.join(dir,"data"),collection:path.join(dir,"collection")};}
async function write(file:string,data:unknown){await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,JSON.stringify(data));}
test("one month inactivity uses latest publication, never import or text revision dates",()=>{
 assert.equal(topicActivity(topic,[article],now).inactive,true);
 assert.equal(topicActivity(topic,[article,{published_at:date}],now).inactive,false);
 assert.equal(topicActivity(topic,[article,{published_at:"2027-01-01T00:00:00Z"}],now).inactive,true);
 assert.equal(topicActivity({...topic,startAt:null},[],now).inactive,false);
});
test("expired topics leave both index and detail files, retain source history, and revive on a new publication",async()=>{
 const f=await fixture(),output=path.join(f.dir,"public");try{
  await write(path.join(f.data,"actors.json"),[actor]);await write(path.join(f.data,"topics.json"),[topic]);await write(path.join(f.data,"articles.json"),[article]);
  const before=await fs.readFile(path.join(f.data,"topics.json"),"utf8"),expired=await publishData(f.data,output,{now});
  assert.equal(expired.topics,0);assert.equal(expired.inactive_topics,1);
  await assert.rejects(fs.access(path.join(output,"releases",expired.version,"topics/topic.json")));
  assert.equal(await fs.readFile(path.join(f.data,"topics.json"),"utf8"),before);
  await write(path.join(f.data,"articles.json"),[article,{...article,id:2,url:"https://source.example/new",published_at:date}]);
  const active=await publishData(f.data,output,{now});assert.equal(active.topics,1);assert.equal(active.articles,2);
 }finally{await fs.rm(f.dir,{recursive:true,force:true});}
});
test("private cleanup counts recent work inside an old folder and keeps unfinished archives",async()=>{
 const f=await fixture();try{
  for(const name of ["2026-10-01-closed","2026-10-01-pending","2026-10-01-active"]){
   const folder=path.join(f.collection,name);await write(path.join(folder,"retention.json"),{version:1,closed:true});
   const old=new Date("2026-10-01T12:00:00Z");await fs.utimes(path.join(folder,"retention.json"),old,old);
  }
  await write(path.join(f.collection,"2026-10-01-active","proof.json"),{});
  await fs.utimes(path.join(f.collection,"2026-10-01-active","proof.json"),now,now);
  await write(path.join(f.collection,"2026-10-01-pending","inbox.json"),{entries:[{status:"pending"}]});
  const old=new Date("2026-10-01T12:00:00Z");await fs.utimes(path.join(f.collection,"2026-10-01-pending","inbox.json"),old,old);
  const report=await cleanupTopics(f.collection,{now,apply:true});
  assert.deepEqual(report.folders.filter(r=>r.status==="deleted").map(r=>r.name),["2026-10-01-closed"]);
  assert.equal(report.folders.find(r=>r.name.endsWith("active"))?.expires_on,"2027-01-09");
  assert.equal(report.folders.find(r=>r.name.endsWith("pending"))?.status,"protected");
 }finally{await fs.rm(f.dir,{recursive:true,force:true});}
});
test("automatic feed refresh follows declared official RSS subdomains, caches checks and preserves user actors",async()=>{
 const f=await fixture();try{
  await write(path.join(f.data,"actors.json"),[actor,{...actor,id:2,slug:"other",actor_type:"influenceur",source_qualification:{status:"scope_review_required",reference_url:"https://shared.example/author"}}]);await write(path.join(f.data,"mapactors.json"),[]);
  const original=await fs.readFile(path.join(f.data,"actors.json"),"utf8");let requests=0;
  const check=async(url:string)=>{requests++;return {check:{url,final_url:url,kind:url.includes("rss.")?"rss":"html",entries:url.includes("rss.")?5:0},discovered:["https://rss.source.example/feed","https://unrelated.example/feed"]};};
  const first=await refreshCollectionSources(f.data,f.collection,check,now);assert.equal(first.verified_feeds,1);
  const effective=await collectionActors(f.data,f.collection);assert.equal(effective[0].feed_url,"https://rss.source.example/feed");assert.equal(effective[0].libAutor,1);assert.equal(effective[1].source_qualification.status,"scope_review_required");
  const before=requests;await refreshCollectionSources(f.data,f.collection,check,now);assert.equal(requests,before);
  await write(path.join(f.collection,"daily-last-run.json"),{steps:[{report:{sources:[{actorId:1,status:"error"}]}}]});
  await refreshCollectionSources(f.data,f.collection,check,now);assert.ok(requests>before);
  assert.equal(await fs.readFile(path.join(f.data,"actors.json"),"utf8"),original);
  await write(path.join(f.data,"actors.json"),[{...actor,feed_url:"https://source.example/manually-changed"}]);
  assert.equal((await collectionActors(f.data,f.collection))[0].feed_url,"https://source.example/manually-changed");
 }finally{await fs.rm(f.dir,{recursive:true,force:true});}
});
const social={actorId:1,actor_name:"Source",platform:"bluesky",account:"source.example",url:"https://bsky.app/profile/source.example",references:[]};
const post=(id:string,options:any={})=>({post:{uri:"at://did:plc:owner/app.bsky.feed.post/"+id,author:{did:"did:plc:owner"},record:{$type:"app.bsky.feed.post",text:"Débat sur une politique publique",createdAt:date},...options}});
test("native free Bluesky collection checks identity and excludes reposts, other authors and future records",async()=>{
 const calls:string[]=[];const request=async(input:any)=>{const u=String(input);calls.push(u);return new Response(JSON.stringify(u.includes("getProfile")?{did:"did:plc:owner",handle:"source.example"}:{feed:[post("good"),{...post("repost"),reason:{$type:"app.bsky.feed.defs#reasonRepost"}},post("other",{author:{did:"did:plc:other"}}),post("future",{record:{$type:"app.bsky.feed.post",text:"Future",createdAt:"2027-01-01T00:00:00Z"}})]}));};
 const feed=await blueskyPages(social,now,request as typeof fetch);assert.equal(feed.results.length,1);assert.ok(feed.results[0].url.endsWith("/good"));assert.equal(calls.length,2);
 await assert.rejects(blueskyPages(social,now,(async()=>new Response(JSON.stringify({did:"did:plc:wrong",handle:"other.example"}))) as typeof fetch),/identity mismatch/);
 const f=await fixture();try{
  await write(path.join(f.data,"actors.json"),[{...actor,actor_type:"influenceur",additional_urls:[social.url]}]);await write(path.join(f.data,"mapactors.json"),[]);await write(path.join(f.data,"topics.json"),[]);await write(path.join(f.data,"articles.json"),[]);
  const first=await collectSocial({dataDir:f.data,collectionDir:f.collection,platforms:["bluesky"],request:request as typeof fetch,now});assert.equal(first.new_items,1);assert.equal(first.pages_requested,0);
  const second=await collectSocial({dataDir:f.data,collectionDir:f.collection,platforms:["bluesky"],request:request as typeof fetch,now});assert.equal(second.new_items,0);assert.equal(second.duplicates,1);
  assert.equal(JSON.parse(await fs.readFile(path.join(f.collection,"collecting.json"),"utf8")).candidates.length,1);
 }finally{await fs.rm(f.dir,{recursive:true,force:true});}
});
test("daily automation refreshes sources before collection and keeps collecting when refresh fails",async()=>{
 const f=await fixture(),calls:string[]=[];try{
  const result=await dailyCollection(f.collection,async(name)=>{calls.push(name);return {name,code:name==="source-refresh"?1:0,report:{sources:[],new_items:0}};});
  assert.deepEqual(calls,["source-refresh","rss","social"]);assert.equal(result.status,"partial");assert.ok(result.warnings.some((w:string)=>w.includes("Source refresh failed")));
 }finally{await fs.rm(f.dir,{recursive:true,force:true});}
});

test("a verified personal-domain Bluesky account is discovered automatically without changing the actor",async()=>{
 const f=await fixture();try{
  await write(path.join(f.data,"actors.json"),[{...actor,actor_type:"influenceur"}]);await write(path.join(f.data,"mapactors.json"),[]);
  const check=async(url:string)=>({check:{url,final_url:url,kind:"html"},discovered:[]});
  const request=(async()=>new Response(JSON.stringify({did:"did:plc:owner",handle:"source.example"}))) as typeof fetch;
  const report=await refreshCollectionSources(f.data,f.collection,check,now,request);assert.equal(report.verified_bluesky_accounts,1);
  assert.ok((await collectionActors(f.data,f.collection))[0].additional_urls.includes("https://bsky.app/profile/source.example"));
 }finally{await fs.rm(f.dir,{recursive:true,force:true});}
});
