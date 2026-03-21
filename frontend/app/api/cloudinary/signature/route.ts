import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import crypto from 'crypto';

// GET /api/cloudinary/signature - Generate signed upload params
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const folder = searchParams.get('folder') || 'uploads';
    const resourceType = searchParams.get('resource_type') || 'image';

    // Validate folder path
    const allowedFolders = ['uploads', 'questions', 'answers', 'avatars'];
    const baseFolderAllowed = allowedFolders.some(f => folder.startsWith(f));
    if (!baseFolderAllowed) {
      return NextResponse.json({ error: 'Invalid folder path' }, { status: 400 });
    }

    // Validate resource type
    if (!['image', 'video'].includes(resourceType)) {
      return NextResponse.json({ error: 'Invalid resource type' }, { status: 400 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      console.error('Cloudinary credentials not configured');
      return NextResponse.json({ error: 'Image upload not configured' }, { status: 500 });
    }

    const timestamp = Math.round(Date.now() / 1000);
    
    // Build params for signing
    const params: Record<string, string | number> = {
      timestamp,
      folder: `weboask/${folder}`,
    };

    // Create signature
    const sortedParams = Object.keys(params)
      .sort()
      .map(key => `${key}=${params[key]}`)
      .join('&');
    
    const signature = crypto
      .createHash('sha1')
      .update(sortedParams + apiSecret)
      .digest('hex');

    return NextResponse.json({
      signature,
      timestamp,
      cloud_name: cloudName,
      api_key: apiKey,
      folder: `weboask/${folder}`,
      resource_type: resourceType,
    });
  } catch (error) {
    console.error('Cloudinary signature error:', error);
    return NextResponse.json({ error: 'Failed to generate signature' }, { status: 500 });
  }
}
