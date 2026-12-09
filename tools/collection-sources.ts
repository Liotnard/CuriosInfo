import {promises as fs} from "node:fs";
import path from "node:path";
import {probe,platform,placeholder,type Check} from "./source-check";
export async function collectionActors(dataDir:string,collectionDir:string) {
 const actors=JSON.parse(await fs.readFile(path.join(dataDir,"actors.json"),"utf8"));
 let saved:any;try{saved=JSON.parse(await fs.readFile(path.join(collectionDir,"source-overrides.json"),"utf8"));}catch(e:any){if(e.code!=="ENOENT")throw e;}
 return actors.map((a:any)=>{
  const override=saved?.actors?.find((o:any)=>o.id===a.id&&o.base_feed_url===a.feed_url);
  return override?{...a,feed_url:override.feed_url,source_qualification:override.qualification,additional_urls:[...new Set([...(a.additional_urls??[]),...(override.social_urls??[])])]}:a;
 });
}
const sameFamily=(a:string,b:string)=>{try{const x=new URL(a).hostname.replace(/^www\./,""),y=new URL(b).hostname.replace(/^www\./,"");return x===y||x.endsWith("."+y)||y.endsWith("."+x);}catch{return false;}};
/** Requalify configured feeds and feeds explicitly declared by their official website. No search guesses. */
export async function refreshCollectionSources(dataDir:string,collectionDir:string,check=probe,now=new Date(),request:typeof fetch=fetch) {
 await fs.mkdir(collectionDir,{recursive:true});const lockPath=path.join(collectionDir,"collection.lock"),lock=await fs.open(lockPath,"wx");
 try{
  const actors=JSON.parse(await fs.readFile(path.join(dataDir,"actors.json"),"utf8")),maps=JSON.parse(await fs.readFile(path.join(dataDir,"mapactors.json"),"utf8"));
  const file=path.join(collectionDir,"source-overrides.json");let previous:any={version:1,actors:[]},daily:any={};
  try{previous=JSON.parse(await fs.readFile(file,"utf8"));}catch(e:any){if(e.code!=="ENOENT")throw e;}
  try{daily=JSON.parse(await fs.readFile(path.join(collectionDir,"daily-last-run.json"),"utf8"));}catch(e:any){if(e.code!=="ENOENT")throw e;}
  const failures=new Set((daily.steps??[]).flatMap((s:any)=>(s.report?.sources??[]).filter((r:any)=>r.status==="error").map((r:any)=>r.actorId)));
  const rows:any[]=[];let requests=0;
  const checked=async(url:string)=>{requests++;return check(url);};
  for(const a of actors){
   // Current priority gaps. Other configured sources keep their existing collector behavior.
   if(!["independants","influenceur"].includes(a.actor_type))continue;
   const saved=previous.actors?.find((o:any)=>o.id===a.id&&o.base_feed_url===a.feed_url);
   if(previous.version===2&&saved&&now.getTime()-Date.parse(saved.checked_at)<7*86400000&&!failures.has(a.id)){rows.push(saved);continue;}
   const current=saved?.feed_url??a.feed_url;
   const urls=[a.website_url,a.source_qualification?.reference_url,...(maps.find((m:any)=>m.id===a.id)?.urls??[])].filter((u:any)=>typeof u==="string"&&!placeholder(u)&&!platform(u)&&/^https?:/.test(u));
   const home=urls[0],checks:Check[]=[];let selected:{url:string;check:Check}|undefined;
   const personal=a.actor_type==="influenceur";
   const shared=personal&&(a.source_qualification?.status==="scope_review_required"||!home||/(?:iris-france|mediapart|assemblee-nationale|europarl|linkedin|patreon|linktr\.ee|spotify|apple\.com|france\.tv|radiofrance|theguardian|washingtonpost)/i.test(new URL(home).hostname));
   if(shared){rows.push({id:a.id,base_feed_url:a.feed_url,feed_url:a.feed_url,qualification:a.source_qualification,checked_at:now.toISOString(),status:"scope_review_required",checks});continue;}
   const social_urls:string[]=[];let bluesky_status="not_checked";
   if(personal&&home){
    // Domain handles prove control of an already documented official domain; never search by a display name.
    const handle=new URL(home).hostname.replace(/^www\./,"");
    try{
     requests++;const response=await request("https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor="+encodeURIComponent(handle),{signal:AbortSignal.timeout(8000)});
     if(response.ok){const profile=await response.json() as any;if(profile.handle?.toLowerCase()===handle&&typeof profile.did==="string"&&profile.did.startsWith("did:")){social_urls.push("https://bsky.app/profile/"+handle);bluesky_status="domain_handle_verified";}else bluesky_status="identity_mismatch";}
     else{await response.body?.cancel();bluesky_status="HTTP "+response.status;}
    }catch{bluesky_status="unavailable";}
   }
   if(current&&!placeholder(current)&&!platform(current)){
    const r=await checked(current);checks.push(r.check);
    if(["rss","atom"].includes(r.check.kind)&&(r.check.entries??0)>0&&sameFamily(current,r.check.final_url??current))selected={url:current,check:r.check};
   }
   if(!selected&&home){
    const result=await checked(home);checks.push(result.check);
    if(["rss","atom"].includes(result.check.kind)&&(result.check.entries??0)>0&&sameFamily(home,result.check.final_url??home))selected={url:home,check:result.check};
    // Only feeds declared by the official site, including its API/RSS subdomains.
    for(const feed of [...new Set(result.discovered)].filter(u=>sameFamily(u,home)).slice(0,4)){
     if(selected)break;const r=await checked(feed);checks.push(r.check);
     if(["rss","atom"].includes(r.check.kind)&&(r.check.entries??0)>0&&sameFamily(home,r.check.final_url??feed))selected={url:feed,check:r.check};
    }
   }
   const qualification=selected?{...a.source_qualification,status:"feed_verified",checked_at:now.toISOString(),method:"declared_feed_refresh",format:selected.check.kind,entries:selected.check.entries}:a.source_qualification;
   rows.push({id:a.id,base_feed_url:a.feed_url,feed_url:selected?.url??a.feed_url,qualification,checked_at:now.toISOString(),status:selected?"feed_verified":"no_verified_feed",checks,social_urls,bluesky_status});
  }
  const next={version:2,updated_at:now.toISOString(),actors:rows},temp=file+".tmp";
  await fs.writeFile(temp,JSON.stringify(next,null,2)+"\n");await fs.rename(temp,file);
  return {checked_at:now.toISOString(),requests,actors:rows.length,verified_feeds:rows.filter(r=>r.status==="feed_verified").length,verified_bluesky_accounts:rows.filter(r=>r.social_urls?.length).length,unresolved:rows.filter(r=>r.status!=="feed_verified").map(r=>r.id)};
 }finally{await lock.close();await fs.rm(lockPath,{force:true});}
}
