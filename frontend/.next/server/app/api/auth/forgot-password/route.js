"use strict";(()=>{var e={};e.id=9118,e.ids=[9118],e.modules={38013:e=>{e.exports=require("mongodb")},20399:e=>{e.exports=require("next/dist/compiled/next-server/app-page.runtime.prod.js")},30517:e=>{e.exports=require("next/dist/compiled/next-server/app-route.runtime.prod.js")},84770:e=>{e.exports=require("crypto")},6005:e=>{e.exports=require("node:crypto")},30674:(e,t,o)=>{o.r(t),o.d(t,{originalPathname:()=>b,patchFetch:()=>f,requestAsyncStorage:()=>g,routeModule:()=>h,serverHooks:()=>m,staticGenerationAsyncStorage:()=>x});var r={};o.r(r),o.d(r,{POST:()=>u});var a=o(49303),i=o(88716),n=o(60670),s=o(87070),d=o(9487),p=o(36119),l=o(84770),c=o.n(l);async function u(e){try{let{email:t}=await e.json();if(!t)return s.NextResponse.json({error:"Email is required"},{status:400});let o=await (0,d.z)(),r=await o.collection("users").findOne({email:t.toLowerCase(),is_deleted:{$ne:!0}});if(!r)return s.NextResponse.json({message:"If an account exists with this email, you will receive a password reset link."});let a=c().randomBytes(32).toString("hex"),i=c().createHash("sha256").update(a).digest("hex"),n=new Date(Date.now()+36e5);await o.collection("users").updateOne({user_id:r.user_id},{$set:{reset_token:i,reset_token_expiry:n,updated_at:new Date}});let l=`https://weboask.com/reset-password?token=${a}&email=${encodeURIComponent(t)}`;try{await (0,p.Cz)({to:t,subject:"Reset Your WeboAsk Password",html:`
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
              <h2 style="margin-top: 0; color: #111;">Reset Your Password</h2>
              <p>Hi ${r.full_name||r.username},</p>
              <p>We received a request to reset your password. Click the button below to create a new password:</p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${l}" style="display: inline-block; background: linear-gradient(135deg, #9333ea, #ec4899); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600;">Reset Password</a>
              </div>
              
              <p style="color: #666; font-size: 14px;">This link will expire in 1 hour.</p>
              <p style="color: #666; font-size: 14px;">If you didn't request this, you can safely ignore this email.</p>
            </div>
            
            <div style="text-align: center; color: #999; font-size: 12px;">
              <p>\xa9 ${new Date().getFullYear()} WeboAsk. All rights reserved.</p>
            </div>
          </body>
          </html>
        `})}catch(e){console.error("Failed to send reset email:",e)}return s.NextResponse.json({message:"If an account exists with this email, you will receive a password reset link."})}catch(e){return console.error("Forgot password error:",e),s.NextResponse.json({error:"Failed to process request"},{status:500})}}let h=new a.AppRouteRouteModule({definition:{kind:i.x.APP_ROUTE,page:"/api/auth/forgot-password/route",pathname:"/api/auth/forgot-password",filename:"route",bundlePath:"app/api/auth/forgot-password/route"},resolvedPagePath:"/app/frontend/app/api/auth/forgot-password/route.ts",nextConfigOutput:"",userland:r}),{requestAsyncStorage:g,staticGenerationAsyncStorage:x,serverHooks:m}=h,b="/api/auth/forgot-password/route";function f(){return(0,n.patchFetch)({serverHooks:m,staticGenerationAsyncStorage:x})}},9487:(e,t,o)=>{o.d(t,{z:()=>p});var r=o(38013);let a=process.env.MONGODB_URI||"",i=process.env.DB_NAME||"weboask",n=null,s=null;async function d(){if(!a)throw Error("Please add your MONGODB_URI to .env.local");if(n&&s)return{client:n,db:s};let e=await r.MongoClient.connect(a),t=e.db(i);return n=e,s=t,{client:e,db:t}}async function p(){let{db:e}=await d();return e}},36119:(e,t,o)=>{o.d(t,{Cz:()=>d,ex:()=>l,rg:()=>p});var r=o(82591);let a=process.env.RESEND_API_KEY?new r.R(process.env.RESEND_API_KEY):null,i=process.env.FROM_EMAIL||"noreply@weboask.com",n=process.env.FROM_NAME||"WeboAsk",s="https://weboask.com";async function d({to:e,subject:t,html:o}){if(!a)return console.log("Email service not configured, skipping email to:",e),!1;try{return await a.emails.send({from:`${n} <${i}>`,to:e,subject:t,html:o}),!0}catch(e){return console.error("Email send error:",e),!1}}async function p(e,t,o,r,a){let i=`${s}/questions/${r}`;return d({to:e,subject:`New answer on your question: ${o}`,html:`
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
              <p style="font-size: 18px; color: #1f2937; margin: 20px 0;">"${o}"</p>
              <p>Check out the answer and mark it as accepted if it solved your problem!</p>
              <a href="${i}" class="button">View Answer</a>
            </div>
            <div class="footer">
              <p>You're receiving this because you have email notifications enabled.</p>
              <p><a href="${s}/settings/notifications">Manage notifications</a></p>
            </div>
          </div>
        </body>
      </html>
    `})}async function l(e,t,o,r){let a=`${s}/questions/${r}`;return d({to:e,subject:"Your answer was accepted!",html:`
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
              <p style="font-size: 18px; color: #1f2937; margin: 20px 0;">"${o}"</p>
              <a href="${a}" class="button">View Question</a>
            </div>
            <div class="footer">
              <p>You're receiving this because you have email notifications enabled.</p>
              <p><a href="${s}/settings/notifications">Manage notifications</a></p>
            </div>
          </div>
        </body>
      </html>
    `})}}};var t=require("../../../../webpack-runtime.js");t.C(e);var o=e=>t(t.s=e),r=t.X(0,[8948,5972,2591],()=>o(30674));module.exports=r})();