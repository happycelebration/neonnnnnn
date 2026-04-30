import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { playerId, matchId, type, amount, reason } = body

    if (!playerId || !matchId || !type || amount === undefined) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Get current player
    const player = await db.player.findUnique({ where: { id: playerId } })
    if (!player) {
      return NextResponse.json({ error: 'Player not found' }, { status: 404 })
    }

    // Check sufficient tokens for spending
    if ((type === 'spend' || type === 'penalty') && player.tokens + amount < 0) {
      return NextResponse.json({ error: 'Insufficient tokens' }, { status: 400 })
    }

    // Create transaction
    const transaction = await db.transaction.create({
      data: {
        playerId,
        matchId,
        type,
        amount,
        reason: reason || '',
      }
    })

    // Update player tokens atomically
    const newTokens = Math.max(0, player.tokens + amount)
    const newStatus = newTokens <= 0 ? 'eliminated' : player.status

    await db.player.update({
      where: { id: playerId },
      data: {
        tokens: newTokens,
        status: newStatus,
      }
    })

    // Log event
    await db.event.create({
      data: {
        matchId,
        type: 'token_change',
        data: JSON.stringify({
          playerId,
          playerName: player.name,
          type,
          amount,
          newTokens,
          reason,
        }),
      }
    })

    return NextResponse.json({
      transaction,
      newTokens,
      status: newStatus,
    }, { status: 201 })
  } catch (error) {
    console.error('Token transaction error:', error)
    return NextResponse.json({ error: 'Failed to process transaction' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const matchId = searchParams.get('matchId')
    const playerId = searchParams.get('playerId')

    const where: any = {}
    if (matchId) where.matchId = matchId
    if (playerId) where.playerId = playerId

    const transactions = await db.transaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    })

    return NextResponse.json({ transactions })
  } catch (error) {
    console.error('Get transactions error:', error)
    return NextResponse.json({ error: 'Failed to fetch transactions' }, { status: 500 })
  }
}
