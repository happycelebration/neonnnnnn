import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const match = await db.match.findUnique({
      where: { id },
      include: {
        players: {
          orderBy: { joinOrder: 'asc' }
        },
        rounds: {
          include: {
            gameResults: {
              include: {
                player: true,
              }
            }
          },
          orderBy: { roundNum: 'asc' }
        },
        events: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        }
      }
    })

    if (!match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 })
    }

    return NextResponse.json({ match })
  } catch (error) {
    console.error('Get match error:', error)
    return NextResponse.json({ error: 'Failed to fetch match' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status, currentGame, round } = body

    const match = await db.match.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(currentGame !== undefined && { currentGame }),
        ...(round !== undefined && { round }),
      }
    })

    return NextResponse.json({ match })
  } catch (error) {
    console.error('Update match error:', error)
    return NextResponse.json({ error: 'Failed to update match' }, { status: 500 })
  }
}
