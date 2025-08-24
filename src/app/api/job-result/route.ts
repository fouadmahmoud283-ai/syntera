import { NextRequest, NextResponse } from 'next/server';

// In-memory storage for job results (in production, use a database)
const jobResults = new Map<string, any>();

export async function POST(request: NextRequest) {
  try {
    const { jobId, result } = await request.json();
    
    if (!jobId) {
      return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
    }

    // Store the result
    jobResults.set(jobId, { 
      status: 'completed', 
      id: jobId, 
      result,
      completedAt: new Date().toISOString()
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error storing job result:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const jobId = searchParams.get('jobId');
  
  if (!jobId) {
    return NextResponse.json({ error: 'Job ID is required' }, { status: 400 });
  }

  const job = jobResults.get(jobId);
  return NextResponse.json(job || { status: 'not_found' });
} 