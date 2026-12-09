import {type SocialSource,type Page} from "./social-sources";
/** Official public API: only original posts by the resolved account, never reposts. */
export async function blueskyPages(source:SocialSource,now:Date,request:typeof fetch=fetch,maxAgeDays=3) {
 const api="https://public.api.bsky.app/xrpc/",cutoff=now.getTime()-maxAgeDays*86400000;
 const get=async(method:string,params:Record<string,string>)=>{
  const response=await request(api+method+"?"+new URLSearchParams(params),{signal:AbortSignal.timeout(12000)});
  if(!response.ok){await response.body?.cancel();throw new Error("Bluesky public API HTTP "+response.status);}
  return response.json() as Promise<any>;
 };
 const owner=await get("app.bsky.actor.getProfile",{actor:source.account});
 if(typeof owner.did!=="string"||owner.handle?.toLowerCase()!==source.account.toLowerCase())throw new Error("Bluesky account identity mismatch");
 const results:Page[]=[];let cursor:string|undefined,limited=false;
 for(let page=0;page<3;page++){
  const data=await get("app.bsky.feed.getAuthorFeed",{actor:owner.did,limit:"100",filter:"posts_no_replies",...(cursor?{cursor}:{})});
  if(!Array.isArray(data.feed))throw new Error("Invalid Bluesky author feed");
  let allOlder=data.feed.length>0;
  for(const item of data.feed){
   const post=item.post,record=post?.record,date=Date.parse(record?.createdAt);
   // Feed indexing dates are not original publication dates. Unknown dates cannot prove the cutoff.
   if(!Number.isFinite(date)||date>=cutoff)allOlder=false;
   if(item.reason||post?.author?.did!==owner.did||record?.$type!=="app.bsky.feed.post"||typeof record.text!=="string"||!record.text.trim())continue;
   const prefix="at://"+owner.did+"/app.bsky.feed.post/";
   if(typeof post.uri!=="string"||!post.uri.startsWith(prefix)||!Number.isFinite(date)||date>now.getTime()||date<cutoff)continue;
   const key=post.uri.slice(prefix.length);if(!/^[a-z0-9]+$/i.test(key))continue;
   const url=source.url+"/post/"+key;
   results.push({url,author:source.url,published_date:new Date(date).toISOString(),description:record.text,text:record.text,links:[]});
  }
  if(!data.cursor||allOlder)break;
  cursor=data.cursor;limited=page===2;
 }
 return {results,limited};
}
