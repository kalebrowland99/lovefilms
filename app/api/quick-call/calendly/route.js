import { receive } from '@/lib/quick-call/service.mjs'
export const runtime = 'nodejs'
export const maxDuration = 120
export function POST(request) { return receive(request, 'calendly') }
