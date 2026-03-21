"use strict";(()=>{var e={};e.id=4153,e.ids=[4153],e.modules={38013:e=>{e.exports=require("mongodb")},72934:e=>{e.exports=require("next/dist/client/components/action-async-storage.external.js")},54580:e=>{e.exports=require("next/dist/client/components/request-async-storage.external.js")},45869:e=>{e.exports=require("next/dist/client/components/static-generation-async-storage.external.js")},20399:e=>{e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},30517:e=>{e.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},84770:e=>{e.exports=require("crypto")},6005:e=>{e.exports=require("node:crypto")},89569:(e,t,n)=>{n.r(t),n.d(t,{originalPathname:()=>h,patchFetch:()=>x,requestAsyncStorage:()=>f,routeModule:()=>_,serverHooks:()=>g,staticGenerationAsyncStorage:()=>m});var i={};n.r(i),n.d(i,{GET:()=>p,POST:()=>w});var a=n(49303),r=n(88716),s=n(60670),o=n(87070),l=n(9487),c=n(90455),d=n(36119),u=n(38547);async function p(e){try{let{searchParams:t}=new URL(e.url),n=t.get("question_id");if(!n)return o.NextResponse.json({error:"Question ID required"},{status:400});let i=await (0,l.z)(),a=await i.collection("answers").find({question_id:n,is_deleted:{$ne:!0}},{projection:{_id:0}}).sort({is_accepted:-1,like_count:-1,created_at:-1}).toArray();return o.NextResponse.json({answers:a})}catch(e){return console.error("Answers fetch error:",e),o.NextResponse.json({error:"Failed to fetch answers"},{status:500})}}async function w(e){try{let t=await (0,c.ts)();if(!t)return o.NextResponse.json({error:"Authentication required"},{status:401});let{question_id:n,content:i}=await e.json();if(!n||!i||i.length<30)return o.NextResponse.json({error:"Question ID and content (min 30 chars) required"},{status:400});let a=await (0,l.z)(),r=await a.collection("questions").findOne({question_id:n});if(!r)return o.NextResponse.json({error:"Question not found"},{status:404});let s=`a_${(0,u.Z)().replace(/-/g,"").slice(0,12)}`,p=new Date,w={answer_id:s,question_id:n,user_id:t.user_id,content:i,like_count:0,comment_count:0,is_accepted:!1,is_deleted:!1,created_at:p,updated_at:p};if(await a.collection("answers").insertOne(w),await a.collection("questions").updateOne({question_id:n},{$inc:{answer_count:1}}),await a.collection("users").updateOne({user_id:t.user_id},{$inc:{reputation:5}}),await a.collection("reputation_events").insertOne({event_id:`rep_${(0,u.Z)().replace(/-/g,"").slice(0,12)}`,user_id:t.user_id,event_type:"answer_question",points:5,reference_id:s,created_at:p}),r.user_id!==t.user_id){await a.collection("notifications").insertOne({notification_id:`n_${(0,u.Z)().replace(/-/g,"").slice(0,12)}`,user_id:r.user_id,type:"new_answer",title:"New answer on your question",message:`${t.username} answered your question "${r.title}"`,link:`/questions/${r.slug}`,is_read:!1,created_at:p});let e=await a.collection("users").findOne({user_id:r.user_id},{projection:{email:1,username:1,settings:1}});e?.settings?.email_notifications&&e?.settings?.new_answers&&(0,d.rg)(e.email,e.username,r.title,r.slug,t.username).catch(console.error)}return o.NextResponse.json({answer:w},{status:201})}catch(e){return console.error("Answer create error:",e),o.NextResponse.json({error:"Failed to create answer"},{status:500})}}let _=new a.AppRouteRouteModule({definition:{kind:r.x.APP_ROUTE,page:"/api/answers/route",pathname:"/api/answers",filename:"route",bundlePath:"app/api/answers/route"},resolvedPagePath:"/app/frontend/app/api/answers/route.ts",nextConfigOutput:"",userland:i}),{requestAsyncStorage:f,staticGenerationAsyncStorage:m,serverHooks:g}=_,h="/api/answers/route";function x(){return(0,s.patchFetch)({serverHooks:g,staticGenerationAsyncStorage:m})}},90455:(e,t,n)=>{n.d(t,{Ov:()=>y,V3:()=>w,kS:()=>x,pH:()=>g,r4:()=>m,ts:()=>f,uk:()=>h});var i=n(60322),a=n(8391),r=n(98691),s=n(71615),o=n(9487),l=n(38547);let c=new TextEncoder().encode(process.env.JWT_SECRET||"default-secret"),d="session_token";async function u(e){return r.ZP.hash(e,12)}async function p(e,t){return r.ZP.compare(e,t)}async function w(e){return new i.N({userId:e}).setProtectedHeader({alg:"HS256"}).setIssuedAt().setExpirationTime("7d").sign(c)}async function _(e){try{let{payload:t}=await (0,a._)(e,c);return{userId:t.userId}}catch{return null}}async function f(){let e=await (0,s.cookies)(),t=e.get(d)?.value;if(!t)return null;let n=await _(t);if(!n)return null;let i=await (0,o.z)();return await i.collection("users").findOne({user_id:n.userId,is_deleted:{$ne:!0}},{projection:{_id:0,password:0}})}async function m(e){let t=await (0,o.z)(),n=await t.collection("users").findOne({$or:[{email:e.email.toLowerCase()},{username:e.username.toLowerCase()}],is_deleted:{$ne:!0}});if(n){if(n.email===e.email.toLowerCase())throw Error("Email already registered");throw Error("Username already taken")}let i=await u(e.password),a=`user_${(0,l.Z)().replace(/-/g,"").slice(0,12)}`,r=new Date,s={user_id:a,username:e.username.toLowerCase(),email:e.email.toLowerCase(),password:i,full_name:e.full_name||e.username,bio:"",avatar_url:"",reputation:0,is_verified:!1,is_admin:!1,is_deleted:!1,created_at:r,updated_at:r,settings:{email_notifications:!0,new_answers:!0,upvotes:!0,achievements:!0,profile_visibility:"public",show_email:!1,activity_visibility:!0}};await t.collection("users").insertOne(s),await t.collection("reputation_events").insertOne({event_id:`rep_${(0,l.Z)().replace(/-/g,"").slice(0,12)}`,user_id:a,event_type:"join",points:1,created_at:r});let{password:c,...d}=s;return d}async function g(e,t){let n=await (0,o.z)(),i=await n.collection("users").findOne({email:e.toLowerCase(),is_deleted:{$ne:!0}});if(!i||!await p(t,i.password))throw Error("Invalid email or password");let a=await w(i.user_id);await n.collection("user_sessions").insertOne({session_id:`session_${(0,l.Z)().replace(/-/g,"").slice(0,12)}`,user_id:i.user_id,session_token:a,expires_at:new Date(Date.now()+6048e5),created_at:new Date});let{password:r,_id:s,...c}=i;return{user:c,token:a}}async function h(e){let t=await (0,o.z)(),n=new Date,i=await t.collection("users").findOne({email:e.email.toLowerCase()},{projection:{_id:0,password:0}});if(i)await t.collection("users").updateOne({email:e.email.toLowerCase()},{$set:{full_name:e.name,avatar_url:e.picture||i.avatar_url,updated_at:n}}),i={...i,full_name:e.name,avatar_url:e.picture||i.avatar_url};else{let a=e.email.split("@")[0].replace(/[^a-zA-Z0-9]/g,"").toLowerCase(),r=a,s=1;for(;await t.collection("users").findOne({username:r});)r=`${a}${s}`,s++;let o={user_id:`user_${(0,l.Z)().replace(/-/g,"").slice(0,12)}`,username:r,email:e.email.toLowerCase(),password:"",full_name:e.name,bio:"",avatar_url:e.picture||"",reputation:0,is_verified:!0,is_admin:!1,is_deleted:!1,created_at:n,updated_at:n,oauth_provider:"google",settings:{email_notifications:!0,new_answers:!0,upvotes:!0,achievements:!0,profile_visibility:"public",show_email:!1,activity_visibility:!0}};await t.collection("users").insertOne(o);let{password:c,...d}=o;i=d}return await t.collection("user_sessions").insertOne({session_id:`session_${(0,l.Z)().replace(/-/g,"").slice(0,12)}`,user_id:i.user_id,session_token:e.session_token,expires_at:new Date(Date.now()+6048e5),created_at:n}),i}async function x(){let e=await (0,s.cookies)(),t=e.get(d)?.value;if(t){let e=await (0,o.z)();await e.collection("user_sessions").deleteOne({session_token:t})}}function v(e){return e.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,100)}async function y(e,t){let n=await (0,o.z)(),i=v(e),a=1;for(;await n.collection(t).findOne({slug:i});)i=`${v(e)}-${a}`,a++;return i}},9487:(e,t,n)=>{n.d(t,{z:()=>c});var i=n(38013);let a=process.env.MONGODB_URI||"",r=process.env.DB_NAME||"weboask",s=null,o=null;async function l(){if(!a)throw Error("Please add your MONGODB_URI to .env.local");if(s&&o)return{client:s,db:o};let e=await i.MongoClient.connect(a),t=e.db(r);return s=e,o=t,{client:e,db:t}}async function c(){let{db:e}=await l();return e}},36119:(e,t,n)=>{n.d(t,{Cz:()=>l,ex:()=>d,rg:()=>c});var i=n(82591);let a=process.env.RESEND_API_KEY?new i.R(process.env.RESEND_API_KEY):null,r=process.env.FROM_EMAIL||"noreply@weboask.com",s=process.env.FROM_NAME||"WeboAsk",o="https://weboask.com";async function l({to:e,subject:t,html:n}){if(!a)return console.log("Email service not configured, skipping email to:",e),!1;try{return await a.emails.send({from:`${s} <${r}>`,to:e,subject:t,html:n}),!0}catch(e){return console.error("Email send error:",e),!1}}async function c(e,t,n,i,a){let r=`${o}/questions/${i}`;return l({to:e,subject:`New answer on your question: ${n}`,html:`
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
              <p><strong>${a}</strong> just answered your question:</p>
              <p style="font-size: 18px; color: #1f2937; margin: 20px 0;">"${n}"</p>
              <p>Check out the answer and mark it as accepted if it solved your problem!</p>
              <a href="${r}" class="button">View Answer</a>
            </div>
            <div class="footer">
              <p>You're receiving this because you have email notifications enabled.</p>
              <p><a href="${o}/settings/notifications">Manage notifications</a></p>
            </div>
          </div>
        </body>
      </html>
    `})}async function d(e,t,n,i){let a=`${o}/questions/${i}`;return l({to:e,subject:"Your answer was accepted!",html:`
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
              <p style="font-size: 18px; color: #1f2937; margin: 20px 0;">"${n}"</p>
              <a href="${a}" class="button">View Question</a>
            </div>
            <div class="footer">
              <p>You're receiving this because you have email notifications enabled.</p>
              <p><a href="${o}/settings/notifications">Manage notifications</a></p>
            </div>
          </div>
        </body>
      </html>
    `})}}};var t=require("../../../webpack-runtime.js");t.C(e);var n=e=>t(t.s=e),i=t.X(0,[8948,5972,8691,2404,2591],()=>n(89569));module.exports=i})();