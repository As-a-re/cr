import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { access_token } = body
    if (!access_token) return NextResponse.json({ error: 'missing access_token' }, { status: 400 })

    const res = NextResponse.json({ ok: true })
    const secure = process.env.NODE_ENV === 'production'
    res.cookies.set('supabase_access_token', access_token, {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    })

    return res
  } catch (err) {
    return NextResponse.json({ error: 'invalid request' }, { status: 400 })
  }
}
