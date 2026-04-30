import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { mode, hostName, maxPlayers = 10 } = body

    // Generate unique room code
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let code = ''
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }

    // Create or find user
    let user = await db.user.findFirst({ where: { name: hostName } })
    if (!user) {
      user = await db.user.create({ data: { name: hostName } })
    }

    // Create match
    const match = await db.match.create({
      data: {
        code,
        mode,
        status: 'waiting',
        maxPlayers,
      }
    })

    // Create host player
    const player = await db.player.create({
      data: {
        userId: user.id,
        matchId: match.id,
        name: hostName,
        tokens: 10,
        isHost: true,
        joinOrder: 0,
      }
    })

    // Log event
    await db.event.create({
      data: {
        matchId: match.id,
        type: 'player_join',
        data: JSON.stringify({ playerId: player.id, playerName: hostName }),
      }
    })

    return NextResponse.json({ match, player }, { status: 201 })
  } catch (error) {
    console.error('Create match error:', error)
    return NextResponse.json({ error: 'Failed to create match' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')

    if (code) {
      const match = await db.match.findUnique({
        where: { code },
        include: {
          players: {
            orderBy: { joinOrder: 'asc' }
          },
          rounds: {
            orderBy: { roundNum: 'asc' }
          }
        }
      })

      if (!match) {
        return NextResponse.json({ error: 'Match not found' }, { status: 404 })
      }

      return NextResponse.json({ match })
    }

    // List all active matches
    const matches = await db.match.findMany({
      where: { status: { in: ['waiting', 'in_progress'] } },
      include: { players: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })

    return NextResponse.json({ matches })
  } catch (error) {
    console.error('Get matches error:', error)
    return NextResponse.json({ error: 'Failed to fetch matches' }, { status: 500 })
  }
}
