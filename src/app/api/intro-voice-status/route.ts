import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const voicePath = path.join(process.cwd(), 'public', 'intro-voice.mp3');
    const available = fs.existsSync(voicePath);
    return NextResponse.json({ available }, { status: 200 });
  } catch {
    return NextResponse.json({ available: false }, { status: 200 });
  }
}
