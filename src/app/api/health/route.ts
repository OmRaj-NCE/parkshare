import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const supabase = await createClient()

    // 只验证客户端能创建、环境变量已加载，不请求 /rest/v1/ 根路径
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

    if (!url || !key) {
      return NextResponse.json(
        { status: 'unhealthy', message: 'Missing Supabase env vars' },
        { status: 503 }
      )
    }

    return NextResponse.json({
      status: 'healthy',
      message: 'Supabase client configured (table-level check comes in Part 5)',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    return NextResponse.json(
      {
        status: 'unhealthy',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 503 }
    )
  }
}