from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import httpx
import os

app = FastAPI()

# Allow all origins for API proxy
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FRONTEND_URL = "http://localhost:3000"

@app.api_route("/{path:path}", methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"])
async def proxy(request: Request, path: str):
    """Proxy all requests to Next.js server on port 3000"""
    # The external proxy sends /api/* to port 8001 WITH the /api prefix intact
    # So we just forward as-is to Next.js
    target_url = f"{FRONTEND_URL}/{path}"
    
    # Get query params
    query_string = str(request.query_params)
    if query_string:
        target_url = f"{target_url}?{query_string}"
    
    print(f"[PROXY] Received path: {path}, forwarding to: {target_url}")
    
    # Forward the request
    async with httpx.AsyncClient() as client:
        try:
            # Get request body if present
            body = await request.body()
            
            # Forward headers (exclude host)
            headers = dict(request.headers)
            headers.pop("host", None)
            
            # Make the proxied request
            response = await client.request(
                method=request.method,
                url=target_url,
                headers=headers,
                content=body if body else None,
                cookies=request.cookies,
                timeout=30.0
            )
            
            print(f"[PROXY] Response status: {response.status_code}")
            
            # Filter out problematic headers
            response_headers = dict(response.headers)
            for h in ['content-encoding', 'content-length', 'transfer-encoding']:
                response_headers.pop(h, None)
            
            # Return the response
            return StreamingResponse(
                iter([response.content]),
                status_code=response.status_code,
                headers=response_headers,
                media_type=response.headers.get("content-type")
            )
        except Exception as e:
            print(f"[PROXY] Error: {str(e)}")
            return JSONResponse(
                {"error": str(e)},
                status_code=500
            )

@app.get("/health")
async def health():
    return {"status": "ok", "message": "API proxy running"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
