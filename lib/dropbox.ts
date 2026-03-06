const TOKEN_URL    = 'https://api.dropbox.com/oauth2/token';
const UPLOAD_URL   = 'https://content.dropboxapi.com/2/files/upload';
const SHARE_URL    = 'https://api.dropboxapi.com/2/sharing/create_shared_link_with_settings';
const GET_LINK_URL = 'https://api.dropboxapi.com/2/sharing/list_shared_links';

async function getAccessToken(): Promise<string> {
  const res = await fetch(TOKEN_URL, {
    method:  'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type:    'refresh_token',
      refresh_token: process.env.DROPBOX_REFRESH_TOKEN!,
      client_id:     process.env.DROPBOX_APP_KEY!,
      client_secret: process.env.DROPBOX_APP_SECRET!,
    }),
  });
  const data = await res.json();
  if (!data.access_token) throw new Error('Failed to get Dropbox token');
  return data.access_token;
}

function toDirectUrl(sharedUrl: string): string {
  return sharedUrl
    .replace('www.dropbox.com', 'dl.dropboxusercontent.com')
    .replace('?dl=0', '');
}

export async function uploadToDropbox(
  buffer: Buffer,
  filename: string
): Promise<string> {
  const accessToken = await getAccessToken();
  const path = `/grandjourney/reports/${filename}`;

  // Upload — cast Buffer to Uint8Array for BodyInit compatibility
  const uploadRes = await fetch(UPLOAD_URL, {
    method:  'POST',
    headers: {
      'Authorization':   `Bearer ${accessToken}`,
      'Content-Type':    'application/octet-stream',
      'Dropbox-API-Arg': JSON.stringify({
        path,
        mode:       'overwrite',
        autorename: false,
        mute:       true,
      }),
    },
    body: new Uint8Array(buffer),
  });
  if (!uploadRes.ok) {
    const err = await uploadRes.text();
    throw new Error(`Dropbox upload failed: ${err}`);
  }

  // Create shared link
  const shareRes = await fetch(SHARE_URL, {
    method:  'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type':  'application/json',
    },
    body: JSON.stringify({
      path,
      settings: { requested_visibility: 'public' },
    }),
  });

  const shareData = await shareRes.json();

  // Already exists — fetch existing link
  if (!shareRes.ok) {
    if (shareData?.error?.['.tag'] === 'shared_link_already_exists') {
      const listRes = await fetch(GET_LINK_URL, {
        method:  'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type':  'application/json',
        },
        body: JSON.stringify({ path }),
      });
      const listData = await listRes.json();
      const existing = listData?.links?.[0]?.url;
      if (existing) return toDirectUrl(existing);
    }
    throw new Error('Failed to create Dropbox shared link');
  }

  return toDirectUrl(shareData.url);
}