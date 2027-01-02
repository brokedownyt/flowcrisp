// Fills a local FlowCrisp database with six made-up channels. Usage: node seed.mjs <base url> <db file> <app dir>
import { createRequire } from "node:module"; import crypto from "node:crypto";
const [base, dbFile, app] = process.argv.slice(2);
const { createClient } = createRequire(app + "/package.json")("@libsql/client");
await fetch(base + "/api/auth/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Alex", email: "first@demo.test", password: "demo-demo" }) });
const r = await fetch(base + "/api/auth/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Alex", email: "alex@demo.test", password: "demo-demo" }) });
console.log(r.status, await r.text());
const db = createClient({ url: "file:" + dbFile });
const uid = (await db.execute("SELECT id FROM users WHERE email='alex@demo.test'")).rows[0].id;
for (const t of ["social_projects", "social_accounts", "posts", "board_cards", "board_requests", "board_activity"]) await db.execute({ sql: `DELETE FROM ${t} WHERE user_id=?`, args: [uid] });
const day = (d, h = 0) => new Date(Date.now() - d * 864e5 - h * 36e5).toISOString(), id = () => crypto.randomUUID();
const P = [ // name, slug, colour, last video (days), next post (hours), goal
  ["Dragon Hour", "dragon", "#0f7f79", 0.2, 20, "daily"],
  ["Skate Diary", "skate", "#c8257b", 0.9, 26, "3_per_week"],
  ["Iron Rails", "rails", "#c92525", 11, null, "3_per_week"],
  ["Ronin Tales", "ronin", "#a35a08", 0.4, 23, "daily"],
  ["Snow Beasts", "snow", "#1a6fca", 1.1, 40, "3_per_week"],
  ["Sky Over City", "city", "#8540e8", 0.6, 30, "3_per_week"]];
const title = { dragon: "The Dragon Nobody Could Ride", skate: "One Take on a Frozen Lake", rails: "Night Train Over the Broken Bridge", ronin: "The Last Duel at Red Moon", snow: "What Lives Above the Snow Line", city: "A Drone Through the Old Gate" };
// ten accounts in all: the limit of the free beta
const Y = "youtube", I = "instagram", F = "facebook", ON = { rails: [Y, I, F], dragon: [Y, I], ronin: [Y, I], skate: [I], snow: [Y], city: [Y] };
let n = 0;
for (const [name, slug, color, last, next, goal] of P) {
  const pid = id(), made = day(90 - n++);
  await db.execute({ sql: "INSERT INTO social_projects (id,user_id,name,slug,color,description,created_at,updated_at,posting_goal,last_work_at) VALUES (?,?,?,?,?,'',?,?,?,?)", args: [pid, uid, name, slug, color, made, made, goal, day(last)] });
  for (const platform of ON[slug]) {
    const aid = id(), av = `${base}/api/media/file/av-${slug}.jpg`;
    await db.execute({ sql: "INSERT INTO social_accounts (id,user_id,project_id,platform,external_id,username,fullname,avatar_url,access_token,metadata,created_at,updated_at,last_upload_at) VALUES (?,?,?,?,?,?,?,?,?,'{}',?,?,?)", args: [aid, uid, pid, platform, "demo-" + id(), slug + "demo", name, av, "demo", made, made, day(last)] });
    const post = (status, at, pub, t) => db.execute({ sql: "INSERT INTO posts (id,user_id,account_id,platform,status,text,media_urls,target_config,scheduled_time,published_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", args: [id(), uid, aid, platform, status, t, JSON.stringify([`${base}/api/media/file/${slug}.mp4`]), JSON.stringify({ title: t, thumbnailUrl: `${base}/api/media/file/${slug}.jpg`, mediaType: "REELS" }), at, pub, day(last), day(last)] });
    await post("published", day(last), day(last), title[slug] + " (Part 1)");
    if (next) await post("scheduled", day(0, -next), null, title[slug]);
    else { const d = new Date(Date.now() + 864e5); d.setHours(18, 0, 0, 0); await post("pending_approval", d.toISOString(), null, title[slug]); }
  }
}
console.log("seeded", uid);
