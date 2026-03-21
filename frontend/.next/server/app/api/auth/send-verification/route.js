"use strict";(()=>{var e={};e.id=127,e.ids=[127],e.modules={38013:e=>{e.exports=require("mongodb")},72934:e=>{e.exports=require("next/dist/client/components/action-async-storage.external.js")},54580:e=>{e.exports=require("next/dist/client/components/request-async-storage.external.js")},45869:e=>{e.exports=require("next/dist/client/components/static-generation-async-storage.external.js")},20399:e=>{e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},30517:e=>{e.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},84770:e=>{e.exports=require("crypto")},6005:e=>{e.exports=require("node:crypto")},83978:(e,t,i)=>{i.r(t),i.d(t,{originalPathname:()=>x,patchFetch:()=>v,requestAsyncStorage:()=>g,routeModule:()=>f,serverHooks:()=>h,staticGenerationAsyncStorage:()=>w});var a={};i.r(a),i.d(a,{POST:()=>m});var n=i(49303),r=i(88716),o=i(60670),s=i(87070),l=i(9487),d=i(90455),c=i(36119),p=i(84770),u=i.n(p);async function m(e){try{let e=await (0,d.ts)();if(!e)return s.NextResponse.json({error:"Authentication required"},{status:401});if(e.is_verified)return s.NextResponse.json({error:"Email already verified"},{status:400});let t=await (0,l.z)(),i=u().randomBytes(32).toString("hex"),a=u().createHash("sha256").update(i).digest("hex"),n=new Date(Date.now()+864e5);await t.collection("users").updateOne({user_id:e.user_id},{$set:{verification_token:a,verification_token_expiry:n,updated_at:new Date}});let r=`https://weboask.com/verify-email?token=${i}&email=${encodeURIComponent(e.email)}`;return await (0,c.Cz)({to:e.email,subject:"Verify Your WeboAsk Email",html:`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <div style="display: inline-block; width: 50px; height: 50px; background: linear-gradient(135deg, #9333ea, #ec4899); border-radius: 12px; margin-bottom: 10px;"></div>
            <h1 style="color: #9333ea; margin: 0; font-size: 24px;">WeboAsk</h1>
          </div>
          
          <div style="background: #f9fafb; border-radius: 12px; padding: 30px; margin-bottom: 20px;">
            <h2 style="margin-top: 0; color: #111;">Verify Your Email</h2>
            <p>Hi ${e.full_name||e.username},</p>
            <p>Thanks for signing up for WeboAsk! Please verify your email address by clicking the button below:</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${r}" style="display: inline-block; background: linear-gradient(135deg, #9333ea, #ec4899); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600;">Verify Email</a>
            </div>
            
            <p style="color: #666; font-size: 14px;">This link will expire in 24 hours.</p>
            <p style="color: #666; font-size: 14px;">If you didn't create an account, you can safely ignore this email.</p>
          </div>
          
          <div style="text-align: center; color: #999; font-size: 12px;">
            <p>\xa9 ${new Date().getFullYear()} WeboAsk. All rights reserved.</p>
          </div>
        </body>
        </html>
      `}),s.NextResponse.json({message:"Verification email sent"})}catch(e){return console.error("Send verification error:",e),s.NextResponse.json({error:"Failed to send verification email"},{status:500})}}let f=new n.AppRouteRouteModule({definition:{kind:r.x.APP_ROUTE,page:"/api/auth/send-verification/route",pathname:"/api/auth/send-verification",filename:"route",bundlePath:"app/api/auth/send-verification/route"},resolvedPagePath:"/app/frontend/app/api/auth/send-verification/route.ts",nextConfigOutput:"",userland:a}),{requestAsyncStorage:g,staticGenerationAsyncStorage:w,serverHooks:h}=f,x="/api/auth/send-verification/route";function v(){return(0,o.patchFetch)({serverHooks:h,staticGenerationAsyncStorage:w})}},90455:(e,t,i)=>{i.d(t,{Ov:()=>b,V3:()=>m,kS:()=>v,pH:()=>h,r4:()=>w,ts:()=>g,uk:()=>x});var a=i(60322),n=i(8391),r=i(98691),o=i(71615),s=i(9487),l=i(38547);let d=new TextEncoder().encode(process.env.JWT_SECRET||"default-secret"),c="session_token";async function p(e){return r.ZP.hash(e,12)}async function u(e,t){return r.ZP.compare(e,t)}async function m(e){return new a.N({userId:e}).setProtectedHeader({alg:"HS256"}).setIssuedAt().setExpirationTime("7d").sign(d)}async function f(e){try{let{payload:t}=await (0,n._)(e,d);return{userId:t.userId}}catch{return null}}async function g(){let e=await (0,o.cookies)(),t=e.get(c)?.value;if(!t)return null;let i=await f(t);if(!i)return null;let a=await (0,s.z)();return await a.collection("users").findOne({user_id:i.userId,is_deleted:{$ne:!0}},{projection:{_id:0,password:0}})}async function w(e){let t=await (0,s.z)(),i=await t.collection("users").findOne({$or:[{email:e.email.toLowerCase()},{username:e.username.toLowerCase()}],is_deleted:{$ne:!0}});if(i){if(i.email===e.email.toLowerCase())throw Error("Email already registered");throw Error("Username already taken")}let a=await p(e.password),n=`user_${(0,l.Z)().replace(/-/g,"").slice(0,12)}`,r=new Date,o={user_id:n,username:e.username.toLowerCase(),email:e.email.toLowerCase(),password:a,full_name:e.full_name||e.username,bio:"",avatar_url:"",reputation:0,is_verified:!1,is_admin:!1,is_deleted:!1,created_at:r,updated_at:r,settings:{email_notifications:!0,new_answers:!0,upvotes:!0,achievements:!0,profile_visibility:"public",show_email:!1,activity_visibility:!0}};await t.collection("users").insertOne(o),await t.collection("reputation_events").insertOne({event_id:`rep_${(0,l.Z)().replace(/-/g,"").slice(0,12)}`,user_id:n,event_type:"join",points:1,created_at:r});let{password:d,...c}=o;return c}async function h(e,t){let i=await (0,s.z)(),a=await i.collection("users").findOne({email:e.toLowerCase(),is_deleted:{$ne:!0}});if(!a||!await u(t,a.password))throw Error("Invalid email or password");let n=await m(a.user_id);await i.collection("user_sessions").insertOne({session_id:`session_${(0,l.Z)().replace(/-/g,"").slice(0,12)}`,user_id:a.user_id,session_token:n,expires_at:new Date(Date.now()+6048e5),created_at:new Date});let{password:r,_id:o,...d}=a;return{user:d,token:n}}async function x(e){let t=await (0,s.z)(),i=new Date,a=await t.collection("users").findOne({email:e.email.toLowerCase()},{projection:{_id:0,password:0}});if(a)await t.collection("users").updateOne({email:e.email.toLowerCase()},{$set:{full_name:e.name,avatar_url:e.picture||a.avatar_url,updated_at:i}}),a={...a,full_name:e.name,avatar_url:e.picture||a.avatar_url};else{let n=e.email.split("@")[0].replace(/[^a-zA-Z0-9]/g,"").toLowerCase(),r=n,o=1;for(;await t.collection("users").findOne({username:r});)r=`${n}${o}`,o++;let s={user_id:`user_${(0,l.Z)().replace(/-/g,"").slice(0,12)}`,username:r,email:e.email.toLowerCase(),password:"",full_name:e.name,bio:"",avatar_url:e.picture||"",reputation:0,is_verified:!0,is_admin:!1,is_deleted:!1,created_at:i,updated_at:i,oauth_provider:"google",settings:{email_notifications:!0,new_answers:!0,upvotes:!0,achievements:!0,profile_visibility:"public",show_email:!1,activity_visibility:!0}};await t.collection("users").insertOne(s);let{password:d,...c}=s;a=c}return await t.collection("user_sessions").insertOne({session_id:`session_${(0,l.Z)().replace(/-/g,"").slice(0,12)}`,user_id:a.user_id,session_token:e.session_token,expires_at:new Date(Date.now()+6048e5),created_at:i}),a}async function v(){let e=await (0,o.cookies)(),t=e.get(c)?.value;if(t){let e=await (0,s.z)();await e.collection("user_sessions").deleteOne({session_token:t})}}function y(e){return e.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,100)}async function b(e,t){let i=await (0,s.z)(),a=y(e),n=1;for(;await i.collection(t).findOne({slug:a});)a=`${y(e)}-${n}`,n++;return a}},9487:(e,t,i)=>{i.d(t,{z:()=>d});var a=i(38013);let n=process.env.MONGODB_URI||"",r=process.env.DB_NAME||"weboask",o=null,s=null;async function l(){if(!n)throw Error("Please add your MONGODB_URI to .env.local");if(o&&s)return{client:o,db:s};let e=await a.MongoClient.connect(n),t=e.db(r);return o=e,s=t,{client:e,db:t}}async function d(){let{db:e}=await l();return e}},36119:(e,t,i)=>{i.d(t,{Cz:()=>l,ex:()=>c,rg:()=>d});var a=i(82591);let n=process.env.RESEND_API_KEY?new a.R(process.env.RESEND_API_KEY):null,r=process.env.FROM_EMAIL||"noreply@weboask.com",o=process.env.FROM_NAME||"WeboAsk",s="https://weboask.com";async function l({to:e,subject:t,html:i}){if(!n)return console.log("Email service not configured, skipping email to:",e),!1;try{return await n.emails.send({from:`${o} <${r}>`,to:e,subject:t,html:i}),!0}catch(e){return console.error("Email send error:",e),!1}}async function d(e,t,i,a,n){let r=`${s}/questions/${a}`;return l({to:e,subject:`New answer on your question: ${i}`,html:`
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
              <p><strong>${n}</strong> just answered your question:</p>
              <p style="font-size: 18px; color: #1f2937; margin: 20px 0;">"${i}"</p>
              <p>Check out the answer and mark it as accepted if it solved your problem!</p>
              <a href="${r}" class="button">View Answer</a>
            </div>
            <div class="footer">
              <p>You're receiving this because you have email notifications enabled.</p>
              <p><a href="${s}/settings/notifications">Manage notifications</a></p>
            </div>
          </div>
        </body>
      </html>
    `})}async function c(e,t,i,a){let n=`${s}/questions/${a}`;return l({to:e,subject:"Your answer was accepted!",html:`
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
              <p style="font-size: 18px; color: #1f2937; margin: 20px 0;">"${i}"</p>
              <a href="${n}" class="button">View Question</a>
            </div>
            <div class="footer">
              <p>You're receiving this because you have email notifications enabled.</p>
              <p><a href="${s}/settings/notifications">Manage notifications</a></p>
            </div>
          </div>
        </body>
      </html>
    `})}}};var t=require("../../../../webpack-runtime.js");t.C(e);var i=e=>t(t.s=e),a=t.X(0,[8948,5972,8691,2404,2591],()=>i(83978));module.exports=a})();