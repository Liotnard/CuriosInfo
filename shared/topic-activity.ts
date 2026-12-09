/** One calendar month, using dates in Paris; editing a summary is not activity. */
export function parisDate(now=new Date()) {
 return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Paris",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
}
export function expiresOn(date:string) {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error("Invalid activity date");
 const [year,month,day]=date.split("-").map(Number),base=new Date(Date.UTC(year,month-1,day));
 if(base.toISOString().slice(0,10)!==date)throw new Error("Invalid activity date");
 const target=new Date(Date.UTC(year,month,1));
 const last=new Date(Date.UTC(target.getUTCFullYear(),target.getUTCMonth()+1,0)).getUTCDate();
 target.setUTCDate(Math.min(day,last));return target.toISOString().slice(0,10);
}
export function topicActivity(topic:{startAt?:string|null;created_at:string},articles:{published_at:string}[],now=new Date()) {
 const dates=articles.map(a=>Date.parse(a.published_at)).filter(n=>Number.isFinite(n)&&n<=now.getTime());
 // A newer creation/import date must not rejuvenate old articles.
 const latest=dates.length?Math.max(...dates):Date.parse(topic.startAt??topic.created_at);
 if(!Number.isFinite(latest)||latest>now.getTime())return {lastActivity:null,expiresOn:null,inactive:false};
 const activity=parisDate(new Date(latest)),expires=expiresOn(activity);
 return {lastActivity:activity,expiresOn:expires,inactive:parisDate(now)>=expires};
}
