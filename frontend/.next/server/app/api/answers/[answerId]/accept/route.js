"use strict";(()=>{var e={};e.id=9032,e.ids=[9032],e.modules={38013:e=>{e.exports=require("mongodb")},72934:e=>{e.exports=require("next/dist/client/components/action-async-storage.external.js")},54580:e=>{e.exports=require("next/dist/client/components/request-async-storage.external.js")},45869:e=>{e.exports=require("next/dist/client/components/static-generation-async-storage.external.js")},20399:e=>{e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},30517:e=>{e.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},84770:e=>{e.exports=require("crypto")},6005:e=>{e.exports=require("node:crypto")},44977:(e,t,a)=>{a.r(t),a.d(t,{originalPathname:()=>g,patchFetch:()=>h,requestAsyncStorage:()=>_,routeModule:()=>w,serverHooks:()=>m,staticGenerationAsyncStorage:()=>f});var n={};a.r(n),a.d(n,{POST:()=>p});var i=a(49303),s=a(88716),r=a(60670),o=a(87070),c=a(9487),l=a(90455),d=a(36119),u=a(38547);async function p(e,{params:t}){try{let e=await (0,l.ts)();if(!e)return o.NextResponse.json({error:"Authentication required"},{status:401});let{answerId:a}=await t,n=await (0,c.z)(),i=await n.collection("answers").findOne({answer_id:a});if(!i)return o.NextResponse.json({error:"Answer not found"},{status:404});let s=await n.collection("questions").findOne({question_id:i.question_id});if(!s)return o.NextResponse.json({error:"Question not found"},{status:404});if(s.user_id!==e.user_id)return o.NextResponse.json({error:"Only question owner can accept answers"},{status:403});let r=new Date;if(!0===i.is_accepted)return await n.collection("answers").updateOne({answer_id:a},{$set:{is_accepted:!1,accepted_at:null}}),await n.collection("questions").updateOne({question_id:i.question_id},{$set:{has_accepted_answer:!1}}),o.NextResponse.json({success:!0,is_accepted:!1,message:"Answer unaccepted"});await n.collection("answers").updateMany({question_id:i.question_id,is_accepted:!0},{$set:{is_accepted:!1,accepted_at:null}}),await n.collection("answers").updateOne({answer_id:a},{$set:{is_accepted:!0,accepted_at:r}}),await n.collection("questions").updateOne({question_id:i.question_id},{$set:{has_accepted_answer:!0}});let p=await n.collection("reputation_events").findOne({user_id:i.user_id,event_type:"answer_accepted",reference_id:a});if(p||(await n.collection("users").updateOne({user_id:i.user_id},{$inc:{reputation:15}}),await n.collection("reputation_events").insertOne({event_id:`rep_${(0,u.Z)().replace(/-/g,"").slice(0,12)}`,user_id:i.user_id,event_type:"answer_accepted",points:15,reference_id:a,created_at:r}),await n.collection("users").updateOne({user_id:e.user_id},{$inc:{reputation:2}}),await n.collection("reputation_events").insertOne({event_id:`rep_${(0,u.Z)().replace(/-/g,"").slice(0,12)}`,user_id:e.user_id,event_type:"accept_answer",points:2,reference_id:a,created_at:r})),i.user_id!==e.user_id){await n.collection("notifications").insertOne({notification_id:`n_${(0,u.Z)().replace(/-/g,"").slice(0,12)}`,user_id:i.user_id,type:"answer_accepted",title:"Your answer was accepted! \uD83C\uDF89",message:`Your answer on "${s.title}" was marked as the best answer!`,link:`/q/${s.slug}`,is_read:!1,created_at:r});let e=await n.collection("users").findOne({user_id:i.user_id},{projection:{email:1,username:1,settings:1}});e?.settings?.email_notifications&&(0,d.ex)(e.email,e.username,s.title,s.slug).catch(console.error)}return o.NextResponse.json({success:!0,is_accepted:!0,message:p?"Answer accepted!":"Answer accepted! +15 reputation awarded."})}catch(e){return console.error("Accept answer error:",e),o.NextResponse.json({error:"Failed to accept answer"},{status:500})}}let w=new i.AppRouteRouteModule({definition:{kind:s.x.APP_ROUTE,page:"/api/answers/[answerId]/accept/route",pathname:"/api/answers/[answerId]/accept",filename:"route",bundlePath:"app/api/answers/[answerId]/accept/route"},resolvedPagePath:"/app/frontend/app/api/answers/[answerId]/accept/route.ts",nextConfigOutput:"",userland:n}),{requestAsyncStorage:_,staticGenerationAsyncStorage:f,serverHooks:m}=w,g="/api/answers/[answerId]/accept/route";function h(){return(0,r.patchFetch)({serverHooks:m,staticGenerationAsyncStorage:f})}},90455:(e,t,a)=>{a.d(t,{Ov:()=>b,V3:()=>w,kS:()=>x,pH:()=>g,r4:()=>m,ts:()=>f,uk:()=>h});var n=a(60322),i=a(8391),s=a(98691),r=a(71615),o=a(9487),c=a(38547);let l=new TextEncoder().encode(process.env.JWT_SECRET||"default-secret"),d="session_token";async function u(e){return s.ZP.hash(e,12)}async function p(e,t){return s.ZP.compare(e,t)}async function w(e){return new n.N({userId:e}).setProtectedHeader({alg:"HS256"}).setIssuedAt().setExpirationTime("7d").sign(l)}async function _(e){try{let{payload:t}=await (0,i._)(e,l);return{userId:t.userId}}catch{return null}}async function f(){let e=await (0,r.cookies)(),t=e.get(d)?.value;if(!t)return null;let a=await _(t);if(!a)return null;let n=await (0,o.z)();return await n.collection("users").findOne({user_id:a.userId,is_deleted:{$ne:!0}},{projection:{_id:0,password:0}})}async function m(e){let t=await (0,o.z)(),a=await t.collection("users").findOne({$or:[{email:e.email.toLowerCase()},{username:e.username.toLowerCase()}],is_deleted:{$ne:!0}});if(a){if(a.email===e.email.toLowerCase())throw Error("Email already registered");throw Error("Username already taken")}let n=await u(e.password),i=`user_${(0,c.Z)().replace(/-/g,"").slice(0,12)}`,s=new Date,r={user_id:i,username:e.username.toLowerCase(),email:e.email.toLowerCase(),password:n,full_name:e.full_name||e.username,bio:"",avatar_url:"",reputation:0,is_verified:!1,is_admin:!1,is_deleted:!1,created_at:s,updated_at:s,settings:{email_notifications:!0,new_answers:!0,upvotes:!0,achievements:!0,profile_visibility:"public",show_email:!1,activity_visibility:!0}};await t.collection("users").insertOne(r),await t.collection("reputation_events").insertOne({event_id:`rep_${(0,c.Z)().replace(/-/g,"").slice(0,12)}`,user_id:i,event_type:"join",points:1,created_at:s});let{password:l,...d}=r;return d}async function g(e,t){let a=await (0,o.z)(),n=await a.collection("users").findOne({email:e.toLowerCase(),is_deleted:{$ne:!0}});if(!n||!await p(t,n.password))throw Error("Invalid email or password");let i=await w(n.user_id);await a.collection("user_sessions").insertOne({session_id:`session_${(0,c.Z)().replace(/-/g,"").slice(0,12)}`,user_id:n.user_id,session_token:i,expires_at:new Date(Date.now()+6048e5),created_at:new Date});let{password:s,_id:r,...l}=n;return{user:l,token:i}}async function h(e){let t=await (0,o.z)(),a=new Date,n=await t.collection("users").findOne({email:e.email.toLowerCase()},{projection:{_id:0,password:0}});if(n)await t.collection("users").updateOne({email:e.email.toLowerCase()},{$set:{full_name:e.name,avatar_url:e.picture||n.avatar_url,updated_at:a}}),n={...n,full_name:e.name,avatar_url:e.picture||n.avatar_url};else{let i=e.email.split("@")[0].replace(/[^a-zA-Z0-9]/g,"").toLowerCase(),s=i,r=1;for(;await t.collection("users").findOne({username:s});)s=`${i}${r}`,r++;let o={user_id:`user_${(0,c.Z)().replace(/-/g,"").slice(0,12)}`,username:s,email:e.email.toLowerCase(),password:"",full_name:e.name,bio:"",avatar_url:e.picture||"",reputation:0,is_verified:!0,is_admin:!1,is_deleted:!1,created_at:a,updated_at:a,oauth_provider:"google",settings:{email_notifications:!0,new_answers:!0,upvotes:!0,achievements:!0,profile_visibility:"public",show_email:!1,activity_visibility:!0}};await t.collection("users").insertOne(o);let{password:l,...d}=o;n=d}return await t.collection("user_sessions").insertOne({session_id:`session_${(0,c.Z)().replace(/-/g,"").slice(0,12)}`,user_id:n.user_id,session_token:e.session_token,expires_at:new Date(Date.now()+6048e5),created_at:a}),n}async function x(){let e=await (0,r.cookies)(),t=e.get(d)?.value;if(t){let e=await (0,o.z)();await e.collection("user_sessions").deleteOne({session_token:t})}}function v(e){return e.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,100)}async function b(e,t){let a=await (0,o.z)(),n=v(e),i=1;for(;await a.collection(t).findOne({slug:n});)n=`${v(e)}-${i}`,i++;return n}},9487:(e,t,a)=>{a.d(t,{z:()=>l});var n=a(38013);let i=process.env.MONGODB_URI||"",s=process.env.DB_NAME||"weboask",r=null,o=null;async function c(){if(!i)throw Error("Please add your MONGODB_URI to .env.local");if(r&&o)return{client:r,db:o};let e=await n.MongoClient.connect(i),t=e.db(s);return r=e,o=t,{client:e,db:t}}async function l(){let{db:e}=await c();return e}},36119:(e,t,a)=>{a.d(t,{Cz:()=>c,ex:()=>d,rg:()=>l});var n=a(82591);let i=process.env.RESEND_API_KEY?new n.R(process.env.RESEND_API_KEY):null,s=process.env.FROM_EMAIL||"noreply@weboask.com",r=process.env.FROM_NAME||"WeboAsk",o="https://weboask.com";async function c({to:e,subject:t,html:a}){if(!i)return console.log("Email service not configured, skipping email to:",e),!1;try{return await i.emails.send({from:`${r} <${s}>`,to:e,subject:t,html:a}),!0}catch(e){return console.error("Email send error:",e),!1}}async function l(e,t,a,n,i){let s=`${o}/questions/${n}`;return c({to:e,subject:`New answer on your question: ${a}`,html:`
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(to right, #9333ea, #db2777); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .header h1 { color: white; margin: 0; font-size: 24px; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
            .button { display: inline-block; background: linear-gradient(to right, #9333ea, #db2777); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>WeboAsk</h1>
            </div>
            <div class="content">
              <p>Hi ${t},</p>
              <p><strong>${i}</strong> just answered your question:</p>
              <p style="font-size: 18px; color: #1f2937; margin: 20px 0;">"${a}"</p>
              <p>Check out the answer and mark it as accepted if it solved your problem!</p>
              <a href="${s}" class="button">View Answer</a>
            </div>
            <div class="footer">
              <p>You're receiving this because you have email notifications enabled.</p>
              <p><a href="${o}/settings/notifications">Manage notifications</a></p>
            </div>
          </div>
        </body>
      </html>
    `})}async function d(e,t,a,n){let i=`${o}/questions/${n}`;return c({to:e,subject:"Your answer was accepted!",html:`
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(to right, #9333ea, #db2777); padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
            .header h1 { color: white; margin: 0; font-size: 24px; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
            .badge { display: inline-block; background: #10b981; color: white; padding: 8px 16px; border-radius: 20px; font-weight: bold; margin: 20px 0; }
            .button { display: inline-block; background: linear-gradient(to right, #9333ea, #db2777); color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>WeboAsk</h1>
            </div>
            <div class="content">
              <p>Hi ${t},</p>
              <p>Great news! 🎉</p>
              <div class="badge">+15 Reputation</div>
              <p>Your answer on the question below was marked as the best answer:</p>
              <p style="font-size: 18px; color: #1f2937; margin: 20px 0;">"${a}"</p>
              <a href="${i}" class="button">View Question</a>
            </div>
            <div class="footer">
              <p>You're receiving this because you have email notifications enabled.</p>
              <p><a href="${o}/settings/notifications">Manage notifications</a></p>
            </div>
          </div>
        </body>
      </html>
    `})}}};var t=require("../../../../../webpack-runtime.js");t.C(e);var a=e=>t(t.s=e),n=t.X(0,[8948,5972,8691,2404,2591],()=>a(44977));module.exports=n})();